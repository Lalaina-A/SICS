"""Analytics endpoints for gap detection and query insights"""

import logging
from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, and_
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import QueryAnalyticsResponse
from app.utils.auth import verify_jwt_token
from app.models import UserQuery
from app.config import get_settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/analytics", tags=["analytics"])
settings = get_settings()

ADMIN_ROLES = {"ADMIN", "MANAGER"}


def _resolve_user_filter(user_id: str, user_data: dict):
    """Return (filter_clause, is_all). Admins/MANAGERs can use user_id='all'."""
    is_all = user_id == "all"
    if is_all and user_data["role"] not in ADMIN_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins and managers can view all users' data"
        )
    if not is_all and user_id != user_data["user_id"] and user_data["role"] not in ADMIN_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot access other user's analytics"
        )
    return is_all


@router.get("/gaps")
async def get_knowledge_gaps(
    user_id: str = Query(...),
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
    user_data: dict = Depends(verify_jwt_token)
):
    """Get knowledge gaps. user_id='all' returns all users' gaps for admins/managers."""
    try:
        is_all = _resolve_user_filter(user_id, user_data)
        date_from = datetime.utcnow() - timedelta(days=days)

        base_filter = [
            UserQuery.is_gap == True,
            UserQuery.created_at >= date_from,
        ]
        if not is_all:
            base_filter.append(UserQuery.user_id == user_id)

        gaps = db.query(UserQuery).filter(and_(*base_filter)).all()

        gap_reasons = {}
        for gap in gaps:
            reason = gap.gap_reason or "Unknown"
            gap_reasons[reason] = gap_reasons.get(reason, 0) + 1

        logger.info(f"✓ Retrieved {len(gaps)} gaps for {'all users' if is_all else user_id}")

        return {
            "user_id": user_id,
            "total_gaps": len(gaps),
            "date_range": {
                "from": date_from,
                "to": datetime.utcnow()
            },
            "gap_reasons": gap_reasons,
            "recent_gaps": [
                {
                    "query": g.query_text,
                    "reason": g.gap_reason,
                    "user_id": g.user_id,
                    "username": g.username or "",
                    "timestamp": g.created_at
                }
                for g in gaps[-10:]
            ]
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get knowledge gaps: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve gap analysis"
        )


@router.get("/queries")
async def get_all_queries(
    user_id: str = Query(...),
    days: int = Query(30, ge=1, le=365),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    user_data: dict = Depends(verify_jwt_token)
):
    """Get queries (paginated). user_id='all' returns all users' queries for admins/managers."""
    try:
        is_all = _resolve_user_filter(user_id, user_data)
        date_from = datetime.utcnow() - timedelta(days=days)

        base_filter = [UserQuery.created_at >= date_from]
        if not is_all:
            base_filter.append(UserQuery.user_id == user_id)

        query = db.query(UserQuery).filter(and_(*base_filter)).order_by(UserQuery.created_at.desc())

        total = query.count()
        items = query.offset(offset).limit(limit).all()

        return {
            "total": total,
            "items": [
                {
                    "id": q.id,
                    "user_id": q.user_id,
                    "username": q.username or "",
                    "query": q.query_text,
                    "answer": q.answer[:200] if q.answer else None,
                    "confidence": q.confidence_score,
                    "is_gap": q.is_gap,
                    "gap_reason": q.gap_reason,
                    "timestamp": q.created_at.isoformat() if q.created_at else None,
                }
                for q in items
            ],
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get queries: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve queries"
        )


@router.get("/summary")
async def get_query_summary(
    user_id: str = Query(...),
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
    user_data: dict = Depends(verify_jwt_token)
) -> QueryAnalyticsResponse:
    """Get query analytics summary. user_id='all' aggregates across all users for admins/managers."""
    try:
        is_all = _resolve_user_filter(user_id, user_data)
        date_from = datetime.utcnow() - timedelta(days=days)

        base_filter = [UserQuery.created_at >= date_from]
        if not is_all:
            base_filter.append(UserQuery.user_id == user_id)

        all_queries = db.query(UserQuery).filter(and_(*base_filter)).all()

        gap_queries = [q for q in all_queries if q.is_gap]
        
        total_queries = len(all_queries)
        total_gaps = len(gap_queries)
        gap_percentage = (total_gaps / total_queries * 100) if total_queries > 0 else 0

        # Calculate average confidence
        confidences = [q.confidence_score for q in all_queries if q.confidence_score]
        avg_confidence = sum(confidences) / len(confidences) if confidences else 0.0

        # Top gaps by reason
        gap_reasons = {}
        for gap in gap_queries:
            reason = gap.gap_reason or "Unknown"
            gap_reasons[reason] = gap_reasons.get(reason, 0) + 1

        top_gaps = sorted(
            gap_reasons.items(),
            key=lambda x: x[1],
            reverse=True
        )[:5]

        logger.info(f"✓ Generated summary for user {user_id}")

        return QueryAnalyticsResponse(
            total_queries=total_queries,
            gap_queries=total_gaps,
            gap_percentage=gap_percentage,
            avg_confidence=avg_confidence,
            top_gaps=[{"reason": r, "count": c} for r, c in top_gaps],
            date_range={
                "from": date_from.isoformat(),
                "to": datetime.utcnow().isoformat()
            }
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get query summary: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve analytics"
        )


@router.get("/search-performance")
async def get_search_performance(
    user_id: str = Query(...),
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
    user_data: dict = Depends(verify_jwt_token)
):
    """Get search performance metrics. user_id='all' for admins/managers."""
    try:
        is_all = _resolve_user_filter(user_id, user_data)
        date_from = datetime.utcnow() - timedelta(days=days)

        base_filter = [UserQuery.created_at >= date_from]
        if not is_all:
            base_filter.append(UserQuery.user_id == user_id)

        stats = db.query(
            func.count(UserQuery.id).label("total"),
            func.count(UserQuery.id).filter(UserQuery.found_in_documents == True).label("with_results"),
            func.avg(UserQuery.confidence_score).label("avg_confidence"),
        ).filter(and_(*base_filter)).first()

        success_rate = (
            (stats.with_results / stats.total * 100) if stats.total > 0 else 0
        )

        logger.info(f"✓ Retrieved search performance for user {user_id}")

        return {
            "total_searches": stats.total or 0,
            "successful_searches": stats.with_results or 0,
            "success_rate": success_rate,
            "avg_confidence": float(stats.avg_confidence or 0.0),
            "date_range": {
                "from": date_from.isoformat(),
                "to": datetime.utcnow().isoformat()
            }
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get search performance: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve performance metrics"
        )

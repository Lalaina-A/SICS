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


@router.get("/gaps")
async def get_knowledge_gaps(
    user_id: str = Query(...),
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
    user_data: dict = Depends(verify_jwt_token)
):
    """Get knowledge gaps for user (detected questions without good answers)"""
    try:
        # Verify user owns this data or is admin
        if user_id != user_data["user_id"] and user_data["role"] != "ADMIN":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot access other user's analytics"
            )

        date_from = datetime.utcnow() - timedelta(days=days)

        # Get gap queries
        gaps = db.query(UserQuery).filter(
            and_(
                UserQuery.user_id == user_id,
                UserQuery.is_gap == True,
                UserQuery.created_at >= date_from
            )
        ).all()

        # Aggregate gap reasons
        gap_reasons = {}
        for gap in gaps:
            reason = gap.gap_reason or "Unknown"
            gap_reasons[reason] = gap_reasons.get(reason, 0) + 1

        logger.info(f"✓ Retrieved {len(gaps)} gaps for user {user_id}")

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
                    "timestamp": g.created_at
                }
                for g in gaps[-10:]  # Last 10 gaps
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


@router.get("/summary")
async def get_query_summary(
    user_id: str = Query(...),
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
    user_data: dict = Depends(verify_jwt_token)
) -> QueryAnalyticsResponse:
    """Get query analytics summary"""
    try:
        # Verify user owns this data or is admin
        if user_id != user_data["user_id"] and user_data["role"] != "ADMIN":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot access other user's analytics"
            )

        date_from = datetime.utcnow() - timedelta(days=days)

        # Get all queries in date range
        all_queries = db.query(UserQuery).filter(
            and_(
                UserQuery.user_id == user_id,
                UserQuery.created_at >= date_from
            )
        ).all()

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
    """Get search performance metrics"""
    try:
        # Verify user owns this data or is admin
        if user_id != user_data["user_id"] and user_data["role"] != "ADMIN":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot access other user's analytics"
            )

        date_from = datetime.utcnow() - timedelta(days=days)

        # Get statistics
        stats = db.query(
            func.count(UserQuery.id).label("total"),
            func.count(UserQuery.id).filter(UserQuery.found_in_documents == True).label("with_results"),
            func.avg(UserQuery.confidence_score).label("avg_confidence"),
        ).filter(
            and_(
                UserQuery.user_id == user_id,
                UserQuery.created_at >= date_from
            )
        ).first()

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

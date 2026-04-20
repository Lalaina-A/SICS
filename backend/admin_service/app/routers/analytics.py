"""Analytics router"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from datetime import datetime, timedelta
import httpx

from app.database import get_db
from app.models import GapAnalysis, AnalyticsSnapshot
from app.schemas import GapAnalysisSchema, AnalyticsSnapshotSchema
from app.config import settings

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/gaps", response_model=List[GapAnalysisSchema])
async def list_gaps(
    severity: str = Query(None),
    category: str = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db)
):
    """List detected knowledge gaps"""
    query = db.query(GapAnalysis)
    
    if severity:
        query = query.filter(GapAnalysis.severity == severity)
    if category:
        query = query.filter(GapAnalysis.category == category)
    
    gaps = query.order_by(GapAnalysis.detected_at.desc()).offset(skip).limit(limit).all()
    return gaps


@router.get("/gaps/{gap_id}", response_model=GapAnalysisSchema)
async def get_gap(
    gap_id: int,
    db: Session = Depends(get_db)
):
    """Get specific gap analysis"""
    gap = db.query(GapAnalysis).filter(GapAnalysis.id == gap_id).first()
    if not gap:
        raise HTTPException(status_code=404, detail="Gap analysis not found")
    return gap


@router.post("/gaps/sync")
async def sync_gaps_from_rag(
    db: Session = Depends(get_db)
):
    """Sync gap analysis from RAG service"""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{settings.rag_service_url}/analytics/gaps",
                timeout=10.0
            )
            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail="Failed to fetch gaps from RAG service"
                )
            
            gaps_data = response.json()
            
            # Clear existing gaps from today
            today = datetime.utcnow().date()
            db.query(GapAnalysis).filter(
                func.date(GapAnalysis.detected_at) == today
            ).delete()
            
            # Add new gaps
            for gap in gaps_data.get("gaps", []):
                new_gap = GapAnalysis(
                    category=gap.get("category"),
                    description=gap.get("description"),
                    severity=gap.get("severity", "medium"),
                    affected_queries=gap.get("affected_queries", 0),
                    suggested_documents=gap.get("suggested_documents", []),
                    resolution_priority=gap.get("priority", "medium")
                )
                db.add(new_gap)
            
            db.commit()
            return {
                "message": "Gaps synced successfully",
                "count": len(gaps_data.get("gaps", []))
            }
    except httpx.RequestError as e:
        raise HTTPException(status_code=503, detail=f"RAG service unavailable: {str(e)}")
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/snapshots", response_model=List[AnalyticsSnapshotSchema])
async def list_snapshots(
    skip: int = Query(0, ge=0),
    limit: int = Query(30, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """List analytics snapshots"""
    snapshots = db.query(AnalyticsSnapshot).order_by(
        AnalyticsSnapshot.captured_at.desc()
    ).offset(skip).limit(limit).all()
    return snapshots


@router.get("/snapshots/latest")
async def get_latest_snapshot(
    db: Session = Depends(get_db)
):
    """Get latest analytics snapshot"""
    snapshot = db.query(AnalyticsSnapshot).order_by(
        AnalyticsSnapshot.captured_at.desc()
    ).first()
    if not snapshot:
        raise HTTPException(status_code=404, detail="No snapshots available")
    return snapshot


@router.post("/snapshots/capture")
async def capture_snapshot(
    db: Session = Depends(get_db)
):
    """Capture current analytics snapshot"""
    try:
        async with httpx.AsyncClient() as client:
            # Fetch from all services
            rag_stats = (await client.get(
                f"{settings.rag_service_url}/analytics/stats",
                timeout=10.0
            )).json()
            
            social_stats = (await client.get(
                f"{settings.social_service_url}/stats",
                timeout=10.0
            )).json()
        
        snapshot = AnalyticsSnapshot(
            total_queries=rag_stats.get("total_queries", 0),
            avg_response_time=rag_stats.get("avg_response_time", 0),
            active_users=social_stats.get("active_users", 0),
            total_documents=rag_stats.get("total_documents", 0),
            system_load=_calculate_system_load(),
            details={
                "rag_stats": rag_stats,
                "social_stats": social_stats
            }
        )
        db.add(snapshot)
        db.commit()
        db.refresh(snapshot)
        return snapshot
    except httpx.RequestError as e:
        raise HTTPException(status_code=503, detail=f"Service unavailable: {str(e)}")
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/summary")
async def get_analytics_summary(
    days: int = Query(7, ge=1, le=90),
    db: Session = Depends(get_db)
):
    """Get analytics summary for period"""
    start_date = datetime.utcnow() - timedelta(days=days)
    
    total_gaps = db.query(func.count(GapAnalysis.id)).filter(
        GapAnalysis.detected_at >= start_date
    ).scalar()
    
    gap_by_severity = db.query(
        GapAnalysis.severity,
        func.count(GapAnalysis.id).label("count")
    ).filter(GapAnalysis.detected_at >= start_date).group_by(
        GapAnalysis.severity
    ).all()
    
    avg_queries = db.query(func.avg(AnalyticsSnapshot.total_queries)).filter(
        AnalyticsSnapshot.captured_at >= start_date
    ).scalar() or 0
    
    return {
        "period_days": days,
        "total_gaps_detected": total_gaps,
        "gaps_by_severity": {severity: count for severity, count in gap_by_severity},
        "avg_daily_queries": avg_queries
    }


def _calculate_system_load():
    """Calculate system load metric"""
    try:
        import psutil
        cpu_percent = psutil.cpu_percent(interval=1)
        memory_percent = psutil.virtual_memory().percent
        return {
            "cpu": cpu_percent,
            "memory": memory_percent,
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception:
        return {"cpu": 0, "memory": 0, "timestamp": datetime.utcnow().isoformat()}

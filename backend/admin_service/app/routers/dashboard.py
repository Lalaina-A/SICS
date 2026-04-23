"""Dashboard router"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta

from app.database import get_db
from app.models import AuditLog, GapAnalysis, AnalyticsSnapshot, SystemHealth
from app.config import settings

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/overview")
async def get_dashboard_overview(
    db: Session = Depends(get_db)
):
    """Get dashboard overview data"""
    today = datetime.utcnow().date()
    
    # Today's metrics
    today_logs = db.query(func.count(AuditLog.id)).filter(
        func.date(AuditLog.created_at) == today
    ).scalar()
    
    today_gaps = db.query(func.count(GapAnalysis.id)).filter(
        func.date(GapAnalysis.analysis_date) == today
    ).scalar()
    
    # Recent activity
    recent_logs = db.query(AuditLog).order_by(
        AuditLog.created_at.desc()
    ).limit(5).all()
    
    recent_gaps = db.query(GapAnalysis).order_by(
        GapAnalysis.analysis_date.desc()
    ).limit(5).all()
    
    # System status
    latest_snapshot = db.query(AnalyticsSnapshot).order_by(
        AnalyticsSnapshot.created_at.desc()
    ).first()
    latest_health = db.query(SystemHealth).order_by(
        SystemHealth.checked_at.desc()
    ).first()
    
    return {
        "today": {
            "logs_count": today_logs,
            "gaps_detected": today_gaps
        },
        "recent_activity": {
            "logs": [
                {
                    "id": log.id,
                    "action": log.action,
                    "user_id": log.user_id,
                    "timestamp": log.created_at
                }
                for log in recent_logs
            ],
            "gaps": [
                {
                    "id": gap.id,
                    "category": "analysis",
                    "severity": "high" if (gap.gap_percentage or 0) >= 0.5 else "medium",
                    "timestamp": gap.analysis_date,
                    "gap_percentage": gap.gap_percentage,
                }
                for gap in recent_gaps
            ]
        },
        "system_status": {
            "active_users": latest_snapshot.active_users if latest_snapshot else 0,
            "avg_response_time": latest_snapshot.avg_response_time_ms if latest_snapshot else 0,
            "system_load": {
                "cpu": latest_health.cpu_usage_percent,
                "memory": latest_health.memory_usage_percent,
                "disk": latest_health.disk_usage_percent,
            } if latest_health else {}
        }
    }


@router.get("/audit-summary")
async def get_audit_summary(
    days: int = Query(7, ge=1, le=90),
    db: Session = Depends(get_db)
):
    """Get audit logs summary"""
    start_date = datetime.utcnow() - timedelta(days=days)
    
    # Total logs
    total = db.query(func.count(AuditLog.id)).filter(
        AuditLog.created_at >= start_date
    ).scalar()
    
    # By action
    by_action = db.query(
        AuditLog.action,
        func.count(AuditLog.id).label("count")
    ).filter(AuditLog.created_at >= start_date).group_by(
        AuditLog.action
    ).all()
    
    # By resource type
    by_resource = db.query(
        AuditLog.resource_type,
        func.count(AuditLog.id).label("count")
    ).filter(AuditLog.created_at >= start_date).group_by(
        AuditLog.resource_type
    ).all()
    
    # Trend - logs per day
    daily_logs = db.query(
        func.date(AuditLog.created_at).label("date"),
        func.count(AuditLog.id).label("count")
    ).filter(AuditLog.created_at >= start_date).group_by(
        func.date(AuditLog.created_at)
    ).order_by("date").all()
    
    return {
        "period_days": days,
        "total_logs": total,
        "by_action": {action: count for action, count in by_action},
        "by_status": {},
        "by_resource_type": {res_type: count for res_type, count in by_resource},
        "daily_trend": [{"date": str(date), "count": count} for date, count in daily_logs]
    }


@router.get("/gap-analysis")
async def get_gap_analysis(
    days: int = Query(30, ge=1, le=90),
    db: Session = Depends(get_db)
):
    """Get gap analysis dashboard data"""
    start_date = datetime.utcnow() - timedelta(days=days)

    analyses = db.query(GapAnalysis).filter(
        GapAnalysis.analysis_date >= start_date
    ).order_by(GapAnalysis.analysis_date.desc()).all()

    by_severity = {"critical": 0, "high": 0, "medium": 0, "low": 0}
    by_category = {}
    by_priority = {"high": 0, "medium": 0, "low": 0}
    critical_gaps = []

    for analysis in analyses:
        gap_percentage = analysis.gap_percentage or 0
        if gap_percentage >= 0.75:
            by_severity["critical"] += 1
            by_priority["high"] += 1
        elif gap_percentage >= 0.5:
            by_severity["high"] += 1
            by_priority["high"] += 1
        elif gap_percentage >= 0.25:
            by_severity["medium"] += 1
            by_priority["medium"] += 1
        else:
            by_severity["low"] += 1
            by_priority["low"] += 1

        top_gaps = analysis.top_gaps or []
        if isinstance(top_gaps, list):
            for entry in top_gaps:
                reason = entry.get("reason") if isinstance(entry, dict) else None
                count = entry.get("count", 1) if isinstance(entry, dict) else 1
                if reason:
                    by_category[reason] = by_category.get(reason, 0) + int(count)

        if gap_percentage >= 0.75:
            critical_gaps.append(
                {
                    "id": analysis.id,
                    "category": "analysis",
                    "description": f"High gap percentage: {gap_percentage:.0%}",
                    "detected_at": analysis.analysis_date,
                }
            )
    
    return {
        "period_days": days,
        "by_severity": by_severity,
        "by_category": by_category,
        "by_priority": by_priority,
        "critical_gaps": critical_gaps[:10],
    }


@router.get("/performance")
async def get_performance_data(
    hours: int = Query(24, ge=1, le=168),
    db: Session = Depends(get_db)
):
    """Get performance metrics"""
    start_time = datetime.utcnow() - timedelta(hours=hours)

    snapshots = db.query(AnalyticsSnapshot).filter(
        AnalyticsSnapshot.created_at >= start_time
    ).order_by(AnalyticsSnapshot.created_at.desc()).all()
    
    if not snapshots:
        return {"message": "No performance data available"}
    
    # Calculate averages
    avg_response_time = sum((s.avg_response_time_ms or 0) for s in snapshots) / len(snapshots)
    avg_queries = sum(s.total_queries for s in snapshots) / len(snapshots)
    health_rows = db.query(SystemHealth).filter(
        SystemHealth.checked_at >= start_time
    ).all()
    avg_cpu = (
        sum((h.cpu_usage_percent or 0) for h in health_rows) / len(health_rows)
        if health_rows
        else 0
    )
    avg_memory = (
        sum((h.memory_usage_percent or 0) for h in health_rows) / len(health_rows)
        if health_rows
        else 0
    )
    
    # Trend
    trend = [
        {
            "timestamp": s.created_at.isoformat(),
            "response_time": s.avg_response_time_ms,
            "queries": s.total_queries,
            "active_users": s.active_users,
            "documents": s.total_documents,
            "system": None,
        }
        for s in reversed(snapshots)
    ]
    
    return {
        "period_hours": hours,
        "averages": {
            "response_time": avg_response_time,
            "queries_per_snapshot": avg_queries,
            "cpu_usage": avg_cpu,
            "memory_usage": avg_memory
        },
        "trend": trend
    }

"""Dashboard router"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta

from app.database import get_db
from app.models import AuditLog, GapAnalysis, AnalyticsSnapshot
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
        func.date(GapAnalysis.detected_at) == today
    ).scalar()
    
    # Recent activity
    recent_logs = db.query(AuditLog).order_by(
        AuditLog.created_at.desc()
    ).limit(5).all()
    
    recent_gaps = db.query(GapAnalysis).order_by(
        GapAnalysis.detected_at.desc()
    ).limit(5).all()
    
    # System status
    latest_health = db.query(AnalyticsSnapshot).order_by(
        AnalyticsSnapshot.captured_at.desc()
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
                    "category": gap.category,
                    "severity": gap.severity,
                    "timestamp": gap.detected_at
                }
                for gap in recent_gaps
            ]
        },
        "system_status": {
            "active_users": latest_health.active_users if latest_health else 0,
            "avg_response_time": latest_health.avg_response_time if latest_health else 0,
            "system_load": latest_health.system_load if latest_health else {}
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
    
    # By status
    by_status = db.query(
        AuditLog.status,
        func.count(AuditLog.id).label("count")
    ).filter(AuditLog.created_at >= start_date).group_by(
        AuditLog.status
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
        "by_status": {status: count for status, count in by_status},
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
    
    # By severity
    by_severity = db.query(
        GapAnalysis.severity,
        func.count(GapAnalysis.id).label("count")
    ).filter(GapAnalysis.detected_at >= start_date).group_by(
        GapAnalysis.severity
    ).all()
    
    # By category
    by_category = db.query(
        GapAnalysis.category,
        func.count(GapAnalysis.id).label("count")
    ).filter(GapAnalysis.detected_at >= start_date).group_by(
        GapAnalysis.category
    ).all()
    
    # By resolution priority
    by_priority = db.query(
        GapAnalysis.resolution_priority,
        func.count(GapAnalysis.id).label("count")
    ).filter(GapAnalysis.detected_at >= start_date).group_by(
        GapAnalysis.resolution_priority
    ).all()
    
    # High severity gaps
    high_severity = db.query(GapAnalysis).filter(
        GapAnalysis.detected_at >= start_date,
        GapAnalysis.severity == "critical"
    ).order_by(GapAnalysis.detected_at.desc()).limit(10).all()
    
    return {
        "period_days": days,
        "by_severity": {severity: count for severity, count in by_severity},
        "by_category": {category: count for category, count in by_category},
        "by_priority": {priority: count for priority, count in by_priority},
        "critical_gaps": [
            {
                "id": gap.id,
                "category": gap.category,
                "description": gap.description,
                "detected_at": gap.detected_at
            }
            for gap in high_severity
        ]
    }


@router.get("/performance")
async def get_performance_data(
    hours: int = Query(24, ge=1, le=168),
    db: Session = Depends(get_db)
):
    """Get performance metrics"""
    start_time = datetime.utcnow() - timedelta(hours=hours)
    
    snapshots = db.query(AnalyticsSnapshot).filter(
        AnalyticsSnapshot.captured_at >= start_time
    ).order_by(AnalyticsSnapshot.captured_at.desc()).all()
    
    if not snapshots:
        return {"message": "No performance data available"}
    
    # Calculate averages
    avg_response_time = sum(s.avg_response_time for s in snapshots) / len(snapshots)
    avg_queries = sum(s.total_queries for s in snapshots) / len(snapshots)
    avg_cpu = None
    avg_memory = None
    
    if snapshots[0].system_load:
        cpu_values = [s.system_load.get("cpu", 0) for s in snapshots if s.system_load]
        memory_values = [s.system_load.get("memory", 0) for s in snapshots if s.system_load]
        if cpu_values:
            avg_cpu = sum(cpu_values) / len(cpu_values)
        if memory_values:
            avg_memory = sum(memory_values) / len(memory_values)
    
    # Trend
    trend = [
        {
            "timestamp": s.captured_at.isoformat(),
            "response_time": s.avg_response_time,
            "queries": s.total_queries,
            "active_users": s.active_users,
            "documents": s.total_documents,
            "system": s.system_load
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

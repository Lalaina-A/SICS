"""Audit logging router"""
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timedelta

from app.database import get_db
from app.models import AuditLog
from app.schemas import AuditLogResponse, CreateAuditLogSchema
from app.config import settings

router = APIRouter(prefix="/audit", tags=["audit"])


def _audit_to_response(log: AuditLog) -> dict:
    return {
        "id": log.id,
        "user_id": log.user_id,
        "action": log.action,
        "resource_type": log.resource_type,
        "resource_id": getattr(log, "resource_id", None),
        "details": getattr(log, "changes", None),
        "ip_address": getattr(log, "ip_address", None),
        "status": getattr(log, "reason", None) or "success",
        "created_at": log.created_at,
    }


@router.post("/logs", response_model=AuditLogResponse)
async def create_audit_log(
    audit_data: CreateAuditLogSchema,
    db: Session = Depends(get_db)
):
    """Create audit log entry"""
    try:
        new_log = AuditLog(
            id=str(uuid.uuid4()),
            user_id=audit_data.user_id or "system",
            action=audit_data.action,
            resource_type=audit_data.resource_type,
            resource_id=audit_data.resource_id,
            changes=audit_data.changes,
            reason=audit_data.reason,
            ip_address=audit_data.ip_address,
        )
        db.add(new_log)
        db.commit()
        db.refresh(new_log)
        return _audit_to_response(new_log)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/logs")
async def list_audit_logs(
    user_id: str = Query(None),
    action: str = Query(None),
    resource_type: str = Query(None),
    days: int = Query(30, ge=1, le=365),
    skip: int = Query(0, ge=0),
    limit: int = Query(25, ge=1, le=500),
    db: Session = Depends(get_db)
):
    """List audit logs with filtering and total count"""
    query = db.query(AuditLog)
    
    if user_id:
        query = query.filter(AuditLog.user_id == user_id)
    if action:
        query = query.filter(AuditLog.action.ilike(f"%{action}%"))
    if resource_type:
        query = query.filter(AuditLog.resource_type == resource_type)
    
    start_date = datetime.utcnow() - timedelta(days=days)
    query = query.filter(AuditLog.created_at >= start_date)
    
    total = query.count()
    logs = query.order_by(AuditLog.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "logs": [_audit_to_response(log) for log in logs]}


@router.get("/logs/{log_id}", response_model=AuditLogResponse)
async def get_audit_log(
    log_id: int,
    db: Session = Depends(get_db)
):
    """Get specific audit log"""
    log = db.query(AuditLog).filter(AuditLog.id == log_id).first()
    if not log:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return _audit_to_response(log)


@router.delete("/logs")
async def cleanup_old_logs(
    days: int = Query(settings.audit_retention_days),
    db: Session = Depends(get_db)
):
    """Delete audit logs older than specified days"""
    try:
        cutoff_date = datetime.utcnow() - timedelta(days=days)
        result = db.query(AuditLog).filter(AuditLog.created_at < cutoff_date).delete()
        db.commit()
        return {"deleted_count": result, "message": f"Deleted logs older than {days} days"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats")
async def get_audit_stats(
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get audit statistics"""
    from sqlalchemy import func
    
    start_date = datetime.utcnow() - timedelta(days=days)
    
    total_logs = db.query(func.count(AuditLog.id)).filter(
        AuditLog.created_at >= start_date
    ).scalar()
    
    logs_by_action = db.query(
        AuditLog.action,
        func.count(AuditLog.id).label("count")
    ).filter(AuditLog.created_at >= start_date).group_by(AuditLog.action).all()
    
    logs_by_status = db.query(
        AuditLog.status,
        func.count(AuditLog.id).label("count")
    ).filter(AuditLog.created_at >= start_date).group_by(AuditLog.status).all()
    
    return {
        "total_logs": total_logs,
        "by_action": {action: count for action, count in logs_by_action},
        "by_status": {status: count for status, count in logs_by_status}
    }

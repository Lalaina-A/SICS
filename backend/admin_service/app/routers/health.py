"""Health monitoring router"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
import httpx

from app.database import get_db
from app.models import SystemHealth
from app.schemas import SystemHealthSchema
from app.config import settings

router = APIRouter(prefix="/health", tags=["health"])


@router.get("/")
async def health_check():
    """Service health check"""
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "service": "admin-service"
    }


@router.get("/services")
async def check_all_services():
    """Check health of all services"""
    services = {
        "auth_service": {"url": f"{settings.auth_service_url}/health", "method": "get"},
        "rag_service": {"url": f"{settings.rag_service_url}/health", "method": "get"},
        "social_service": {"url": f"{settings.social_service_url}/internal/chat/health", "method": "post"}
    }
    
    results = {}
    async with httpx.AsyncClient() as client:
        for service_name, cfg in services.items():
            try:
                if cfg["method"] == "post":
                    response = await client.post(cfg["url"], timeout=3.0)
                else:
                    response = await client.get(cfg["url"], timeout=3.0)
                results[service_name] = {
                    "status": "healthy" if response.status_code in (200, 201) else "unhealthy",
                    "response_time": response.elapsed.total_seconds(),
                    "last_check": datetime.utcnow().isoformat()
                }
            except httpx.RequestError as e:
                results[service_name] = {
                    "status": "unreachable",
                    "error": str(e),
                    "last_check": datetime.utcnow().isoformat()
                }
    
    return{"services": results}


@router.get("/system")
async def get_system_health(
    db: Session = Depends(get_db)
):
    """Get system health metrics"""
    try:
        import psutil
        
        cpu_percent = psutil.cpu_percent(interval=1)
        memory = psutil.virtual_memory()
        disk = psutil.disk_usage('/')
        
        health = SystemHealth(
            cpu_usage=cpu_percent,
            memory_usage=memory.percent,
            disk_usage=disk.percent,
            uptime=_get_uptime(),
            database_status="connected",
            last_check=datetime.utcnow()
        )
        
        db.add(health)
        db.commit()
        db.refresh(health)
        return health
    except ImportError:
        # psutil not available, return basic info
        return SystemHealth(
            cpu_usage=0,
            memory_usage=0,
            disk_usage=0,
            uptime=0,
            database_status="connected",
            last_check=datetime.utcnow()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history")
async def get_health_history(
    hours: int = 24,
    db: Session = Depends(get_db)
):
    """Get system health history"""
    cutoff = datetime.utcnow() - timedelta(hours=hours)
    
    history = db.query(SystemHealth).filter(
        SystemHealth.last_check >= cutoff
    ).order_by(SystemHealth.last_check.desc()).all()
    
    if not history:
        return {"message": "No health history available", "data": []}
    
    return {
        "period_hours": hours,
        "entries": history
    }


@router.post("/alerts")
async def get_health_alerts(
    db: Session = Depends(get_db)
):
    """Generate alerts if thresholds exceeded"""
    alerts = []
    
    # Get latest health check
    latest = db.query(SystemHealth).order_by(
        SystemHealth.last_check.desc()
    ).first()
    
    if not latest:
        return {"alerts": [], "message": "No health data available"}
    
    # CPU alert
    if latest.cpu_usage > 80:
        alerts.append({
            "type": "cpu",
            "severity": "high" if latest.cpu_usage > 90 else "medium",
            "value": latest.cpu_usage,
            "message": f"CPU usage at {latest.cpu_usage}%"
        })
    
    # Memory alert
    if latest.memory_usage > 80:
        alerts.append({
            "type": "memory",
            "severity": "high" if latest.memory_usage > 90 else "medium",
            "value": latest.memory_usage,
            "message": f"Memory usage at {latest.memory_usage}%"
        })
    
    # Disk alert
    if latest.disk_usage > 85:
        alerts.append({
            "type": "disk",
            "severity": "high" if latest.disk_usage > 95 else "medium",
            "value": latest.disk_usage,
            "message": f"Disk usage at {latest.disk_usage}%"
        })
    
    return {"alerts": alerts, "total": len(alerts)}


def _get_uptime():
    """Get system uptime in seconds"""
    try:
        import psutil
        import time
        boot_time = psutil.boot_time()
        return int(time.time() - boot_time)
    except Exception:
        return 0

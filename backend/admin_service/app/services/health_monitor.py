"""Health monitoring service"""
from datetime import datetime, timedelta
from typing import List, Dict, Any
import httpx
from sqlalchemy.orm import Session

from app.models import SystemHealth
from app.config import settings


class HealthMonitorService:
    """Service for monitoring system health"""
    
    def __init__(self, db: Session):
        self.db = db
    
    async def check_service_health(self, service_url: str, timeout: float = 5.0) -> Dict[str, Any]:
        """Check health of a specific service"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{service_url}/health",
                    timeout=timeout
                )
                
                return {
                    "status": "healthy" if response.status_code == 200 else "unhealthy",
                    "response_time": response.elapsed.total_seconds(),
                    "status_code": response.status_code,
                    "last_check": datetime.utcnow().isoformat()
                }
        except httpx.ConnectError:
            return {
                "status": "unreachable",
                "error": "Connection failed",
                "last_check": datetime.utcnow().isoformat()
            }
        except httpx.TimeoutException:
            return {
                "status": "timeout",
                "error": "Request timeout",
                "last_check": datetime.utcnow().isoformat()
            }
        except Exception as e:
            return {
                "status": "error",
                "error": str(e),
                "last_check": datetime.utcnow().isoformat()
            }
    
    async def check_all_services(self) -> Dict[str, Dict[str, Any]]:
        """Check health of all services"""
        services = {
            "auth_service": settings.auth_service_url,
            "rag_service": settings.rag_service_url,
            "social_service": settings.social_service_url
        }
        
        results = {}
        for service_name, service_url in services.items():
            results[service_name] = await self.check_service_health(service_url)
        
        return results
    
    def get_system_health(self) -> SystemHealth:
        """Get current system health"""
        try:
            import psutil
            import time
            
            cpu_percent = psutil.cpu_percent(interval=1)
            memory = psutil.virtual_memory()
            disk = psutil.disk_usage('/')
            
            health = SystemHealth(
                cpu_usage=cpu_percent,
                memory_usage=memory.percent,
                disk_usage=disk.percent,
                uptime=int(time.time() - psutil.boot_time()),
                database_status="connected",
                last_check=datetime.utcnow()
            )
            
            self.db.add(health)
            self.db.commit()
            self.db.refresh(health)
            return health
        except ImportError:
            # psutil not available
            return SystemHealth(
                cpu_usage=0,
                memory_usage=0,
                disk_usage=0,
                uptime=0,
                database_status="connected",
                last_check=datetime.utcnow()
            )
        except Exception as e:
            raise Exception(f"Error getting system health: {str(e)}")
    
    def get_health_history(self, hours: int = 24) -> List[SystemHealth]:
        """Get system health history"""
        cutoff = datetime.utcnow() - timedelta(hours=hours)
        return self.db.query(SystemHealth).filter(
            SystemHealth.last_check >= cutoff
        ).order_by(SystemHealth.last_check.desc()).all()
    
    def get_health_alerts(self) -> List[Dict[str, Any]]:
        """Get health alerts"""
        alerts = []
        
        # Get latest health check
        latest = self.db.query(SystemHealth).order_by(
            SystemHealth.last_check.desc()
        ).first()
        
        if not latest:
            return alerts
        
        # CPU alert
        if latest.cpu_usage > 80:
            alerts.append({
                "type": "cpu",
                "severity": "high" if latest.cpu_usage > 90 else "medium",
                "value": latest.cpu_usage,
                "message": f"CPU usage at {latest.cpu_usage}%",
                "timestamp": latest.last_check.isoformat()
            })
        
        # Memory alert
        if latest.memory_usage > 80:
            alerts.append({
                "type": "memory",
                "severity": "high" if latest.memory_usage > 90 else "medium",
                "value": latest.memory_usage,
                "message": f"Memory usage at {latest.memory_usage}%",
                "timestamp": latest.last_check.isoformat()
            })
        
        # Disk alert
        if latest.disk_usage > 85:
            alerts.append({
                "type": "disk",
                "severity": "high" if latest.disk_usage > 95 else "medium",
                "value": latest.disk_usage,
                "message": f"Disk usage at {latest.disk_usage}%",
                "timestamp": latest.last_check.isoformat()
            })
        
        return alerts
    
    def calculate_health_score(self) -> float:
        """Calculate overall system health score (0-100)"""
        try:
            latest = self.db.query(SystemHealth).order_by(
                SystemHealth.last_check.desc()
            ).first()
            
            if not latest:
                return 100.0
            
            # Score based on metrics
            cpu_score = 100 - (latest.cpu_usage * 0.4)
            memory_score = 100 - (latest.memory_usage * 0.4)
            disk_score = 100 - (latest.disk_usage * 0.2)
            
            overall = (cpu_score + memory_score + disk_score) / 3
            return max(0, min(100, overall))
        except Exception:
            return 100.0

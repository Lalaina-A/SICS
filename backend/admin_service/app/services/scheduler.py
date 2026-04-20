"""Scheduler service"""
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from datetime import datetime, timedelta
import logging
from typing import Callable

from app.config import settings
from app.database import get_db

logger = logging.getLogger(__name__)


class SchedulerService:
    """Service for managing scheduled tasks"""
    
    def __init__(self):
        self.scheduler = BackgroundScheduler()
        self.jobs = {}
    
    def add_job(
        self,
        func: Callable,
        trigger: str = "cron",
        trigger_args: dict = None,
        job_id: str = None,
        **kwargs
    ):
        """Add a scheduled job"""
        if trigger_args is None:
            trigger_args = {}
        
        if trigger == "cron":
            cron_trigger = CronTrigger(**trigger_args)
            job = self.scheduler.add_job(
                func,
                trigger=cron_trigger,
                id=job_id,
                replace_existing=True,
                **kwargs
            )
        else:
            job = self.scheduler.add_job(
                func,
                trigger=trigger,
                **trigger_args,
                id=job_id,
                replace_existing=True,
                **kwargs
            )
        
        self.jobs[job_id] = job
        logger.info(f"Added job: {job_id}")
        return job
    
    def start(self):
        """Start the scheduler"""
        if not self.scheduler.running:
            self.scheduler.start()
            logger.info("Scheduler started")
    
    def stop(self):
        """Stop the scheduler"""
        if self.scheduler.running:
            self.scheduler.shutdown()
            logger.info("Scheduler stopped")
    
    def get_jobs(self):
        """Get all scheduled jobs"""
        return [(job.id, str(job.trigger)) for job in self.scheduler.get_jobs()]
    
    def remove_job(self, job_id: str):
        """Remove a scheduled job"""
        if job_id in self.jobs:
            self.scheduler.remove_job(job_id)
            del self.jobs[job_id]
            logger.info(f"Removed job: {job_id}")


# Global scheduler instance
_scheduler = SchedulerService()


def get_scheduler() -> SchedulerService:
    """Get the scheduler instance"""
    return _scheduler


def setup_default_jobs():
    """Setup default scheduled jobs"""
    scheduler = get_scheduler()
    
    # Gap analysis sync - every day at specified time
    from app.services.gap_analysis import GapAnalysisService
    
    def sync_gaps():
        try:
            db = next(get_db())
            gap_service = GapAnalysisService(db)
            import asyncio
            count = asyncio.run(gap_service.fetch_and_store_gaps())
            logger.info(f"Synced {count} gaps")
        except Exception as e:
            logger.error(f"Error syncing gaps: {str(e)}")
    
    # Schedule gap sync for nightly
    hour, minute = settings.gap_sync_schedule.split(":")
    scheduler.add_job(
        sync_gaps,
        trigger="cron",
        trigger_args={"hour": int(hour), "minute": int(minute)},
        job_id="gap_analysis_sync"
    )
    
    # Analytics snapshot capture - every hour
    def capture_snapshot():
        try:
            from app.models import AnalyticsSnapshot
            db = next(get_db())
            
            snapshot = AnalyticsSnapshot(
                total_queries=0,
                avg_response_time=0,
                active_users=0,
                total_documents=0
            )
            db.add(snapshot)
            db.commit()
            logger.info("Captured analytics snapshot")
        except Exception as e:
            logger.error(f"Error capturing snapshot: {str(e)}")
    
    scheduler.add_job(
        capture_snapshot,
        trigger="cron",
        trigger_args={"minute": 0},
        job_id="analytics_snapshot"
    )
    
    # Cleanup old logs - weekly
    def cleanup_logs():
        try:
            from app.models import AuditLog
            db = next(get_db())
            
            cutoff = datetime.utcnow() - timedelta(days=settings.audit_retention_days)
            count = db.query(AuditLog).filter(AuditLog.created_at < cutoff).delete()
            db.commit()
            logger.info(f"Deleted {count} old audit logs")
        except Exception as e:
            logger.error(f"Error cleaning up logs: {str(e)}")
    
    scheduler.add_job(
        cleanup_logs,
        trigger="cron",
        trigger_args={"day_of_week": "sunday", "hour": 2},
        job_id="audit_cleanup"
    )
    
    logger.info("Default jobs setup complete")

"""Gap analysis service"""
from datetime import datetime, timedelta
from typing import List
import httpx
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models import GapAnalysis
from app.config import settings


class GapAnalysisService:
    """Service for managing gap analysis"""
    
    def __init__(self, db: Session):
        self.db = db
    
    async def fetch_and_store_gaps(self) -> int:
        """Fetch gaps from RAG service and store them"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{settings.rag_service_url}/analytics/gaps",
                    timeout=30.0
                )
                
                if response.status_code != 200:
                    return 0
                
                gaps_data = response.json()
                
                # Clear old gaps (older than 30 days)
                cutoff_date = datetime.utcnow() - timedelta(days=30)
                self.db.query(GapAnalysis).filter(
                    GapAnalysis.detected_at < cutoff_date
                ).delete()
                
                # Add new gaps
                count = 0
                for gap in gaps_data.get("gaps", []):
                    # Check if gap already exists
                    existing = self.db.query(GapAnalysis).filter(
                        GapAnalysis.category == gap.get("category"),
                        GapAnalysis.description == gap.get("description")
                    ).first()
                    
                    if not existing:
                        new_gap = GapAnalysis(
                            category=gap.get("category"),
                            description=gap.get("description"),
                            severity=gap.get("severity", "medium"),
                            affected_queries=gap.get("affected_queries", 0),
                            suggested_documents=gap.get("suggested_documents", []),
                            resolution_priority=gap.get("priority", "medium")
                        )
                        self.db.add(new_gap)
                        count += 1
                
                self.db.commit()
                return count
        except Exception as e:
            print(f"Error fetching gaps: {str(e)}")
            self.db.rollback()
            return 0
    
    def get_critical_gaps(self) -> List[GapAnalysis]:
        """Get critical gaps that need immediate attention"""
        return self.db.query(GapAnalysis).filter(
            GapAnalysis.severity == "critical",
            GapAnalysis.resolution_priority.in_(["high", "urgent"])
        ).order_by(GapAnalysis.detected_at.desc()).all()
    
    def get_gap_statistics(self) -> dict:
        """Get gap analysis statistics"""
        total = self.db.query(func.count(GapAnalysis.id)).scalar()
        
        by_severity = self.db.query(
            GapAnalysis.severity,
            func.count(GapAnalysis.id)
        ).group_by(GapAnalysis.severity).all()
        
        by_category = self.db.query(
            GapAnalysis.category,
            func.count(GapAnalysis.id)
        ).group_by(GapAnalysis.category).all()
        
        # Average affected queries
        avg_affected = self.db.query(
            func.avg(GapAnalysis.affected_queries)
        ).scalar() or 0
        
        return {
            "total_gaps": total,
            "by_severity": {severity: count for severity, count in by_severity},
            "by_category": {category: count for category, count in by_category},
            "avg_affected_queries": avg_affected
        }
    
    def resolve_gap(self, gap_id: int, resolution_details: dict) -> bool:
        """Mark a gap as resolved"""
        try:
            gap = self.db.query(GapAnalysis).filter(GapAnalysis.id == gap_id).first()
            if gap:
                gap.resolved_at = datetime.utcnow()
                gap.resolution_details = resolution_details
                self.db.commit()
                return True
            return False
        except Exception as e:
            print(f"Error resolving gap: {str(e)}")
            self.db.rollback()
            return False

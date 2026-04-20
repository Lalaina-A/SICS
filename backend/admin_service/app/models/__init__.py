"""Database models for SICS Admin Service"""

from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, DateTime, Text, Boolean, JSON, Index
from app.database import Base
import enum


class AuditAction(str, enum.Enum):
    """Audit log actions"""
    CREATE = "CREATE"
    READ = "READ"
    UPDATE = "UPDATE"
    DELETE = "DELETE"
    LOGIN = "LOGIN"
    LOGOUT = "LOGOUT"
    PERMISSION_CHANGE = "PERMISSION_CHANGE"
    GAP_DETECTION = "GAP_DETECTION"
    DOCUMENT_UPLOAD = "DOCUMENT_UPLOAD"


class AuditLog(Base):
    """Audit log for all admin actions"""
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, index=True)
    user_id = Column(String(36), nullable=False, index=True)
    action = Column(String(50), nullable=False)  # Enum: CREATE, UPDATE, DELETE, etc.
    resource_type = Column(String(100), nullable=False)  # e.g., "Document", "User", "Query"
    resource_id = Column(String(36), nullable=True)
    
    # Change tracking
    changes = Column(JSON, nullable=True)  # Before/after values
    reason = Column(Text, nullable=True)  # Why the change was made
    
    # Request context
    ip_address = Column(String(45), nullable=True)  # IPv4 or IPv6
    user_agent = Column(String(500), nullable=True)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    
    __table_args__ = (
        Index("idx_audit_user_id_created", "user_id", "created_at"),
        Index("idx_audit_action", "action"),
        Index("idx_audit_resource", "resource_type", "resource_id"),
    )


class GapAnalysis(Base):
    """Knowledge gap analysis results"""
    __tablename__ = "gap_analyses"

    id = Column(String(36), primary_key=True, index=True)
    
    # Analysis scope
    analysis_date = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    date_from = Column(DateTime, nullable=False)
    date_to = Column(DateTime, nullable=False)
    
    # Gap statistics
    total_queries = Column(Integer, nullable=False)
    gap_queries = Column(Integer, nullable=False)
    gap_percentage = Column(Float, nullable=False)
    
    # Top gap reasons
    top_gaps = Column(JSON, nullable=True)  # List of {reason, count}
    
    # Clearance level analysis
    by_clearance = Column(JSON, nullable=True)  # Stats by clearance level
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    __table_args__ = (
        Index("idx_gap_analysis_date", "analysis_date"),
    )


class AnalyticsSnapshot(Base):
    """Periodic analytics snapshots"""
    __tablename__ = "analytics_snapshots"

    id = Column(String(36), primary_key=True, index=True)
    
    # Time period
    period = Column(String(20), nullable=False)  # "hourly", "daily", "weekly"
    period_start = Column(DateTime, nullable=False)
    period_end = Column(DateTime, nullable=False)
    
    # Key metrics
    total_users = Column(Integer, nullable=False)
    active_users = Column(Integer, nullable=False)
    total_queries = Column(Integer, nullable=False)
    total_documents = Column(Integer, nullable=False)
    avg_query_confidence = Column(Float, nullable=True)
    
    # Performance metrics
    avg_response_time_ms = Column(Float, nullable=True)
    search_success_rate = Column(Float, nullable=True)
    
    # Detailed data
    metrics_by_clearance = Column(JSON, nullable=True)
    top_queries = Column(JSON, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    __table_args__ = (
        Index("idx_analytics_period", "period", "period_start"),
    )


class SystemHealth(Base):
    """System health and performance monitoring"""
    __tablename__ = "system_health"

    id = Column(String(36), primary_key=True, index=True)
    
    # Service status
    auth_service_healthy = Column(Boolean, default=True, nullable=False)
    rag_service_healthy = Column(Boolean, default=True, nullable=False)
    social_service_healthy = Column(Boolean, default=True, nullable=False)
    database_healthy = Column(Boolean, default=True, nullable=False)
    
    # Performance
    database_connections = Column(Integer, nullable=True)
    cache_hit_rate = Column(Float, nullable=True)
    error_rate = Column(Float, nullable=True)
    
    # Resource usage
    cpu_usage_percent = Column(Float, nullable=True)
    memory_usage_percent = Column(Float, nullable=True)
    disk_usage_percent = Column(Float, nullable=True)
    
    # Timestamps
    checked_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    
    __table_args__ = (
        Index("idx_system_health_checked", "checked_at"),
    )

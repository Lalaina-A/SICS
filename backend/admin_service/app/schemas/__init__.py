"""Pydantic schemas for SICS Admin Service"""

from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field


# ============================================
# Audit Log Schemas
# ============================================

class AuditLogRequest(BaseModel):
    """Request to log an audit event"""
    user_id: Optional[str] = None
    action: str
    resource_type: str
    resource_id: Optional[str] = None
    changes: Optional[Dict[str, Any]] = None
    reason: Optional[str] = None
    ip_address: Optional[str] = None


class AuditLogResponse(BaseModel):
    """Audit log entry response"""
    id: str
    user_id: str
    action: str
    resource_type: str
    resource_id: Optional[str] = None
    details: Optional[Dict[str, Any]] = None
    ip_address: Optional[str] = None
    status: str = "success"
    created_at: datetime
    
    class Config:
        from_attributes = True


# ============================================
# Gap Analysis Schemas
# ============================================

class GapAnalysisResponse(BaseModel):
    """Gap analysis results"""
    id: str
    analysis_date: datetime
    total_queries: int
    gap_queries: int
    gap_percentage: float
    top_gaps: Optional[List[Dict[str, Any]]] = None
    created_at: datetime
    
    class Config:
        from_attributes = True


GapAnalysisSchema = GapAnalysisResponse


# ============================================
# Analytics Schemas
# ============================================

class AnalyticsMetrics(BaseModel):
    """System-wide analytics metrics"""
    total_users: int
    active_users: int
    total_queries: int
    total_documents: int
    avg_query_confidence: Optional[float] = None
    search_success_rate: Optional[float] = None
    avg_response_time_ms: Optional[float] = None


class AnalyticsSnapshotResponse(BaseModel):
    """Analytics snapshot response"""
    id: str
    period: str
    period_start: datetime
    period_end: datetime
    metrics: AnalyticsMetrics
    created_at: datetime
    
    class Config:
        from_attributes = True


AnalyticsSnapshotSchema = AnalyticsSnapshotResponse


# ============================================
# System Health Schemas
# ============================================

class ServiceStatus(BaseModel):
    """Status of a service"""
    name: str
    healthy: bool
    last_checked: datetime


class SystemHealthResponse(BaseModel):
    """System health status"""
    services: List[ServiceStatus]
    database_healthy: bool
    error_rate: Optional[float] = None
    cache_hit_rate: Optional[float] = None
    timestamp: datetime


SystemHealthSchema = SystemHealthResponse


# ============================================
# Admin Dashboard Schemas
# ============================================

class DashboardOverview(BaseModel):
    """Dashboard overview metrics"""
    total_users: int
    active_today: int
    documents_indexed: int
    queries_today: int
    gap_percentage: float
    system_healthy: bool
    last_updated: datetime


class UserActivityReport(BaseModel):
    """User activity report"""
    user_id: str
    queries_count: int
    documents_uploaded: int
    last_activity: datetime
    clearance_level: int
    active: bool


AuditLogSchema = AuditLogResponse
CreateAuditLogSchema = AuditLogRequest
GapAnalysisSchema = GapAnalysisResponse
AnalyticsSnapshotSchema = AnalyticsSnapshotResponse
SystemHealthSchema = SystemHealthResponse

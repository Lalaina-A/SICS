"""Pydantic schemas for SICS RAG Service"""

from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, Field


# ============================================
# Document Schemas
# ============================================

class DocumentMetadata(BaseModel):
    """Document metadata"""
    tags: Optional[List[str]] = None
    keywords: Optional[List[str]] = None
    author: Optional[str] = None
    source: Optional[str] = None


class DocumentUploadRequest(BaseModel):
    """Request to upload a document"""
    clearance_level: int = Field(1, ge=1, le=4)
    metadata: Optional[DocumentMetadata] = None


class DocumentResponse(BaseModel):
    """Document response"""
    id: str
    filename: str
    content_type: str
    file_size: int
    clearance_level: int
    status: str
    chunk_count: Optional[int] = None
    progress_current: int = 0
    progress_total: int = 0
    processing_phase: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True


class ChunkResponse(BaseModel):
    """Chunk response"""
    id: str
    document_id: str
    content: str
    chunk_index: int
    char_count: int
    token_count: Optional[int] = None
    created_at: datetime
    
    class Config:
        from_attributes = True


# ============================================
# Search Schemas
# ============================================

class SearchQuery(BaseModel):
    """Query for hybrid search"""
    query: str = Field(..., min_length=1, max_length=2000)
    user_clearance: int = Field(..., ge=1, le=4)
    limit: int = Field(10, ge=1, le=50)
    min_similarity: float = Field(0.5, ge=0.0, le=1.0)


class SearchResult(BaseModel):
    """Search result item"""
    chunk_id: str
    document_id: str
    filename: str
    content: str
    similarity_score: float
    chunk_index: int


class SearchResponse(BaseModel):
    """Search response"""
    query: str
    results: List[SearchResult]
    total_results: int
    processing_time_ms: float


# ============================================
# RAG/LLM Schemas
# ============================================

class RAGRequest(BaseModel):
    """Request for RAG generation"""
    query: str = Field(..., min_length=1, max_length=2000)
    user_id: str
    user_clearance: int = Field(..., ge=1, le=4)
    include_sources: bool = True
    temperature: Optional[float] = None


class CitationSource(BaseModel):
    """Citation source from document"""
    index: Optional[int] = None
    chunk_id: str
    filename: str
    page: Optional[int] = None


class RAGResponse(BaseModel):
    """RAG generation response"""
    query: str
    answer: str
    confidence: float = Field(..., ge=0.0, le=1.0)
    sources: List[CitationSource]
    is_complete: bool  # True if answer from documents, False if gap
    processing_time_ms: float


# ============================================
# Streaming Response Schema
# ============================================

class StreamingRAGResponse(BaseModel):
    """Streaming RAG response chunk"""
    type: str  # "content", "source", "complete", "error"
    data: str  # Depending on type
    timestamp: datetime


# ============================================
# Query Analytics
# ============================================

class QueryAnalyticsRequest(BaseModel):
    """Request for query analytics"""
    user_id: str
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None


class QueryAnalyticsResponse(BaseModel):
    """Query analytics response"""
    total_queries: int
    gap_queries: int
    gap_percentage: float
    avg_confidence: float
    top_gaps: List[dict]
    date_range: dict


# ============================================
# Health Check
# ============================================

class HealthResponse(BaseModel):
    """Health check response"""
    status: str
    database: str
    qdrant: str
    service: str

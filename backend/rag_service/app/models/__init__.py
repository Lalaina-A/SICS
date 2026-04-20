"""Database models for SICS RAG Service"""

from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, DateTime, Text, Boolean, ForeignKey, Enum, JSON
from sqlalchemy.orm import relationship
from app.database import Base
import enum


class ClearanceLevel(int, enum.Enum):
    """User clearance levels"""
    PUBLIC = 1
    RESTRICTED = 2
    CONFIDENTIAL = 3
    SECRET = 4


class Document(Base):
    """Uploaded documents"""
    __tablename__ = "documents"

    id = Column(String(36), primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    uploaded_by_id = Column(String(36), nullable=False, index=True)
    uploaded_by_clearance = Column(Integer, nullable=False)  # Clearance level of uploader
    content_type = Column(String(100), nullable=False)
    file_size = Column(Integer, nullable=False)  # in bytes
    clearance_level = Column(Integer, default=1, nullable=False)  # Min clearance needed to access
    
    # Processing status
    status = Column(String(20), default="processing", nullable=False)  # processing, completed, failed
    error_message = Column(Text, nullable=True)
    
    # Metadata
    source_url = Column(String(2048), nullable=True)
    metadata = Column(JSON, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Relationships
    chunks = relationship("DocumentChunk", back_populates="document", cascade="all, delete-orphan")
    
    __table_args__ = (
        {"indexes": [("uploaded_by_id", ), ("clearance_level", ), ("status", )]},
    )


class DocumentChunk(Base):
    """Extracted chunks from documents"""
    __tablename__ = "document_chunks"

    id = Column(String(36), primary_key=True, index=True)
    document_id = Column(String(36), ForeignKey("documents.id"), nullable=False, index=True)
    
    # Chunk content
    content = Column(Text, nullable=False)
    chunk_index = Column(Integer, nullable=False)
    
    # Embeddings
    embedding = Column(JSON, nullable=True)  # Store embedding vector
    embedding_model = Column(String(255), nullable=True)
    
    # Text statistics
    char_count = Column(Integer, nullable=False)
    token_count = Column(Integer, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Relationships
    document = relationship("Document", back_populates="chunks")
    
    __table_args__ = (
        {"indexes": [("document_id", ), ("chunk_index", )]},
    )


class UserQuery(Base):
    """User queries for analytics and gap detection"""
    __tablename__ = "user_queries"

    id = Column(String(36), primary_key=True, index=True)
    user_id = Column(String(36), nullable=False, index=True)
    user_clearance = Column(Integer, nullable=False)
    
    # Query details
    query_text = Column(Text, nullable=False)
    
    # Response details
    answer = Column(Text, nullable=True)
    confidence_score = Column(Float, nullable=True)
    found_in_documents = Column(Boolean, default=False, nullable=False)
    
    # Gap detection
    is_gap = Column(Boolean, default=False, nullable=False)
    gap_reason = Column(String(255), nullable=True)
    
    # Relevant chunks used
    used_chunk_ids = Column(JSON, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    
    __table_args__ = (
        {"indexes": [("user_id", ), ("created_at", ), ("is_gap", )]},
    )


class RAGSession(Base):
    """RAG conversation sessions for streaming contexts"""
    __tablename__ = "rag_sessions"

    id = Column(String(36), primary_key=True, index=True)
    user_id = Column(String(36), nullable=False, index=True)
    user_clearance = Column(Integer, nullable=False)
    
    # Session context
    context_documents = Column(JSON, nullable=True)  # List of doc IDs used in session
    conversation_history = Column(JSON, nullable=True)  # Q&A pairs
    
    # Status
    is_active = Column(Boolean, default=True, nullable=False)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    expires_at = Column(DateTime, nullable=True)
    
    __table_args__ = (
        {"indexes": [("user_id", ), ("is_active", )]},
    )

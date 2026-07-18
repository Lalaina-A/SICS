"""Configuration for SICS RAG Service"""

import os
from functools import lru_cache

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings from environment variables"""

    # FastAPI
    DEBUG: bool = os.getenv("DEBUG", "False").lower() == "true"
    PORT: int = int(os.getenv("PORT", 8001))
    HOST: str = os.getenv("HOST", "0.0.0.0")

    # Database
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", "postgresql+psycopg://sics_rag:secret@localhost:5432/sics_rag"
    )
    SQLALCHEMY_ECHO: bool = os.getenv("SQLALCHEMY_ECHO", "False").lower() == "true"

    # Qdrant Vector Database
    QDRANT_URL: str = os.getenv("QDRANT_URL", "http://localhost:6333")
    QDRANT_API_KEY: str = os.getenv("QDRANT_API_KEY", "qdrant-dev-secret")

    # JWT Authentication
    JWT_SECRET: str = os.getenv("JWT_SECRET", "super-secret-key-change-in-production")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_EXPIRATION_HOURS: int = int(os.getenv("JWT_EXPIRATION_HOURS", 24))

    # Service URLs
    AUTH_SERVICE_URL: str = os.getenv("AUTH_SERVICE_URL", "http://localhost:3001")
    ADMIN_SERVICE_URL: str = os.getenv("ADMIN_SERVICE_URL", "http://localhost:8002")
    INTERNAL_SERVICE_TOKEN: str = os.getenv("INTERNAL_SERVICE_TOKEN", "internal-token")

    # Google Gemini — accept both GOOGLE_API_KEY and GEMINI_API_KEY
    GOOGLE_API_KEY: str = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY", "")

    # Document Processing
    MAX_FILE_SIZE_MB: int = int(os.getenv("MAX_FILE_SIZE_MB", 100))
    ALLOWED_DOCUMENT_TYPES: str = os.getenv("ALLOWED_DOCUMENT_TYPES", "pdf,docx,xlsx,pptx,txt,html")
    CHUNK_SIZE: int = int(os.getenv("CHUNK_SIZE", 1024))
    CHUNK_OVERLAP: int = int(os.getenv("CHUNK_OVERLAP", 128))

    # Embeddings
    EMBEDDING_MODEL: str = os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
    EMBEDDING_DIMENSION: int = int(os.getenv("EMBEDDING_DIMENSION", 384))
    EMBEDDING_BATCH_SIZE: int = int(os.getenv("EMBEDDING_BATCH_SIZE", 64))

    # Server
    UVICORN_WORKERS: int = int(os.getenv("UVICORN_WORKERS", 2))

    # Hybrid Search
    BM25_WEIGHT: float = float(os.getenv("BM25_WEIGHT", 0.3))
    DENSE_WEIGHT: float = float(os.getenv("DENSE_WEIGHT", 0.7))
    SEARCH_LIMIT: int = int(os.getenv("SEARCH_LIMIT", 10))
    RERANK_THRESHOLD: float = float(os.getenv("RERANK_THRESHOLD", 0.5))

    # RAG Generation
    MIN_CONTEXT_SIMILARITY: float = float(os.getenv("MIN_CONTEXT_SIMILARITY", 0.35))
    MAX_CONTEXT_CHUNKS: int = int(os.getenv("MAX_CONTEXT_CHUNKS", 5))
    GENERATION_TEMPERATURE: float = float(os.getenv("GENERATION_TEMPERATURE", 0.3))
    GENERATION_MAX_TOKENS: int = int(os.getenv("GENERATION_MAX_TOKENS", 1000))

    # Logging
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")

    class Config:
        env_file = ".env"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    """Get settings (cached)"""
    return Settings()

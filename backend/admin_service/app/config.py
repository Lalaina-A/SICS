"""Configuration for SICS Admin Service"""

import os
from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings from environment variables"""

    # FastAPI
    DEBUG: bool = os.getenv("DEBUG", "False").lower() == "true"
    PORT: int = int(os.getenv("PORT", 8002))
    HOST: str = os.getenv("HOST", "0.0.0.0")

    # Database
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg://sics_admin:secret@localhost:5432/sics_admin"
    )
    SQLALCHEMY_ECHO: bool = os.getenv("SQLALCHEMY_ECHO", "False").lower() == "true"

    # JWT Authentication
    JWT_SECRET: str = os.getenv("JWT_SECRET", "super-secret-key-change-in-production")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_EXPIRATION_HOURS: int = int(os.getenv("JWT_EXPIRATION_HOURS", 24))

    # Service URLs
    AUTH_SERVICE_URL: str = os.getenv("AUTH_SERVICE_URL", "http://localhost:3001")
    RAG_SERVICE_URL: str = os.getenv("RAG_SERVICE_URL", "http://localhost:8001")
    SOCIAL_SERVICE_URL: str = os.getenv("SOCIAL_SERVICE_URL", "http://localhost:3002")
    INTERNAL_SERVICE_TOKEN: str = os.getenv("INTERNAL_SERVICE_TOKEN", "internal-token")

    # Gap Analysis
    GAP_ANALYSIS_THRESHOLD: float = float(os.getenv("GAP_ANALYSIS_THRESHOLD", 0.5))
    GAP_ANALYSIS_INTERVAL_HOURS: int = int(os.getenv("GAP_ANALYSIS_INTERVAL_HOURS", 24))

    # Audit Logging
    ENABLE_AUDIT_LOGGING: bool = os.getenv("ENABLE_AUDIT_LOGGING", "True").lower() == "true"
    AUDIT_LOG_RETENTION_DAYS: int = int(os.getenv("AUDIT_LOG_RETENTION_DAYS", 90))

    # Scheduling
    JOB_SCHEDULING_TIMEZONE: str = os.getenv("JOB_SCHEDULING_TIMEZONE", "UTC")
    NIGHTLY_JOB_HOUR: int = int(os.getenv("NIGHTLY_JOB_HOUR", 2))

    # Logging
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")

    class Config:
        env_file = ".env"
        case_sensitive = True

    @property
    def auth_service_url(self) -> str:
        return self.AUTH_SERVICE_URL

    @property
    def rag_service_url(self) -> str:
        return self.RAG_SERVICE_URL

    @property
    def social_service_url(self) -> str:
        return self.SOCIAL_SERVICE_URL

    @property
    def audit_retention_days(self) -> int:
        return self.AUDIT_LOG_RETENTION_DAYS

    @property
    def gap_sync_schedule(self) -> str:
        return f"{self.NIGHTLY_JOB_HOUR:02d}:00"


@lru_cache()
def get_settings() -> Settings:
    """Get settings (cached)"""
    return Settings()


settings = get_settings()

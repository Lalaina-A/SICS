"""FastAPI application for SICS Admin Service"""

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import structlog

from app.config import get_settings
from app.database import engine, Base
from app.services.scheduler import get_scheduler, setup_default_jobs
from app.routers import audit, analytics, health, dashboard

# Configure structlog
structlog.configure(
    processors=[
        structlog.stdlib.filter_by_level,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.stdlib.PositionalArgumentsFormatter(),
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.processors.UnicodeDecoder(),
        structlog.processors.JSONRenderer()
    ],
    context_class=dict,
    logger_factory=structlog.stdlib.LoggerFactory(),
    cache_logger_on_first_use=True,
)

logger = structlog.get_logger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """FastAPI lifespan events (startup/shutdown)"""
    # Startup
    logger.info("🚀 Admin Service starting up", port=settings.PORT)
    
    # Create database tables
    Base.metadata.create_all(bind=engine)
    logger.info("✅ Database tables created/verified")
    
    # Setup and start scheduler
    scheduler = get_scheduler()
    setup_default_jobs()
    scheduler.start()
    logger.info("📅 Scheduler started", jobs_count=len(scheduler.get_jobs()))
    
    yield
    
    # Shutdown
    logger.info("📴 Admin Service shutting down")
    scheduler.stop()
    logger.info("✅ Scheduler stopped")


# Create FastAPI app
app = FastAPI(
    title="SICS Admin Service",
    description="Administration service with gap analysis, analytics, and audit logging",
    version="0.1.0",
    lifespan=lifespan,
    docs_url="/docs",
    openapi_url="/openapi.json"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(audit.router)
app.include_router(analytics.router)
app.include_router(health.router)
app.include_router(dashboard.router)


# Routes - Health & Info
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "admin-service"}


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "SICS Admin Service",
        "version": "0.1.0",
        "docs": "/docs",
        "openapi": "/openapi.json"
    }


# Global error handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler"""
    logger.error("Unhandled exception", exc_info=exc, path=request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG
    )

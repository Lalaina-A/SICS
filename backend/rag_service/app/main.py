"""FastAPI application for SICS RAG Service"""

import logging
from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.database import Base, engine
from app.routers import analytics, documents, rag, search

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
        structlog.processors.JSONRenderer(),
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
    logger.info("🚀 RAG Service starting up", port=settings.PORT)

    # Create database tables
    Base.metadata.create_all(bind=engine)
    logger.info("✅ Database tables created/verified")

    # Ensure Qdrant collection exists
    from app.services import VectorSearchService as _VS

    _vs_init = _VS(settings.QDRANT_URL, settings.QDRANT_API_KEY, settings.EMBEDDING_DIMENSION)
    try:
        _vs_init.ensure_collection("documents")
        logger.info("✅ Qdrant collection 'documents' ready")
    except Exception as _e:
        logger.warning(f"⚠️ Could not ensure Qdrant collection (Qdrant may not be ready yet): {_e}")

    yield

    # Shutdown
    logger.info("📴 RAG Service shutting down")


# Create FastAPI app
app = FastAPI(
    title="SICS RAG Service",
    description="Retrieval-Augmented Generation service with hybrid search",
    version="0.1.0",
    lifespan=lifespan,
    docs_url="/docs",
    openapi_url="/openapi.json",
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Routes - Health & Info
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "rag-service"}


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "SICS RAG Service",
        "version": "0.1.0",
        "docs": "/docs",
        "openapi": "/openapi.json",
    }


# Include routers
app.include_router(search.router, prefix="/api/rag")
app.include_router(rag.router, prefix="/api/rag")
app.include_router(documents.router, prefix="/api/rag")
app.include_router(analytics.router, prefix="/api/rag")


# Global error handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler"""
    logger.error("Unhandled exception", exc_info=exc, path=request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)

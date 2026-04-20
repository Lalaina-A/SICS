"""Search endpoints for RAG service"""

import logging
import time
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import SearchQuery, SearchResponse, SearchResult
from app.services import EmbeddingService, VectorSearchService
from app.services.hybrid_search import HybridSearchService
from app.utils.auth import verify_jwt_token
from app.models import Document, DocumentChunk
from app.config import get_settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/search", tags=["search"])
settings = get_settings()

# Initialize services
embedding_service = EmbeddingService(settings.EMBEDDING_MODEL)
vector_search = VectorSearchService(
    settings.QDRANT_URL,
    settings.QDRANT_API_KEY,
    settings.EMBEDDING_DIMENSION
)
hybrid_search = HybridSearchService(
    settings.BM25_WEIGHT,
    settings.DENSE_WEIGHT
)


@router.post("/", response_model=SearchResponse)
async def search(
    query: SearchQuery,
    db: Session = Depends(get_db),
    user_data: dict = Depends(verify_jwt_token)
):
    """Perform hybrid search across documents"""
    try:
        start_time = time.time()

        # Generate query embedding
        query_embedding = embedding_service.embed(query.query)

        # Vector search
        vector_results = vector_search.search(
            query_embedding=query_embedding,
            limit=query.limit,
            min_score=query.min_similarity
        )

        # Filter by clearance level
        allowed_results = [
            r for r in vector_results
            if r.get("clearance_level", 1) <= query.user_clearance
        ]

        # Create SearchResult objects
        search_results = [
            SearchResult(
                chunk_id=r["chunk_id"],
                document_id=r["document_id"],
                filename=r.get("filename", "Unknown"),
                content=r.get("content", ""),
                similarity_score=float(r["score"]),
                chunk_index=r.get("chunk_index", 0)
            )
            for r in allowed_results
        ]

        processing_time = (time.time() - start_time) * 1000

        logger.info(
            f"✓ Search completed for user {user_data['user_id']}: "
            f"{len(search_results)}/{len(vector_results)} results (after clearance filtering)"
        )

        return SearchResponse(
            query=query.query,
            results=search_results,
            total_results=len(search_results),
            processing_time_ms=processing_time
        )

    except Exception as e:
        logger.error(f"Search failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Search failed"
        )


@router.get("/health")
async def search_health():
    """Health check for search service"""
    return {
        "status": "healthy",
        "embedding_model": settings.EMBEDDING_MODEL,
        "embedding_dim": settings.EMBEDDING_DIMENSION,
    }

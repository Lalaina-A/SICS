"""RAG/Generation endpoints"""

import logging
import time
import uuid
from typing import AsyncGenerator
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
import json
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import RAGRequest, RAGResponse, CitationSource, SearchQuery, SearchResult
from app.services import EmbeddingService, VectorSearchService
from app.services.rag import RAGService
from app.utils.auth import verify_jwt_token
from app.models import UserQuery
from app.config import get_settings

logger = logging.getLogger(__name__)
router = APIRouter(tags=["rag"])
settings = get_settings()

# Initialize services
embedding_service = EmbeddingService(settings.EMBEDDING_MODEL)
vector_search = VectorSearchService(
    settings.QDRANT_URL,
    settings.QDRANT_API_KEY,
    settings.EMBEDDING_DIMENSION
)
rag_service = RAGService()


@router.post("/generate", response_model=RAGResponse)
async def generate_with_rag(
    request: RAGRequest,
    db: Session = Depends(get_db),
    user_data: dict = Depends(verify_jwt_token)
):
    """Generate answer using RAG"""
    try:
        start_time = time.time()

        # Verify user clearance
        if request.user_clearance != user_data["clearance_level"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Clearance level mismatch"
            )

        # Generate query embedding
        query_embedding = embedding_service.embed(request.query)

        # Vector search
        vector_results = vector_search.search(
            query_embedding=query_embedding,
            limit=settings.MAX_CONTEXT_CHUNKS,
            min_score=settings.MIN_CONTEXT_SIMILARITY
        )

        # Filter by clearance level
        allowed_results = [
            r for r in vector_results
            if r.get("clearance_level", 1) <= request.user_clearance
        ]

        found_documents = len(allowed_results) > 0

        # Generate answer
        answer, confidence = rag_service.generate_with_context(
            query=request.query,
            context_chunks=allowed_results,
            temperature=request.temperature,
        )

        # Detect gap
        is_gap, gap_reason = rag_service.detect_gap(
            query=request.query,
            confidence=confidence,
            found_documents=found_documents
        )

        # Store query for analytics
        query_record = UserQuery(
            id=str(uuid.uuid4()),
            user_id=request.user_id,
            user_clearance=request.user_clearance,
            query_text=request.query,
            answer=answer,
            confidence_score=confidence,
            found_in_documents=found_documents,
            is_gap=is_gap,
            gap_reason=gap_reason,
            used_chunk_ids=[r.get("chunk_id") for r in allowed_results]
        )
        db.add(query_record)
        db.commit()

        # Create citation sources
        sources = [
            CitationSource(
                index=i,
                chunk_id=r.get("chunk_id"),
                filename=r.get("filename", "Unknown"),
                page=r.get("page")
            )
            for i, r in enumerate(allowed_results[:settings.MAX_CONTEXT_CHUNKS], 1)
        ] if request.include_sources else []

        processing_time = (time.time() - start_time) * 1000

        logger.info(
            f"✓ RAG generation completed: query={request.query[:50]}... "
            f"confidence={confidence:.2%} gap={is_gap}"
        )

        return RAGResponse(
            query=request.query,
            answer=answer,
            confidence=confidence,
            sources=sources,
            is_complete=not is_gap,
            processing_time_ms=processing_time
        )

    except Exception as e:
        logger.error(f"RAG generation failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="RAG generation failed"
        )


@router.post("/stream")
async def stream_rag_generation(
    request: RAGRequest,
    db: Session = Depends(get_db),
    user_data: dict = Depends(verify_jwt_token)
):
    """Stream RAG-generated response"""
    try:
        async def generate() -> AsyncGenerator[str, None]:
            start_time = time.time()

            # Generate query embedding
            query_embedding = embedding_service.embed(request.query)

            # Vector search
            vector_results = vector_search.search(
                query_embedding=query_embedding,
                limit=settings.MAX_CONTEXT_CHUNKS,
                min_score=settings.MIN_CONTEXT_SIMILARITY
            )

            # Filter by clearance level
            allowed_results = [
                r for r in vector_results
                if r.get("clearance_level", 1) <= request.user_clearance
            ]

            # Emit sources first
            if request.include_sources and allowed_results:
                yield json.dumps({
                    "type": "sources",
                    "data": [
                        {
                            "index": i,
                            "chunk_id": r.get("chunk_id"),
                            "filename": r.get("filename"),
                            "score": r.get("score"),
                            "content": r.get("content")
                        }
                        for i, r in enumerate(allowed_results, 1)
                    ]
                }) + "\n"

            # Generate and stream answer
            answer, confidence = rag_service.generate_with_context(
                query=request.query,
                context_chunks=allowed_results,
                temperature=request.temperature,
            )

            # Stream answer in chunks
            chunk_size = 20
            for i in range(0, len(answer), chunk_size):
                chunk = answer[i:i + chunk_size]
                yield json.dumps({
                    "type": "content",
                    "data": chunk
                }) + "\n"

            # Emit completion
            yield json.dumps({
                "type": "complete",
                "data": {
                    "confidence": confidence,
                    "processing_time_ms": (time.time() - start_time) * 1000
                }
            }) + "\n"

            # Store query for analytics
            try:
                query_record = UserQuery(
                    id=str(uuid.uuid4()),
                    user_id=request.user_id,
                    user_clearance=request.user_clearance,
                    query_text=request.query,
                    retrieved_chunks=json.dumps([{
                        "chunk_id": r.get("chunk_id"),
                        "filename": r.get("filename"),
                        "score": r.get("score"),
                    } for r in allowed_results]),
                    answer_text=answer,
                    confidence_score=confidence,
                    gap_detected=confidence < 0.3,
                    gap_reason="Low confidence" if confidence < 0.3 else None,
                    processing_time_ms=(time.time() - start_time) * 1000,
                )
                db.add(query_record)
                db.commit()
            except Exception as e:
                logger.warning(f"Failed to store query record: {e}")

        return StreamingResponse(
            generate(),
            media_type="application/x-ndjson"
        )

    except Exception as e:
        logger.error(f"Stream RAG generation failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Stream generation failed"
        )

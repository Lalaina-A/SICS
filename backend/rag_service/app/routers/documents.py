"""Document management endpoints"""

import asyncio
import logging
import os
import shutil
import uuid
from typing import List, Optional

import requests
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import Document, DocumentChunk
from app.schemas import ChunkResponse, DocumentResponse, DocumentUploadRequest
from app.services import EmbeddingService, VectorSearchService
from app.utils import DocumentProcessor
from app.utils.auth import verify_jwt_token

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/documents", tags=["documents"])
settings = get_settings()

# Initialize services
embedding_service = EmbeddingService(settings.EMBEDDING_MODEL)
vector_search = VectorSearchService(
    settings.QDRANT_URL, settings.QDRANT_API_KEY, settings.EMBEDDING_DIMENSION
)


UPLOAD_DIR = "/tmp/rag-uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.get("/", response_model=List[DocumentResponse])
async def list_documents(
    db: Session = Depends(get_db), user_data: dict = Depends(verify_jwt_token)
):
    """List documents — ADMIN sees all, others see only their own"""
    try:
        query = db.query(Document)

        if user_data.get("role") != "ADMIN":
            query = query.filter(Document.uploaded_by_id == user_data["user_id"])

        docs = query.all()

        result = []
        for doc in docs:
            chunk_count = (
                db.query(DocumentChunk).filter(DocumentChunk.document_id == doc.id).count()
            )
            result.append(
                DocumentResponse(
                    id=doc.id,
                    filename=doc.filename,
                    content_type=doc.content_type,
                    file_size=doc.file_size,
                    clearance_level=doc.clearance_level,
                    status=doc.status,
                    chunk_count=chunk_count,
                    progress_current=doc.progress_current or 0,
                    progress_total=doc.progress_total or 0,
                    processing_phase=doc.processing_phase,
                    error_message=doc.error_message,
                    created_at=doc.created_at,
                )
            )

        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to list documents: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to retrieve documents"
        )


@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    file: UploadFile = File(...),
    clearance_level: int = Form(1),
    db: Session = Depends(get_db),
    user_data: dict = Depends(verify_jwt_token),
):
    """Upload and process a document"""
    try:
        # Validate file
        filename = file.filename or "unknown"
        file_path = os.path.join(UPLOAD_DIR, f"{uuid.uuid4()}_{filename}")

        # Save uploaded file
        with open(file_path, "wb") as f:
            contents = await file.read()
            f.write(contents)

        # Validate file
        is_valid, message = DocumentProcessor.validate_file(file_path, settings.MAX_FILE_SIZE_MB)
        if not is_valid:
            os.remove(file_path)
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=message)

        # Create document record
        doc_id = str(uuid.uuid4())
        doc = Document(
            id=doc_id,
            filename=filename,
            uploaded_by_id=user_data["user_id"],
            uploaded_by_clearance=user_data["clearance_level"],
            content_type=file.content_type or "application/octet-stream",
            file_size=len(contents),
            clearance_level=clearance_level,
            status="processing",
        )
        db.add(doc)
        db.commit()

        # Process document asynchronously
        asyncio.create_task(_process_document_async(doc_id, file_path, db, settings))

        logger.info(f"✓ Document uploaded: {filename} (ID: {doc_id})")

        return DocumentResponse(
            id=doc_id,
            filename=filename,
            content_type=file.content_type or "application/octet-stream",
            file_size=len(contents),
            clearance_level=clearance_level,
            status="processing",
            chunk_count=0,
            created_at=doc.created_at,
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to upload document: {e}")
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Document upload failed"
        )


@router.get("/{doc_id}", response_model=DocumentResponse)
async def get_document(
    doc_id: str, db: Session = Depends(get_db), user_data: dict = Depends(verify_jwt_token)
):
    """Get document details"""
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

        # Check clearance
        if doc.clearance_level > user_data["clearance_level"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient clearance to access this document",
            )

        chunk_count = db.query(DocumentChunk).filter(DocumentChunk.document_id == doc_id).count()

        return DocumentResponse(
            id=doc.id,
            filename=doc.filename,
            content_type=doc.content_type,
            file_size=doc.file_size,
            clearance_level=doc.clearance_level,
            status=doc.status,
            chunk_count=chunk_count,
            progress_current=doc.progress_current or 0,
            progress_total=doc.progress_total or 0,
            processing_phase=doc.processing_phase,
            error_message=doc.error_message,
            created_at=doc.created_at,
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get document: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to retrieve document"
        )


@router.get("/{doc_id}/chunks", response_model=List[ChunkResponse])
async def list_document_chunks(
    doc_id: str, db: Session = Depends(get_db), user_data: dict = Depends(verify_jwt_token)
):
    """List chunks for a document"""
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

        if doc.clearance_level > user_data["clearance_level"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient clearance to access this document",
            )

        chunks = (
            db.query(DocumentChunk)
            .filter(DocumentChunk.document_id == doc_id)
            .order_by(DocumentChunk.chunk_index)
            .all()
        )

        return [
            ChunkResponse(
                id=c.id,
                document_id=c.document_id,
                content=c.content,
                chunk_index=c.chunk_index,
                char_count=c.char_count,
                token_count=c.token_count,
                created_at=c.created_at,
            )
            for c in chunks
        ]

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to list chunks for document {doc_id}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to retrieve chunks"
        )


@router.delete("/{doc_id}")
async def delete_document(
    doc_id: str, db: Session = Depends(get_db), user_data: dict = Depends(verify_jwt_token)
):
    """Delete a document — only the uploader or an ADMIN may delete"""
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

        # Authorisation check
        if doc.uploaded_by_id != user_data["user_id"] and user_data.get("role") != "ADMIN":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to delete this document",
            )

        # Remove vectors from Qdrant first
        vector_search.delete_by_document(doc_id)

        # Delete DB record (cascade removes chunks)
        db.delete(doc)
        db.commit()

        logger.info(f"✓ Document deleted: {doc_id}")
        return {"success": True, "message": "Document deleted"}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete document {doc_id}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to delete document"
        )


class UpdateClearanceRequest(BaseModel):
    clearance_level: int


@router.patch("/{doc_id}/clearance")
async def update_document_clearance(
    doc_id: str,
    body: UpdateClearanceRequest,
    db: Session = Depends(get_db),
    user_data: dict = Depends(verify_jwt_token),
):
    """Update a document's clearance level — ADMIN only.

    Upgrading (e.g. L1→L4): instant, restricts access.
    Downgrading (e.g. L4→L1): instant, broadens access — logged for audit.
    Qdrant vector metadata is updated in-place so RAG retrieval respects the new level immediately.
    """
    try:
        if user_data.get("role") != "ADMIN":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only admins can change document clearance",
            )

        new_level = body.clearance_level
        if new_level not in (1, 2, 3, 4):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Clearance level must be 1, 2, 3, or 4",
            )

        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

        old_level = doc.clearance_level
        if old_level == new_level:
            return {"success": True, "message": "Clearance level unchanged", "old_level": old_level, "new_level": new_level}

        is_downgrade = new_level < old_level

        # 1. Update PostgreSQL
        doc.clearance_level = new_level
        db.commit()

        # 2. Update Qdrant vector metadata for all chunks of this document
        from qdrant_client.models import FieldCondition, Filter, MatchValue, PointIdsList

        try:
            # Find all Qdrant points for this document
            scroll_result = vector_search.client.scroll(
                collection_name="documents",
                scroll_filter=Filter(
                    must=[FieldCondition(key="document_id", match=MatchValue(value=doc_id))]
                ),
                with_payload=["chunk_id"],
                with_vectors=False,
                limit=10000,
            )
            points = scroll_result[0]

            if points:
                point_ids = [p.id for p in points]
                vector_search.client.set_payload(
                    collection_name="documents",
                    payload={"clearance_level": new_level},
                    points=PointIdsList(points=point_ids),
                )
                logger.info(f"✓ Updated clearance on {len(point_ids)} Qdrant vectors for document {doc_id}")
        except Exception as e:
            logger.warning(f"Qdrant metadata update failed (DB is updated): {e}")

        # 3. Log to admin audit service
        try:
            requests.post(
                f"{settings.ADMIN_SERVICE_URL}/audit/logs",
                json={
                    "user_id": user_data["user_id"],
                    "action": "CLEARANCE_CHANGE",
                    "resource_type": "DOCUMENT",
                    "resource_id": doc_id,
                    "changes": {
                        "filename": doc.filename,
                        "old_clearance": old_level,
                        "new_clearance": new_level,
                        "direction": "downgrade" if is_downgrade else "upgrade",
                    },
                    "reason": f"Clearance changed from L{old_level} to L{new_level} by admin {user_data['user_id']}",
                },
                headers={"Authorization": f"Bearer {settings.INTERNAL_SERVICE_TOKEN}"},
                timeout=5,
            )
        except Exception as e:
            logger.warning(f"Failed to create audit log: {e}")

        direction = "Downgraded" if is_downgrade else "Upgraded"
        logger.info(f"✓ {direction} document {doc.filename} from L{old_level} to L{new_level}")

        return {
            "success": True,
            "message": f"Document clearance updated from L{old_level} to L{new_level}",
            "old_level": old_level,
            "new_level": new_level,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update clearance for document {doc_id}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update document clearance",
        )


async def _process_document_async(doc_id: str, file_path: str, db: Session, settings):
    """Process document in background without blocking the event loop"""
    from app.database import SessionLocal

    task_db = SessionLocal()
    try:
        # Phase 1: Extract text (CPU-bound I/O) — offload to thread
        doc = task_db.query(Document).filter(Document.id == doc_id).first()
        if doc:
            doc.processing_phase = "extracting"
            doc.progress_current = 0
            doc.progress_total = 0
            task_db.commit()

        text_content, metadata = await asyncio.to_thread(
            DocumentProcessor.extract_text, file_path
        )

        # Phase 2: Chunking — offload to thread
        if doc:
            doc.processing_phase = "chunking"
            task_db.commit()

        chunks = await asyncio.to_thread(
            DocumentProcessor.chunk_text,
            text_content,
            settings.CHUNK_SIZE,
            settings.CHUNK_OVERLAP,
        )

        # Get document from DB
        doc = task_db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            logger.error(f"Document {doc_id} not found")
            return

        total = len(chunks)
        doc.progress_total = total
        doc.progress_current = 0
        doc.processing_phase = "embedding"
        task_db.commit()

        # Phase 3: Batch embed, batch DB insert, batch Qdrant upsert
        batch_size = settings.EMBEDDING_BATCH_SIZE
        for batch_start in range(0, total, batch_size):
            batch_end = min(batch_start + batch_size, total)
            batch_texts = chunks[batch_start:batch_end]

            # Batch embedding — single model.encode() call for the whole batch
            embeddings = await asyncio.to_thread(
                embedding_service.embed_batch, batch_texts
            )

            # Build metadata + DB chunks + Qdrant points for this batch
            db_chunks = []
            qdrant_chunks = []
            for i, (chunk_text_val, embedding) in enumerate(zip(batch_texts, embeddings)):
                chunk_idx = batch_start + i
                chunk_metadata = DocumentProcessor.create_chunk_metadata(
                    chunk_text_val, chunk_idx, doc_id, doc.filename, doc.clearance_level
                )

                db_chunks.append(DocumentChunk(
                    id=chunk_metadata["chunk_id"],
                    document_id=doc_id,
                    content=chunk_text_val,
                    chunk_index=chunk_idx,
                    embedding=embedding,
                    embedding_model=settings.EMBEDDING_MODEL,
                    char_count=chunk_metadata["char_count"],
                    token_count=chunk_metadata["token_count"],
                ))

                qdrant_chunks.append({
                    "chunk_id": chunk_metadata["chunk_id"],
                    "embedding": embedding,
                    "metadata": chunk_metadata,
                })

            # Batch DB insert
            task_db.add_all(db_chunks)

            # Batch Qdrant upsert — single HTTP call for the whole batch
            await asyncio.to_thread(vector_search.index_chunks, qdrant_chunks)

            # Update progress
            doc.progress_current = batch_end
            task_db.commit()

            logger.debug(
                f"  Indexed chunks {batch_start+1}-{batch_end}/{total}"
            )

        # Mark complete
        doc.status = "completed"
        doc.processing_phase = None
        doc.progress_current = total
        task_db.commit()

        logger.info(f"✓ Document processed: {doc.filename} ({total} chunks)")

    except Exception as e:
        logger.error(f"Failed to process document {doc_id}: {e}")
        doc = task_db.query(Document).filter(Document.id == doc_id).first()
        if doc:
            doc.status = "failed"
            doc.error_message = str(e)
            doc.processing_phase = None
            task_db.commit()
    finally:
        task_db.close()
        if os.path.exists(file_path):
            os.remove(file_path)

"""Document management endpoints"""

import asyncio
import logging
import os
import shutil
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import Document, DocumentChunk
from app.schemas import DocumentResponse, DocumentUploadRequest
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
            created_at=doc.created_at,
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get document: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to retrieve document"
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


async def _process_document_async(doc_id: str, file_path: str, db: Session, settings):
    """Process document in background"""
    try:
        # Extract text
        text_content, metadata = DocumentProcessor.extract_text(file_path)

        # Create chunks
        chunks = DocumentProcessor.chunk_text(text_content)

        # Get document from DB
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            logger.error(f"Document {doc_id} not found")
            return

        # Create embeddings and index chunks
        for chunk_idx, chunk_text in enumerate(chunks):
            # Create embedding
            embedding = embedding_service.embed(chunk_text)

            # Create chunk metadata
            chunk_metadata = DocumentProcessor.create_chunk_metadata(
                chunk_text, chunk_idx, doc_id, doc.filename, doc.clearance_level
            )

            # Store in database
            db_chunk = DocumentChunk(
                id=chunk_metadata["chunk_id"],
                document_id=doc_id,
                content=chunk_text,
                chunk_index=chunk_idx,
                embedding=embedding,
                embedding_model=settings.EMBEDDING_MODEL,
                char_count=chunk_metadata["char_count"],
                token_count=chunk_metadata["token_count"],
            )
            db.add(db_chunk)

            # Index in vector store
            vector_search.index_chunk(
                chunk_id=chunk_metadata["chunk_id"], embedding=embedding, metadata=chunk_metadata
            )

        db.commit()

        # Update document status
        doc.status = "completed"
        db.commit()

        logger.info(f"✓ Document processed: {doc.filename} ({len(chunks)} chunks)")

    except Exception as e:
        logger.error(f"Failed to process document {doc_id}: {e}")
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if doc:
            doc.status = "failed"
            doc.error_message = str(e)
            db.commit()
    finally:
        # Cleanup
        if os.path.exists(file_path):
            os.remove(file_path)

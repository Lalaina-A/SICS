"""Document processing utilities"""

import logging
import os
import re
from typing import List, Optional, Tuple
from pathlib import Path
import uuid
from docling.document_converter import DocumentConverter

logger = logging.getLogger(__name__)


class DocumentProcessor:
    """Service for processing documents with Docling"""

    SUPPORTED_FORMATS = {
        "pdf": "application/pdf",
        "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "txt": "text/plain",
        "html": "text/html",
    }

    @staticmethod
    def get_supported_extensions() -> List[str]:
        """Get supported file extensions"""
        return list(DocumentProcessor.SUPPORTED_FORMATS.keys())

    @staticmethod
    def is_supported_format(filename: str) -> bool:
        """Check if file format is supported"""
        ext = filename.split(".")[-1].lower()
        return ext in DocumentProcessor.SUPPORTED_FORMATS

    @staticmethod
    def extract_text(file_path: str) -> Tuple[str, List[dict]]:
        """Extract text and metadata from document"""
        try:
            converter = DocumentConverter()
            result = converter.convert(file_path)

            document = getattr(result, "document", None) or getattr(result, "legacy_document", None)
            if document is None:
                raise RuntimeError("Docling did not return a document object")

            # Extract text and maintain structure
            text_content = document.export_to_markdown()

            # Extract metadata
            metadata = {
                "title": getattr(document, "title", None),
                "author": getattr(document, "author", None),
                "creation_date": str(getattr(document, "creation_date", None)),
                "page_count": len(getattr(result, "pages", []) or getattr(document, "pages", []) or [1]),
            }

            logger.info(f"✓ Extracted text from {file_path}")
            return text_content, [metadata]

        except Exception as e:
            logger.error(f"Failed to extract text from {file_path}: {e}")
            raise

    @staticmethod
    def chunk_text(
        text: str,
        chunk_size: int = 1024,
        overlap: int = 128
    ) -> List[str]:
        """Split text into overlapping chunks, respecting section boundaries.

        Strategy:
        1. Detect section breaks (markdown headings, ASCII separators, blank-line blocks)
        2. Split large sections further if they exceed chunk_size
        3. Fall back to character-based splitting for oversized sections
        """
        try:
            # Patterns that indicate section boundaries
            section_break = re.compile(
                r'\n'                            # newline before...
                r'(?='
                r'(?:#{1,6}\s)'                  # markdown heading: # Heading
                r'|(?:(?:---+|===+|\*\*\*+|\[!\])\s*\n)'  # ASCII separator: ---, ===, ***, [!]
                r'|(?:[A-Z][A-ZÉÈÊËÀÂÎÔÛÇ\s]{2,}\s*\n)'  # ALL-CAPS line (likely a title)
                r')',
                re.MULTILINE
            )

            # Split text into sections at detected boundaries
            raw_sections = section_break.split(text)

            # Filter out empty/whitespace-only sections
            sections = [s.strip() for s in raw_sections if s.strip()]

            if not sections:
                # Fallback: the whole text as one section
                sections = [text.strip()]

            # Now split sections that are too large into sub-chunks
            chunks = []
            for section in sections:
                if len(section) <= chunk_size:
                    chunks.append(section)
                else:
                    # Section too large — split by paragraphs first, then by characters
                    paragraphs = re.split(r'\n{2,}', section)
                    current = ""
                    for para in paragraphs:
                        if len(current) + len(para) + 2 <= chunk_size:
                            current = (current + "\n\n" + para).strip() if current else para
                        else:
                            if current:
                                chunks.append(current)
                            # If a single paragraph exceeds chunk_size, do character split
                            if len(para) > chunk_size:
                                start = 0
                                while start < len(para):
                                    end = start + chunk_size
                                    chunk = para[start:end]
                                    chunks.append(chunk.strip())
                                    start = end - overlap
                            else:
                                current = para
                    if current:
                        chunks.append(current)

            logger.info(f"✓ Created {len(chunks)} chunks from text")
            return chunks

        except Exception as e:
            logger.error(f"Failed to chunk text: {e}")
            raise

    @staticmethod
    def create_chunk_metadata(
        chunk_text: str,
        chunk_index: int,
        document_id: str,
        filename: str,
        clearance_level: int
    ) -> dict:
        """Create metadata for a text chunk"""
        return {
            "chunk_id": str(uuid.uuid4()),
            "document_id": document_id,
            "filename": filename,
            "chunk_index": chunk_index,
            "clearance_level": clearance_level,
            "content": chunk_text,
            "char_count": len(chunk_text),
            "token_count": len(chunk_text.split()),
        }

    @staticmethod
    def validate_file(file_path: str, max_size_mb: int = 100) -> Tuple[bool, str]:
        """Validate file before processing"""
        try:
            # Check file exists
            if not os.path.exists(file_path):
                return False, "File does not exist"

            # Check file extension
            if not DocumentProcessor.is_supported_format(file_path):
                return False, f"Unsupported file format. Supported: {', '.join(DocumentProcessor.get_supported_extensions())}"

            # Check file size
            file_size_mb = os.path.getsize(file_path) / (1024 * 1024)
            if file_size_mb > max_size_mb:
                return False, f"File size exceeds {max_size_mb}MB limit"

            return True, "File is valid"

        except Exception as e:
            return False, f"File validation error: {str(e)}"

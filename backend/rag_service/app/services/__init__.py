"""Embedding and vector search service"""

import logging
import uuid
from typing import List, Optional

import numpy as np
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, PointStruct, VectorParams
from sentence_transformers import SentenceTransformer

logger = logging.getLogger(__name__)


class EmbeddingService:
    """Service for generating text embeddings"""

    def __init__(self, model_name: str = "sentence-transformers/all-MiniLM-L6-v2"):
        """Initialize embedding model lazily"""
        self.model_name = model_name
        self._model = None

    @property
    def model(self):
        if self._model is None:
            try:
                from sentence_transformers import SentenceTransformer

                self._model = SentenceTransformer(self.model_name)
                logger.info(f"✅ Embedding model loaded: {self.model_name}")
            except Exception as e:
                logger.error(f"Failed to load embedding model: {e}")
                raise
        return self._model

    @property
    def embedding_dim(self) -> int:
        return self.model.get_sentence_embedding_dimension()

    def embed(self, text: str) -> List[float]:
        """Generate embedding for text"""
        try:
            embedding = self.model.encode(text, convert_to_tensor=False)
            return embedding.tolist()
        except Exception as e:
            logger.error(f"Failed to generate embedding: {e}")
            raise

    def embed_batch(self, texts: List[str]) -> List[List[float]]:
        """Generate embeddings for multiple texts"""
        try:
            embeddings = self.model.encode(texts, convert_to_tensor=False)
            return embeddings.tolist()
        except Exception as e:
            logger.error(f"Failed to generate batch embeddings: {e}")
            raise


class VectorSearchService:
    """Service for vector search using Qdrant"""

    def __init__(self, qdrant_url: str, api_key: str, embedding_dim: int = 384):
        """Initialize Qdrant client lazily"""
        self.qdrant_url = qdrant_url
        self.api_key = api_key
        self.embedding_dim = embedding_dim
        self._client = None

    @property
    def client(self):
        if self._client is None:
            try:
                from qdrant_client import QdrantClient

                self._client = QdrantClient(url=self.qdrant_url, api_key=self.api_key)
                logger.info(f"✅ Connected to Qdrant at {self.qdrant_url}")
            except Exception as e:
                logger.error(f"Failed to connect to Qdrant: {e}")
                raise
        return self._client

    def ensure_collection(self, collection_name: str = "documents"):
        """Ensure collection exists, create if not"""
        try:
            collections = self.client.get_collections()
            if collection_name in [c.name for c in collections.collections]:
                logger.info(f"✓ Collection '{collection_name}' exists")
                return

            self.client.create_collection(
                collection_name=collection_name,
                vectors_config=VectorParams(size=self.embedding_dim, distance=Distance.COSINE),
            )
            logger.info(f"✅ Created collection '{collection_name}'")
        except Exception as e:
            logger.error(f"Failed to create collection: {e}")
            raise

    def index_chunk(
        self,
        chunk_id: str,
        embedding: List[float],
        metadata: dict,
        collection_name: str = "documents",
    ):
        """Index a single chunk"""
        try:
            point = PointStruct(
                id=int(uuid.uuid4().int % (2**63)),  # Convert to int
                vector=embedding,
                payload=metadata,
            )
            self.client.upsert(collection_name=collection_name, points=[point])
            logger.debug(f"✓ Indexed chunk: {chunk_id}")
        except Exception as e:
            logger.error(f"Failed to index chunk {chunk_id}: {e}")
            raise

    def search(
        self,
        query_embedding: List[float],
        limit: int = 10,
        collection_name: str = "documents",
        min_score: float = 0.0,
    ) -> List[dict]:
        """Search for similar vectors"""
        try:
            # qdrant-client has had several API name changes across versions
            # Try the common methods in order and normalize the returned items
            if hasattr(self.client, "search"):
                raw = self.client.search(
                    collection_name=collection_name,
                    query_vector=query_embedding,
                    limit=limit,
                    score_threshold=min_score,
                )
            elif hasattr(self.client, "query"):
                # newer/alternative API
                raw = self.client.query(
                    collection_name=collection_name,
                    query_vector=query_embedding,
                    top=limit,
                )
            elif hasattr(self.client, "query_points"):
                raw = self.client.query_points(
                    collection_name=collection_name,
                    query_vector=query_embedding,
                    top=limit,
                )
            else:
                raise RuntimeError("Unsupported qdrant-client API: missing search/query method")

            raw_points = getattr(raw, "points", None) or getattr(raw, "result", None) or raw
            normalized = []
            for r in raw_points:
                # r may be a dataclass-like object or a dict
                payload = getattr(r, "payload", None) or (r.get("payload") if isinstance(r, dict) else None) or {}
                score = getattr(r, "score", None) if not isinstance(r, dict) else r.get("score")

                normalized.append(
                    {
                        "chunk_id": payload.get("chunk_id"),
                        "document_id": payload.get("document_id"),
                        "filename": payload.get("filename", "Unknown"),
                        "content": payload.get("content", ""),
                        "clearance_level": payload.get("clearance_level", 1),
                        "chunk_index": payload.get("chunk_index", 0),
                        "score": score,
                    }
                )

            return normalized
        except Exception as e:
            logger.warning(f"Search failed, returning no matches: {e}")
            return []

    def delete_by_document(self, document_id: str, collection_name: str = "documents") -> int:
        """Delete all Qdrant points for a given document_id. Returns count deleted."""
        from qdrant_client.models import FieldCondition, Filter, MatchValue

        try:
            self.client.delete(
                collection_name=collection_name,
                points_selector=Filter(
                    must=[FieldCondition(key="document_id", match=MatchValue(value=document_id))]
                ),
            )
            logger.info(f"✓ Deleted Qdrant vectors for document {document_id}")
            return 1
        except Exception as e:
            logger.error(f"Failed to delete vectors for document {document_id}: {e}")
            return 0

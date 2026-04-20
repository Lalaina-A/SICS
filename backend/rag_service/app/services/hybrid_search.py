"""BM25 and hybrid search service"""

import logging
from typing import List, Optional
from rank_bm25 import BM25Okapi
import numpy as np

logger = logging.getLogger(__name__)


class HybridSearchService:
    """Service for hybrid search combining BM25 and dense retrieval"""

    def __init__(self, bm25_weight: float = 0.3, dense_weight: float = 0.7):
        """Initialize hybrid search service"""
        self.bm25_weight = bm25_weight
        self.dense_weight = dense_weight
        self.bm25_index = None
        self.documents = []

        if abs(self.bm25_weight + self.dense_weight - 1.0) > 0.01:
            logger.warning("BM25 and dense weights don't sum to 1.0, normalizing")
            total = self.bm25_weight + self.dense_weight
            self.bm25_weight /= total
            self.dense_weight /= total

    def build_bm25_index(self, documents: List[dict]):
        """Build BM25 index from documents"""
        try:
            self.documents = documents
            tokenized_docs = [
                doc.get("content", "").lower().split()
                for doc in documents
            ]
            self.bm25_index = BM25Okapi(tokenized_docs)
            logger.info(f"✅ Built BM25 index with {len(documents)} documents")
        except Exception as e:
            logger.error(f"Failed to build BM25 index: {e}")
            raise

    def _normalize_scores(self, scores: np.ndarray) -> np.ndarray:
        """Normalize scores to [0, 1] range"""
        min_score = np.min(scores)
        max_score = np.max(scores)
        
        if max_score == min_score:
            return np.ones_like(scores)
        
        return (scores - min_score) / (max_score - min_score)

    def hybrid_search(
        self,
        query: str,
        dense_results: List[dict],
        limit: int = 10
    ) -> List[dict]:
        """Combine BM25 and dense search results"""
        try:
            if not self.bm25_index:
                logger.warning("BM25 index not built, returning dense results only")
                return dense_results[:limit]

            # BM25 search
            tokenized_query = query.lower().split()
            bm25_scores = self.bm25_index.get_scores(tokenized_query)

            # Create BM25 results with scores
            bm25_results = []
            for doc_id, score in enumerate(bm25_scores):
                if score > 0:  # Only include documents with non-zero scores
                    bm25_results.append({
                        "doc_id": doc_id,
                        "chunk_id": self.documents[doc_id].get("chunk_id"),
                        "score": score,
                        "source": "bm25"
                    })

            # Normalize scores
            bm25_scores_arr = np.array([r["score"] for r in bm25_results])
            if len(bm25_scores_arr) > 0:
                normalized_bm25 = self._normalize_scores(bm25_scores_arr)
                for i, result in enumerate(bm25_results):
                    result["normalized_score"] = float(normalized_bm25[i])

            dense_scores_arr = np.array([r.get("score", 0) for r in dense_results])
            if len(dense_scores_arr) > 0:
                normalized_dense = self._normalize_scores(dense_scores_arr)
                for i, result in enumerate(dense_results):
                    result["normalized_score"] = float(normalized_dense[i])

            # Combine results using Reciprocal Rank Fusion (RRF)
            combined_scores = {}

            for rank, result in enumerate(bm25_results[:limit], 1):
                chunk_id = result.get("chunk_id")
                rrf_score = 1.0 / (60 + rank)  # Standard RRF formula with k=60
                combined_scores[chunk_id] = combined_scores.get(chunk_id, 0) + (
                    self.bm25_weight * rrf_score
                )

            for rank, result in enumerate(dense_results[:limit], 1):
                chunk_id = result.get("chunk_id")
                rrf_score = 1.0 / (60 + rank)  # Standard RRF formula with k=60
                combined_scores[chunk_id] = combined_scores.get(chunk_id, 0) + (
                    self.dense_weight * result.get("normalized_score", 0) * rrf_score
                )

            # Create final results sorted by combined score
            final_results = []
            for chunk_id, score in sorted(
                combined_scores.items(), key=lambda x: x[1], reverse=True
            )[:limit]:
                # Find the result details
                result_detail = next(
                    (r for r in dense_results if r.get("chunk_id") == chunk_id),
                    None
                )
                if result_detail:
                    result_detail["combined_score"] = score
                    final_results.append(result_detail)

            logger.info(f"✓ Hybrid search returned {len(final_results)} results")
            return final_results

        except Exception as e:
            logger.error(f"Hybrid search failed: {e}")
            raise

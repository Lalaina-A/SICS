"""RAG (Retrieval-Augmented Generation) service"""

import logging
from typing import List, Optional, Tuple
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class RAGService:
    """Service for Retrieval-Augmented Generation"""

    def __init__(self):
        """Initialize RAG service with Gemini API"""
        self._model = None
        self._genai = None
        self._initialized = False

    @property
    def model(self):
        if not self._initialized:
            import google.generativeai as genai
            self._genai = genai
            if settings.GOOGLE_API_KEY:
                genai.configure(api_key=settings.GOOGLE_API_KEY)
                self._model = genai.GenerativeModel("gemini-2.5-flash")
                logger.info("✅ RAG Service initialized with Gemini 2.5 Flash")
            else:
                logger.warning("⚠️ GOOGLE_API_KEY not configured, LLM generation disabled")
            self._initialized = True
        return self._model

    def generate_with_context(
        self,
        query: str,
        context_chunks: List[dict],
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None
    ) -> Tuple[str, float]:
        """Generate answer using context chunks"""
        try:
            if not self.model:
                return self._generate_without_llm(query, context_chunks)

            # Build context string
            context_text = self._build_context(context_chunks)

            # Build prompt
            prompt = self._build_rag_prompt(query, context_text)

            # Generate response
            response = self.model.generate_content(
                prompt,
                generation_config=self._genai.types.GenerationConfig(
                    temperature=temperature or settings.GENERATION_TEMPERATURE,
                    max_output_tokens=max_tokens or settings.GENERATION_MAX_TOKENS,
                )
            )

            answer = response.text
            confidence = self._calculate_confidence(context_chunks)

            logger.info(f"✓ Generated answer for query: {query[:50]}...")
            return answer, confidence

        except Exception as e:
            logger.warning(f"LLM generation failed, falling back to context summary: {e}")
            return self._generate_without_llm(query, context_chunks)

    def _build_context(self, chunks: List[dict]) -> str:
        """Build context string from chunks"""
        context_parts = []
        for i, chunk in enumerate(chunks, 1):
            context_parts.append(
                f"[Source {i}: {chunk.get('filename', 'Unknown')}]\n"
                f"{chunk.get('content', '')}\n"
            )
        return "\n".join(context_parts)

    def _build_rag_prompt(self, query: str, context: str) -> str:
        """Build RAG prompt for LLM"""
        return f"""You are a helpful assistant. Answer the following question using ONLY the provided context.
If the context doesn't contain enough information to answer the question, say so clearly.
Provide accurate, concise answers based on the source material.

CONTEXT:
{context}

QUESTION:
{query}

ANSWER:
"""

    def _calculate_confidence(self, chunks: List[dict]) -> float:
        """Calculate confidence score based on context quality"""
        if not chunks:
            return 0.0

        # Average similarity score of chunks
        scores = [chunk.get("score", 0) for chunk in chunks]
        avg_score = sum(scores) / len(scores) if scores else 0.0

        # Adjust confidence based on number of relevant chunks
        chunk_factor = min(1.0, len(chunks) / settings.MAX_CONTEXT_CHUNKS)

        confidence = (avg_score + chunk_factor) / 2
        return min(1.0, max(0.0, confidence))

    def _generate_without_llm(
        self,
        query: str,
        context_chunks: List[dict]
    ) -> Tuple[str, float]:
        """Generate answer without LLM (just return context summary)"""
        logger.warning("Generating answer without LLM - returning context summary")
        
        if not context_chunks:
            return "No relevant documents found.", 0.0

        # Return first chunk as answer
        answer = context_chunks[0].get("content", "")
        confidence = context_chunks[0].get("score", 0.5)
        
        return answer, float(confidence)

    def detect_gap(
        self,
        query: str,
        confidence: float,
        found_documents: bool
    ) -> Tuple[bool, Optional[str]]:
        """Detect if query represents a knowledge gap"""
        try:
            # Gap detection logic
            is_gap = (
                not found_documents or
                confidence < settings.MIN_CONTEXT_SIMILARITY
            )

            gap_reason = None
            if is_gap:
                if not found_documents:
                    gap_reason = "No relevant documents found"
                else:
                    gap_reason = f"Low confidence ({confidence:.2%})"

            return is_gap, gap_reason

        except Exception as e:
            logger.error(f"Gap detection failed: {e}")
            return False, None

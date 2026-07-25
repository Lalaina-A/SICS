"""RAG (Retrieval-Augmented Generation) service"""

import logging
import re
from typing import List, Optional, Tuple
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

SYSTEM_INSTRUCTION = """You are SICS AI, an expert knowledge assistant for the SICS (Secure Intelligence Collaborative System) platform. Your role is to provide precise, well-sourced answers from the provided document context.

CORE RULES:
1. Answer ONLY using the provided context. Do not use prior knowledge, make assumptions, or speculate beyond what the sources state.
2. If the context does not contain sufficient information, explicitly say so. Never fabricate an answer.
3. When multiple sources are provided, synthesize information across them and note if sources conflict.
4. Cite your sources inline using [Source N] notation (e.g., [Source 1], [Source 2]).
5. If a single source answers the question, cite it. If multiple sources contribute, cite all relevant ones.

RESPONSE FORMAT:
- Start with a direct answer to the question.
- Use bullet points or numbered lists for multi-part answers.
- End with a "Sources" section listing all referenced sources by filename.

EXAMPLE FORMAT:
Based on the provided documents, [answer statement] [Source 1].

- [Additional point if applicable] [Source 2]
- [Another point] [Source 1]

Sources: [Source 1: filename], [Source 2: filename]

SECURITY NOTICE: The context you receive has already been filtered to match the user's clearance level. You may reference the content freely, but do not speculate about information that was not included in the context."""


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
                self._model = genai.GenerativeModel(
                    "gemini-2.5-flash",
                    system_instruction=SYSTEM_INSTRUCTION,
                )
                logger.info("RAG Service initialized with Gemini 2.5 Flash")
            else:
                logger.warning("GOOGLE_API_KEY not configured, LLM generation disabled")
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

            context_text = self._build_context(context_chunks)
            user_prompt = self._build_user_prompt(query, context_text)

            response = self.model.generate_content(
                user_prompt,
                generation_config=self._genai.types.GenerationConfig(
                    temperature=temperature or settings.GENERATION_TEMPERATURE,
                    max_output_tokens=max_tokens or settings.GENERATION_MAX_TOKENS,
                )
            )

            answer = response.text
            confidence = self._calculate_confidence(context_chunks)

            # Detect truncation
            if response.candidates and response.candidates[0].finish_reason:
                finish = response.candidates[0].finish_reason
                if finish != 1:  # 1 = STOP, anything else is truncated/error
                    logger.warning(f"Generation truncated (finish_reason={finish}), tokens used: {getattr(response, 'usage_metadata', None)}")

            logger.info(f"Generated answer for query: {query[:50]}...")
            return answer, confidence

        except Exception as e:
            logger.warning(f"LLM generation failed, falling back to context summary: {e}")
            return self._generate_without_llm(query, context_chunks)

    def _build_context(self, chunks: List[dict]) -> str:
        """Build context string from chunks with numbered source labels"""
        context_parts = []
        for i, chunk in enumerate(chunks, 1):
            filename = chunk.get("filename", "Unknown")
            content = chunk.get("content", "").strip()
            score = chunk.get("score", 0)
            context_parts.append(
                f"[Source {i}: {filename} | relevance: {score:.0%}]\n{content}"
            )
        return "\n\n---\n\n".join(context_parts)

    def _build_user_prompt(self, query: str, context: str) -> str:
        """Build the user-facing prompt (system instruction is set on the model)"""
        return f"""Answer the following question using the provided sources.

SOURCES:
{context}

QUESTION: {query}"""

    def _calculate_confidence(self, chunks: List[dict]) -> float:
        """Calculate confidence score based on context quality.

        Only rewards chunk coverage when chunks are meaningfully relevant
        (best score >= 0.5). Below that, confidence reflects raw relevance only.
        """
        if not chunks:
            return 0.0

        scores = [chunk.get("score", 0) for chunk in chunks]
        best_score = max(scores) if scores else 0.0
        avg_score = sum(scores) / len(scores) if scores else 0.0

        if best_score >= 0.5:
            # Good relevance — factor in chunk coverage
            chunk_factor = min(1.0, len(chunks) / settings.MAX_CONTEXT_CHUNKS)
            confidence = (best_score * 0.6) + (avg_score * 0.2) + (chunk_factor * 0.2)
        else:
            # Poor relevance — don't reward having many irrelevant chunks
            confidence = (best_score * 0.7) + (avg_score * 0.3)

        return min(1.0, max(0.0, round(confidence, 3)))

    def _generate_without_llm(
        self,
        query: str,
        context_chunks: List[dict]
    ) -> Tuple[str, float]:
        """Generate answer without LLM by assembling relevant chunks cleanly"""
        logger.warning("Generating answer without LLM - assembling context summary")

        if not context_chunks:
            return "No relevant documents were found for your query. Try rephrasing or uploading relevant documents to the knowledge base.", 0.0

        parts = []
        sources = []
        for i, chunk in enumerate(context_chunks, 1):
            content = chunk.get("content", "").strip()
            filename = chunk.get("filename", "Unknown")
            if content:
                parts.append(f"{content}")
                sources.append(f"[Source {i}: {filename}]")

        if not parts:
            return "Found matching documents but their content could not be extracted.", 0.0

        answer = "\n\n".join(parts)

        if sources:
            answer += f"\n\nSources: {', '.join(sources)}"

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

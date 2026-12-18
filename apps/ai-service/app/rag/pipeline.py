"""Retrieval-augmented answer pipeline."""

import asyncio
from dataclasses import dataclass
import json
import logging
import time

from ..config import Settings
from ..openrouter import OpenRouterClient
from ..structured_logging import log_event
from .embeddings import embed
from .prompts import build_messages
from .retriever import (
    RetrievalConfigurationError,
    RetrievalResponseError,
    RetrievedChunk,
    retrieve,
)


@dataclass(frozen=True)
class RagAnswer:
    answer: str | None
    chunks: list[RetrievedChunk]


def serialize_context(chunks: list[RetrievedChunk]) -> str:
    return json.dumps(
        [
            {
                "title": chunk.title,
                "section": chunk.section,
                "content": chunk.content,
            }
            for chunk in chunks
        ],
        ensure_ascii=False,
    )


async def answer_question(
    role: str,
    topic: str,
    question: str,
    settings: Settings,
    openrouter: OpenRouterClient,
) -> RagAnswer:
    embedding = await embed(question, settings)
    retrieval_started_at = time.perf_counter()
    try:
        chunks = await asyncio.to_thread(retrieve, embedding, topic, settings)
    except (RetrievalConfigurationError, RetrievalResponseError) as error:
        log_event(
            logging.ERROR,
            "RAG retrieval failed",
            provider="postgresql",
            retrieval_ms=round(
                (time.perf_counter() - retrieval_started_at) * 1000, 3
            ),
            error_type=type(error.__cause__ or error).__name__,
        )
        raise
    retrieval_ms = round((time.perf_counter() - retrieval_started_at) * 1000, 3)
    log_event(
        logging.INFO,
        "RAG retrieval completed",
        provider="postgresql",
        retrieval_ms=retrieval_ms,
        retrieved_chunks=len(chunks),
    )
    if not chunks:
        return RagAnswer(answer=None, chunks=[])

    messages = build_messages(
        role=role,
        topic=topic,
        question=question,
        context=serialize_context(chunks),
    )
    answer = await openrouter.ask_messages(messages)
    return RagAnswer(answer=answer, chunks=chunks)

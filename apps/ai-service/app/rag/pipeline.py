"""Retrieval-augmented answer pipeline."""

import asyncio
from dataclasses import dataclass
import json

from ..config import Settings
from ..openrouter import OpenRouterClient
from .embeddings import embed
from .prompts import build_messages
from .retriever import RetrievedChunk, retrieve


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
                "source_url": chunk.source_url,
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
    chunks = await asyncio.to_thread(retrieve, embedding, topic, settings)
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

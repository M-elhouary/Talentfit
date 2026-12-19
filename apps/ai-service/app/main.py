"""FastAPI entry point for the AI/RAG service."""

import logging

from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, Field

from .config import load_settings
from .openrouter import (
    OpenRouterClient,
    OpenRouterConfigurationError,
    OpenRouterResponseError,
)
from .request_logging import RequestLoggingMiddleware
from .rag.embeddings import EmbeddingConfigurationError, EmbeddingResponseError
from .rag.pipeline import RagAnswer, answer_question
from .rag.retriever import RetrievalConfigurationError, RetrievalResponseError
from .structured_logging import log_event

settings = load_settings()
openrouter = OpenRouterClient(settings)
app = FastAPI(title="ft-transcendence AI service")
app.add_middleware(RequestLoggingMiddleware)


class AskRequest(BaseModel):
    role: str = Field(min_length=1, max_length=100)
    topic: str = Field(min_length=1, max_length=100)
    question: str = Field(min_length=1, max_length=4_000)


class AskSource(BaseModel):
    title: str
    section: str | None


class AskResponse(BaseModel):
    answer: str
    sources: list[AskSource]
    grounded: bool


@app.get("/health")
async def health() -> dict[str, bool | str]:
    return {
        "status": "ok",
        "service": "ai-service",
        "openrouter_configured": bool(settings.openrouter_api_key),
        "embedding_configured": bool(
            settings.ollama_base_url and settings.ollama_embedding_model
        ),
        "database_configured": bool(settings.database_url),
    }


@app.post("/v1/ask", response_model=AskResponse)
async def ask(request: AskRequest) -> AskResponse:
    role = request.role.strip()
    topic = request.topic.strip()
    question = request.question.strip()
    if not role or not topic or not question:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Role, topic, and question must not be blank",
        )

    try:
        result: RagAnswer = await answer_question(
            role,
            topic,
            question,
            settings,
            openrouter,
        )
    except OpenRouterConfigurationError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(error),
        ) from error
    except OpenRouterResponseError as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(error),
        ) from error
    except EmbeddingConfigurationError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(error),
        ) from error
    except EmbeddingResponseError as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(error),
        ) from error
    except RetrievalConfigurationError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(error),
        ) from error
    except RetrievalResponseError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(error),
        ) from error

    if result.answer is None:
        log_event(logging.INFO, "RAG answer has no supporting context", grounded=False)
        return AskResponse(
            answer="I could not find supporting material for that question.",
            sources=[],
            grounded=False,
        )

    sources: list[AskSource] = []
    seen_sources: set[tuple[str, str | None]] = set()
    for chunk in result.chunks:
        source = (chunk.title, chunk.section)
        if source not in seen_sources:
            seen_sources.add(source)
            sources.append(
                AskSource(
                    title=chunk.title,
                    section=chunk.section,
                )
            )

    log_event(logging.INFO, "RAG answer prepared", grounded=True)
    return AskResponse(
        answer=result.answer,
        sources=sources,
        grounded=True,
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.port)

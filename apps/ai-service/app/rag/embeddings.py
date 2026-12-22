"""Local Ollama embeddings shared by document ingestion and question retrieval."""

import logging
import math
import time
from typing import Any, Literal

import httpx

from ..config import Settings
from ..structured_logging import log_event

EMBEDDING_DIMENSIONS = 768


class EmbeddingConfigurationError(RuntimeError):
    """Raised when local embeddings are not configured."""


class EmbeddingResponseError(RuntimeError):
    """Raised when Ollama returns an invalid or unsuccessful response."""


async def embed(
    text: str,
    settings: Settings,
    task_type: Literal["RETRIEVAL_QUERY", "RETRIEVAL_DOCUMENT"] = "RETRIEVAL_QUERY",
    http_client: httpx.AsyncClient | None = None,
) -> list[float]:
    if not settings.ollama_base_url or not settings.ollama_base_url.strip():
        log_event(
            logging.ERROR,
            "Embedding provider is not configured",
            provider="ollama",
            model=settings.ollama_embedding_model,
            error_type="EmbeddingConfigurationError",
        )
        raise EmbeddingConfigurationError("OLLAMA_BASE_URL is not configured")
    if not settings.ollama_embedding_model.strip():
        log_event(
            logging.ERROR,
            "Embedding provider is not configured",
            provider="ollama",
            model=settings.ollama_embedding_model,
            error_type="EmbeddingConfigurationError",
        )
        raise EmbeddingConfigurationError("OLLAMA_EMBEDDING_MODEL is not configured")

    if task_type == "RETRIEVAL_QUERY":
        prefixed_text = f"search_query: {text}"
    elif task_type == "RETRIEVAL_DOCUMENT":
        prefixed_text = f"search_document: {text}"
    else:
        raise EmbeddingConfigurationError("Unsupported embedding task type")

    payload = {"model": settings.ollama_embedding_model, "input": prefixed_text}
    owns_client = http_client is None
    client = http_client or httpx.AsyncClient(timeout=httpx.Timeout(60.0))
    started_at = time.perf_counter()
    try:
        response = await client.post(
            f"{settings.ollama_base_url.rstrip('/')}/api/embed",
            json=payload,
        )
        response.raise_for_status()
        data: Any = response.json()
    except httpx.TimeoutException as error:
        log_event(
            logging.ERROR,
            "Embedding provider request timed out",
            provider="ollama",
            model=settings.ollama_embedding_model,
            embedding_ms=round((time.perf_counter() - started_at) * 1000, 3),
            error_type=type(error).__name__,
        )
        raise EmbeddingResponseError("Ollama embedding request timed out") from error
    except httpx.HTTPStatusError as error:
        log_event(
            logging.ERROR,
            "Embedding provider returned an unsuccessful status",
            provider="ollama",
            model=settings.ollama_embedding_model,
            embedding_ms=round((time.perf_counter() - started_at) * 1000, 3),
            provider_status_code=error.response.status_code,
            error_type=type(error).__name__,
        )
        raise EmbeddingResponseError("Ollama embedding request failed") from error
    except httpx.HTTPError as error:
        log_event(
            logging.ERROR,
            "Embedding provider request failed",
            provider="ollama",
            model=settings.ollama_embedding_model,
            embedding_ms=round((time.perf_counter() - started_at) * 1000, 3),
            error_type=type(error).__name__,
        )
        raise EmbeddingResponseError("Ollama embedding request failed") from error
    except ValueError as error:
        log_event(
            logging.ERROR,
            "Embedding provider returned invalid JSON",
            provider="ollama",
            model=settings.ollama_embedding_model,
            embedding_ms=round((time.perf_counter() - started_at) * 1000, 3),
            error_type=type(error).__name__,
        )
        raise EmbeddingResponseError("Ollama returned invalid JSON") from error
    finally:
        if owns_client:
            await client.aclose()

    embeddings = data.get("embeddings") if isinstance(data, dict) else None
    values = (
        embeddings[0]
        if isinstance(embeddings, list) and len(embeddings) == 1
        else None
    )
    if (
        not isinstance(values, list)
        or len(values) != EMBEDDING_DIMENSIONS
        or any(
            isinstance(value, bool)
            or not isinstance(value, (int, float))
            or not math.isfinite(value)
            for value in values
        )
    ):
        log_event(
            logging.ERROR,
            "Embedding provider returned an invalid vector",
            provider="ollama",
            model=settings.ollama_embedding_model,
            embedding_ms=round((time.perf_counter() - started_at) * 1000, 3),
            error_type="InvalidEmbeddingVector",
        )
        raise EmbeddingResponseError("Ollama returned an invalid embedding vector")
    return [float(value) for value in values]

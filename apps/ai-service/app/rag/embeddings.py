"""Local Ollama embeddings shared by document ingestion and question retrieval."""

import math
from typing import Any, Literal

import httpx

from ..config import Settings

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
        raise EmbeddingConfigurationError("OLLAMA_BASE_URL is not configured")
    if not settings.ollama_embedding_model.strip():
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
    try:
        response = await client.post(
            f"{settings.ollama_base_url.rstrip('/')}/api/embed",
            json=payload,
        )
        response.raise_for_status()
        data: Any = response.json()
    except httpx.HTTPError as error:
        raise EmbeddingResponseError("Ollama embedding request failed") from error
    except ValueError as error:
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
        raise EmbeddingResponseError("Ollama returned an invalid embedding vector")
    return [float(value) for value in values]

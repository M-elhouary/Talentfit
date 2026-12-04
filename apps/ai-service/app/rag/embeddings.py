"""Gemini embeddings shared by document ingestion and question retrieval."""

import math
from typing import Any

import httpx

from ..config import Settings

EMBEDDING_DIMENSIONS = 384
_GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"


class EmbeddingConfigurationError(RuntimeError):
    """Raised when Gemini embeddings are not configured."""


class EmbeddingResponseError(RuntimeError):
    """Raised when Gemini returns an invalid or unsuccessful response."""


async def embed(
    text: str,
    settings: Settings,
    task_type: str = "RETRIEVAL_QUERY",
    http_client: httpx.AsyncClient | None = None,
) -> list[float]:
    if not settings.gemini_api_key:
        raise EmbeddingConfigurationError("GEMINI_API_KEY is not configured")

    payload = {
        "model": f"models/{settings.gemini_embedding_model}",
        "content": {"parts": [{"text": text}]},
        "taskType": task_type,
        "outputDimensionality": EMBEDDING_DIMENSIONS,
    }
    owns_client = http_client is None
    client = http_client or httpx.AsyncClient(timeout=httpx.Timeout(30.0))
    try:
        response = await client.post(
            f"{_GEMINI_API_BASE}/{settings.gemini_embedding_model}:embedContent",
            headers={"x-goog-api-key": settings.gemini_api_key},
            json=payload,
        )
        response.raise_for_status()
        data: Any = response.json()
    except httpx.HTTPError as error:
        raise EmbeddingResponseError("Gemini embedding request failed") from error
    except ValueError as error:
        raise EmbeddingResponseError(
            "Gemini returned an invalid JSON response"
        ) from error
    finally:
        if owns_client:
            await client.aclose()

    embedding_data = data.get("embedding") if isinstance(data, dict) else None
    values = (
        embedding_data.get("values") if isinstance(embedding_data, dict) else None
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
        raise EmbeddingResponseError("Gemini returned an invalid embedding vector")
    return [float(value) for value in values]

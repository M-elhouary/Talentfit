"""Environment configuration for the AI/RAG service."""

from dataclasses import dataclass
import math
import os

@dataclass(frozen=True)
class Settings:
    openrouter_api_key: str | None
    openrouter_model: str
    openrouter_site_url: str | None
    openrouter_app_name: str | None
    port: int
    database_url: str | None = None
    ollama_base_url: str | None = "http://ollama:11434"
    ollama_embedding_model: str = "nomic-embed-text:v1.5"
    rag_top_k: int = 5
    rag_min_similarity: float = 0.25
    rag_chunk_size: int = 1_200
    rag_chunk_overlap: int = 150

    def __post_init__(self) -> None:
        if self.rag_top_k < 1:
            raise ValueError("RAG_TOP_K must be at least 1")
        if not math.isfinite(self.rag_min_similarity) or not (
            0 <= self.rag_min_similarity <= 1
        ):
            raise ValueError("RAG_MIN_SIMILARITY must be between 0 and 1")
        if self.rag_chunk_size < 1:
            raise ValueError("RAG_CHUNK_SIZE must be at least 1")
        if not 0 <= self.rag_chunk_overlap < self.rag_chunk_size:
            raise ValueError(
                "RAG_CHUNK_OVERLAP must be non-negative and smaller than "
                "RAG_CHUNK_SIZE"
            )


def load_settings() -> Settings:
    """Read configuration without exposing secrets in logs or responses."""
    return Settings(
        database_url=os.getenv("DATABASE_URL"),
        openrouter_api_key=os.getenv("OPENROUTER_API_KEY"),
        openrouter_model=os.getenv("OPENROUTER_MODEL", "openai/gpt-4o-mini"),
        openrouter_site_url=os.getenv("OPENROUTER_SITE_URL"),
        openrouter_app_name=os.getenv("OPENROUTER_APP_NAME"),
        ollama_base_url=os.getenv(
            "OLLAMA_BASE_URL", "http://ollama:11434"
        ).rstrip("/"),
        ollama_embedding_model=os.getenv(
            "OLLAMA_EMBEDDING_MODEL", "nomic-embed-text:v1.5"
        ),
        rag_top_k=int(os.getenv("RAG_TOP_K", "5")),
        rag_min_similarity=float(os.getenv("RAG_MIN_SIMILARITY", "0.25")),
        rag_chunk_size=int(os.getenv("RAG_CHUNK_SIZE", "1200")),
        rag_chunk_overlap=int(os.getenv("RAG_CHUNK_OVERLAP", "150")),
        port=int(os.getenv("AI_SERVICE_PORT", "8000")),
    )

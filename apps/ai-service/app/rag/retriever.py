"""Topic-filtered cosine retrieval from PostgreSQL with pgvector."""

from dataclasses import dataclass

from ..config import Settings


class RetrievalConfigurationError(RuntimeError):
    """Raised when the RAG database is not configured."""


class RetrievalResponseError(RuntimeError):
    """Raised when the RAG database cannot be queried."""


@dataclass(frozen=True)
class RetrievedChunk:
    title: str
    section: str | None
    source_url: str | None
    content: str
    similarity: float


def retrieve(
    question_embedding: list[float],
    topic: str,
    settings: Settings,
) -> list[RetrievedChunk]:
    if not settings.database_url:
        raise RetrievalConfigurationError("DATABASE_URL is not configured")

    try:
        import psycopg
        from pgvector.psycopg import register_vector
    except ImportError as error:
        raise RetrievalConfigurationError(
            "PostgreSQL retrieval dependencies are not installed"
        ) from error

    try:
        with psycopg.connect(settings.database_url) as connection:
            register_vector(connection)
            rows = connection.execute(
                """
                SELECT rd.title, rc.metadata->>'section', rd.source_url,
                       rc.content, 1 - (rc.embedding <=> %s::vector) AS similarity
                FROM rag_chunks rc
                JOIN rag_documents rd ON rd.id = rc.document_id
                WHERE rd.topic = %s
                ORDER BY rc.embedding <=> %s::vector
                LIMIT %s
                """,
                (
                    question_embedding,
                    topic,
                    question_embedding,
                    settings.rag_top_k,
                ),
            ).fetchall()
    except psycopg.Error as error:
        raise RetrievalResponseError("RAG database query failed") from error

    return [
        RetrievedChunk(
            title=title,
            section=section,
            source_url=source_url,
            content=content,
            similarity=float(similarity),
        )
        for title, section, source_url, content, similarity in rows
        if float(similarity) >= settings.rag_min_similarity
    ]

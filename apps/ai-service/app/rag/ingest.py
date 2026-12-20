"""Load Markdown sources, create embeddings, and index them in pgvector."""

import ast
import asyncio
from dataclasses import dataclass
import hashlib
import logging
from pathlib import Path
from typing import Any

from ..config import Settings, load_settings
from .chunking import chunk_markdown
from .embeddings import EMBEDDING_DIMENSIONS, embed
from ..structured_logging import log_event


class IngestionConfigurationError(RuntimeError):
    """Raised when document ingestion is missing required configuration."""


class IngestionError(RuntimeError):
    """Raised when a source document cannot be ingested."""


@dataclass(frozen=True)
class SourceDocument:
    title: str
    topic: str
    license_note: str | None
    content: str
    content_hash: str


def parse_document(path: Path) -> SourceDocument:
    raw_text = path.read_text(encoding="utf-8")
    lines = raw_text.splitlines()
    if not lines or lines[0].strip() != "---":
        raise IngestionError(f"{path} must begin with YAML-style frontmatter")

    try:
        closing_index = lines.index("---", 1)
    except ValueError as error:
        raise IngestionError(f"{path} has unterminated frontmatter") from error

    metadata: dict[str, str] = {}
    allowed_fields = {"title", "topic", "license", "license_note"}
    for line in lines[1:closing_index]:
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        key, separator, value = line.partition(":")
        key = key.strip()
        if key == "license":
            key = "license_note"
        value = value.strip()
        if not separator or key not in allowed_fields:
            raise IngestionError(f"{path} contains invalid frontmatter: {line}")
        if key in metadata:
            raise IngestionError(f"{path} repeats frontmatter field {key!r}")
        if value.startswith(("'", '"')):
            try:
                parsed_value: Any = ast.literal_eval(value)
            except (SyntaxError, ValueError) as error:
                raise IngestionError(
                    f"{path} has an invalid value for {key!r}"
                ) from error
            if not isinstance(parsed_value, str):
                raise IngestionError(f"{path} field {key!r} must be a string")
            value = parsed_value
        metadata[key] = value

    for required in ("title", "topic"):
        if not metadata.get(required, "").strip():
            raise IngestionError(f"{path} is missing required field {required!r}")

    content = "\n".join(lines[closing_index + 1 :]).strip()
    if not content:
        raise IngestionError(f"{path} has no document content")

    return SourceDocument(
        title=metadata["title"].strip(),
        topic=metadata["topic"].strip(),
        license_note=metadata.get("license_note", "").strip() or None,
        content=content,
        content_hash=hashlib.sha256(raw_text.encode("utf-8")).hexdigest(),
    )


def _document_files(documents_dir: Path) -> list[Path]:
    if not documents_dir.is_dir():
        raise IngestionError(f"Document directory does not exist: {documents_dir}")
    return sorted(
        path
        for path in documents_dir.rglob("*.md")
        if path.name.lower() != "readme.md"
    )


def _find_existing_document(connection: Any, document: SourceDocument) -> Any:
    return connection.execute(
        """
        SELECT id, content_hash, embedding_model,
               EXISTS (
                   SELECT 1
                   FROM rag_chunks
                   WHERE rag_chunks.document_id = rag_documents.id
               )
        FROM rag_documents
        WHERE title = %s
          AND topic = %s
        LIMIT 1
        """,
        (document.title, document.topic),
    ).fetchone()


def _is_document_current(
    existing: Any,
    document: SourceDocument,
    embedding_model: str,
) -> bool:
    return (
        existing is not None
        and existing[1] == document.content_hash
        and existing[2] == embedding_model
        and existing[3] is True
    )


async def ingest_documents(
    settings: Settings,
    documents_dir: Path | None = None,
) -> dict[str, int]:
    if not settings.database_url:
        raise IngestionConfigurationError("DATABASE_URL is not configured")
    if not settings.ollama_base_url or not settings.ollama_base_url.strip():
        raise IngestionConfigurationError("OLLAMA_BASE_URL is not configured")
    if not settings.ollama_embedding_model.strip():
        raise IngestionConfigurationError("OLLAMA_EMBEDDING_MODEL is not configured")

    if documents_dir is None:
        documents_dir = Path(__file__).resolve().parents[2] / "documents" / "dataset"
    files = _document_files(documents_dir)
    if not files:
        raise IngestionError(f"No Markdown source documents found in {documents_dir}")

    try:
        import psycopg
        from pgvector.psycopg import register_vector
        from psycopg.types.json import Jsonb
    except ImportError as error:
        raise IngestionConfigurationError(
            "PostgreSQL ingestion dependencies are not installed"
        ) from error

    stats = {"documents": len(files), "indexed": 0, "skipped": 0, "chunks": 0}
    try:
        with psycopg.connect(settings.database_url) as connection:
            register_vector(connection)
            for path in files:
                document = parse_document(path)
                existing = _find_existing_document(connection, document)
                if _is_document_current(
                    existing,
                    document,
                    settings.ollama_embedding_model,
                ):
                    stats["skipped"] += 1
                    continue

                chunks = chunk_markdown(
                    document.content,
                    settings.rag_chunk_size,
                    settings.rag_chunk_overlap,
                )
                vectors = [
                    await embed(
                        chunk.content,
                        settings,
                        task_type="RETRIEVAL_DOCUMENT",
                    )
                    for chunk in chunks
                ]

                with connection.transaction():
                    if existing is None:
                        document_id = connection.execute(
                            """
                            INSERT INTO rag_documents
                                (title, topic, license_note, content_hash,
                                 embedding_model)
                            VALUES (%s, %s, %s, %s, %s)
                            RETURNING id
                            """,
                            (
                                document.title,
                                document.topic,
                                document.license_note,
                                document.content_hash,
                                settings.ollama_embedding_model,
                            ),
                        ).fetchone()[0]
                    else:
                        document_id = existing[0]
                        connection.execute(
                            """
                            UPDATE rag_documents
                            SET title = %s, topic = %s, license_note = %s,
                                content_hash = %s,
                                embedding_model = %s, updated_at = CURRENT_TIMESTAMP
                            WHERE id = %s
                            """,
                            (
                                document.title,
                                document.topic,
                                document.license_note,
                                document.content_hash,
                                settings.ollama_embedding_model,
                                document_id,
                            ),
                        )
                        connection.execute(
                            "DELETE FROM rag_chunks WHERE document_id = %s",
                            (document_id,),
                        )

                    for index, (chunk, vector) in enumerate(zip(chunks, vectors)):
                        connection.execute(
                            """
                            INSERT INTO rag_chunks
                                (document_id, chunk_index, content, embedding, metadata)
                            VALUES (%s, %s, %s, %s, %s)
                            """,
                            (
                                document_id,
                                index,
                                chunk.content,
                                vector,
                                Jsonb(
                                    {
                                        "section": chunk.section,
                                        "topic": document.topic,
                                    }
                                ),
                            ),
                        )
                stats["indexed"] += 1
                stats["chunks"] += len(chunks)
    except psycopg.Error as error:
        log_event(
            logging.ERROR,
            "RAG document ingestion database operation failed",
            provider="postgresql",
            error_type=type(error).__name__,
            documents=stats["documents"],
            indexed=stats["indexed"],
            skipped=stats["skipped"],
            chunks=stats["chunks"],
        )
        raise IngestionError("PostgreSQL document ingestion failed") from error

    log_event(
        logging.INFO,
        "RAG document ingestion completed",
        documents=stats["documents"],
        indexed=stats["indexed"],
        skipped=stats["skipped"],
        chunks=stats["chunks"],
    )
    return stats


async def main() -> None:
    stats = await ingest_documents(load_settings())
    print(
        "Ingestion complete: "
        f"{stats['documents']} documents found, "
        f"{stats['indexed']} indexed, {stats['skipped']} unchanged, "
        f"{stats['chunks']} chunks stored "
        f"({EMBEDDING_DIMENSIONS}-dimension embeddings)."
    )


if __name__ == "__main__":
    asyncio.run(main())

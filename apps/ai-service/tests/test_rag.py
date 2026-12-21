import json
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from app import main
from app.config import Settings
from app.openrouter import OpenRouterClient
from app.rag.chunking import chunk_markdown
from app.rag.embeddings import (
    EMBEDDING_DIMENSIONS,
    EmbeddingConfigurationError,
    EmbeddingResponseError,
    embed,
)
from app.rag.ingest import (
    IngestionError,
    SourceDocument,
    _is_document_current,
    parse_document,
)
from app.rag.pipeline import RagAnswer
from app.rag import pipeline
from app.rag.retriever import RetrievedChunk


def settings(
    *,
    ollama_base_url: str | None = "http://ollama:11434",
    openrouter_api_key: str | None = "openrouter-test-key",
) -> Settings:
    return Settings(
        openrouter_api_key=openrouter_api_key,
        openrouter_model="test/model",
        openrouter_site_url=None,
        openrouter_app_name=None,
        port=8000,
        database_url="postgresql://test",
        ollama_base_url=ollama_base_url,
    )


@pytest.mark.anyio
async def test_embed_sends_query_task_and_returns_float_vector() -> None:
    async def handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        assert str(request.url) == "http://ollama:11434/api/embed"
        assert body["model"] == "nomic-embed-text:v1.5"
        assert body["input"] == "search_query: What is Linux?"
        return httpx.Response(
            200,
            json={"embeddings": [[0.25] * EMBEDDING_DIMENSIONS]},
        )

    async with httpx.AsyncClient(
        transport=httpx.MockTransport(handler),
    ) as client:
        vector = await embed("What is Linux?", settings(), http_client=client)

    assert len(vector) == EMBEDDING_DIMENSIONS
    assert vector[0] == 0.25


@pytest.mark.anyio
async def test_embed_requires_ollama_url_and_valid_vector() -> None:
    async with httpx.AsyncClient() as client:
        with pytest.raises(EmbeddingConfigurationError):
            await embed("question", settings(ollama_base_url=None), http_client=client)

    async def invalid_response(_: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"embeddings": [[1.0]]})

    async with httpx.AsyncClient(
        transport=httpx.MockTransport(invalid_response),
    ) as client:
        with pytest.raises(EmbeddingResponseError):
            await embed("question", settings(), http_client=client)


@pytest.mark.anyio
async def test_embed_uses_document_prefix() -> None:
    async def handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        assert body["input"] == "search_document: Linux manages processes."
        return httpx.Response(
            200,
            json={"embeddings": [[0.5] * EMBEDDING_DIMENSIONS]},
        )

    async with httpx.AsyncClient(
        transport=httpx.MockTransport(handler),
    ) as client:
        vector = await embed(
            "Linux manages processes.",
            settings(),
            task_type="RETRIEVAL_DOCUMENT",
            http_client=client,
        )

    assert len(vector) == EMBEDDING_DIMENSIONS


def test_chunk_markdown_preserves_section_and_respects_chunk_size() -> None:
    chunks = chunk_markdown(
        "# Basics\n\nLinux manages system resources.\n\n"
        "## Processes\n\n" + ("process management " * 20),
        chunk_size=40,
        chunk_overlap=8,
    )

    assert chunks
    assert all(len(chunk.content) <= 40 for chunk in chunks)
    assert chunks[0].section == "Basics"
    assert all(chunk.section == "Processes" for chunk in chunks[1:])


def test_parse_document_reads_required_metadata(tmp_path: Path) -> None:
    path = tmp_path / "linux.md"
    path.write_text(
        "---\ntitle: Linux Basics\ntopic: linux\n"
        "---\n\nLinux is an operating system.\n",
        encoding="utf-8",
    )

    document = parse_document(path)

    assert document.title == "Linux Basics"
    assert document.topic == "linux"
    assert document.license_note is None
    assert document.content == "Linux is an operating system."
    assert len(document.content_hash) == 64


def test_ingestion_reindexes_document_when_chunks_are_missing() -> None:
    document = SourceDocument(
        title="Kubernetes Fundamentals",
        topic="kubernetes",
        license_note=None,
        content="A Pod is the smallest deployable unit.",
        content_hash="unchanged-content-hash",
    )

    assert not _is_document_current(
        ("document-id", document.content_hash, "nomic-embed-text:v1.5", False),
        document,
        "nomic-embed-text:v1.5",
    )
    assert _is_document_current(
        ("document-id", document.content_hash, "nomic-embed-text:v1.5", True),
        document,
        "nomic-embed-text:v1.5",
    )


def test_parse_document_rejects_source_url_frontmatter(tmp_path: Path) -> None:
    path = tmp_path / "linux.md"
    path.write_text(
        "---\ntitle: Linux Basics\ntopic: linux\n"
        "source_url: https://docs.example.org/linux\n"
        "license_note: CC-BY-4.0\n---\n\nLinux is an operating system.\n",
        encoding="utf-8",
    )

    with pytest.raises(IngestionError, match="invalid frontmatter"):
        parse_document(path)


def test_parse_document_rejects_missing_metadata(tmp_path: Path) -> None:
    path = tmp_path / "invalid.md"
    path.write_text("---\ntitle: Linux\n---\nText", encoding="utf-8")

    with pytest.raises(IngestionError, match="topic"):
        parse_document(path)


def test_parse_document_accepts_license_alias(tmp_path: Path) -> None:
    path = tmp_path / "linux.md"
    path.write_text(
        "---\ntitle: Linux Basics\ntopic: linux\nlicense: CC-BY-4.0\n"
        "---\n\nLinux is an operating system.\n",
        encoding="utf-8",
    )

    assert parse_document(path).license_note == "CC-BY-4.0"


def test_ask_returns_grounded_answer_and_unique_sources(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def fake_answer_question(*_: object) -> RagAnswer:
        chunk = RetrievedChunk(
            title="Linux Basics",
            section="Processes",
            content="Linux manages processes.",
            similarity=0.9,
        )
        return RagAnswer(answer="Linux manages processes.", chunks=[chunk, chunk])

    monkeypatch.setattr(main, "answer_question", fake_answer_question)
    monkeypatch.setattr(main, "settings", settings())

    with TestClient(main.app) as client:
        response = client.post(
            "/v1/ask",
            json={
                "role": "junior-devops",
                "topic": "linux",
                "question": "What does Linux manage?",
            },
        )

    assert response.status_code == 200
    assert response.json() == {
        "answer": "Linux manages processes.",
        "sources": [
            {
                "title": "Linux Basics",
                "section": "Processes",
            }
        ],
        "grounded": True,
    }


def test_ask_marks_missing_context_as_ungrounded(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def fake_answer_question(*_: object) -> RagAnswer:
        return RagAnswer(answer=None, chunks=[])

    monkeypatch.setattr(main, "answer_question", fake_answer_question)
    monkeypatch.setattr(main, "settings", settings())

    with TestClient(main.app) as client:
        response = client.post(
            "/v1/ask",
            json={
                "role": "junior-devops",
                "topic": "linux",
                "question": "Question outside the knowledge base?",
            },
        )

    assert response.status_code == 200
    assert response.json()["grounded"] is False
    assert response.json()["sources"] == []


def test_ask_leaves_blank_question_validation_to_gateway(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    received: dict[str, str] = {}

    async def fake_answer_question(
        role: str,
        topic: str,
        question: str,
        *_: object,
    ) -> RagAnswer:
        received.update(role=role, topic=topic, question=question)
        return RagAnswer(answer=None, chunks=[])

    monkeypatch.setattr(main, "answer_question", fake_answer_question)
    monkeypatch.setattr(main, "settings", settings())

    with TestClient(main.app) as client:
        response = client.post(
            "/v1/ask",
            json={"role": "junior-devops", "topic": "linux", "question": "   "},
        )

    assert response.status_code == 200
    assert received == {
        "role": "junior-devops",
        "topic": "linux",
        "question": "   ",
    }


@pytest.mark.anyio
async def test_pipeline_passes_retrieved_context_to_llm(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    chunk = RetrievedChunk(
        title="Linux Basics",
        section="Processes",
        content="Linux manages processes.",
        similarity=0.9,
    )

    async def fake_embed(*_: object) -> list[float]:
        return [0.1] * EMBEDDING_DIMENSIONS

    def fake_retrieve(*_: object) -> list[RetrievedChunk]:
        return [chunk]

    async def fake_ask_messages(messages: list[dict[str, str]]) -> str:
        request = json.loads(messages[1]["content"])
        assert request["role"] == "junior-devops"
        assert request["topic"] == "linux"
        assert request["question"] == "What does Linux manage?"
        assert request["retrieved_reference_passages"][0]["content"] == (
            "Linux manages processes."
        )
        return "Linux manages processes."

    monkeypatch.setattr(pipeline, "embed", fake_embed)
    monkeypatch.setattr(pipeline, "retrieve", fake_retrieve)
    openrouter = OpenRouterClient(settings())
    monkeypatch.setattr(openrouter, "ask_messages", fake_ask_messages)

    answer = await pipeline.answer_question(
        "junior-devops",
        "linux",
        "What does Linux manage?",
        settings(),
        openrouter,
    )

    assert answer.answer == "Linux manages processes."
    assert answer.chunks == [chunk]


@pytest.mark.anyio
async def test_pipeline_skips_generation_without_retrieved_chunks(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def fake_embed(*_: object) -> list[float]:
        return [0.1] * EMBEDDING_DIMENSIONS

    def fake_retrieve(*_: object) -> list[RetrievedChunk]:
        return []

    async def unexpected_generation(_: list[dict[str, str]]) -> str:
        raise AssertionError("OpenRouter must not be called without retrieved context")

    monkeypatch.setattr(pipeline, "embed", fake_embed)
    monkeypatch.setattr(pipeline, "retrieve", fake_retrieve)
    openrouter = OpenRouterClient(settings())
    monkeypatch.setattr(openrouter, "ask_messages", unexpected_generation)

    answer = await pipeline.answer_question(
        "junior-devops",
        "linux",
        "Question not covered by the knowledge base?",
        settings(),
        openrouter,
    )

    assert answer.answer is None
    assert answer.chunks == []

import io
import json
import logging
from contextlib import redirect_stdout
from pathlib import Path
from typing import Iterator

import httpx
import pytest
from fastapi.testclient import TestClient

from app import main
from app.config import Settings
from app.openrouter import OpenRouterClient, OpenRouterResponseError
from app.rag import pipeline
from app.rag.retriever import RetrievalResponseError
from app.structured_logging import configure_logging, log_event


@pytest.fixture
def log_file(tmp_path: Path) -> Iterator[Path]:
    path = tmp_path / "logs" / "ai-service.jsonl"
    configure_logging(str(path))
    yield path
    configure_logging(None)


def _read_events(path: Path) -> list[dict[str, object]]:
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]


def test_json_events_are_written_to_stdout_and_log_file(
    tmp_path: Path,
) -> None:
    path = tmp_path / "nested" / "ai-service.jsonl"
    stdout = io.StringIO()
    with redirect_stdout(stdout):
        configure_logging(str(path))
        log_event(
            logging.INFO,
            "RAG answer prepared",
            grounded=True,
            provider="openrouter",
        )
    configure_logging(None)

    stdout_event = json.loads(stdout.getvalue())
    file_event = _read_events(path)[0]
    assert stdout_event == file_event
    assert {
        "timestamp",
        "service",
        "level",
        "request_id",
        "method",
        "route",
        "status_code",
        "latency_ms",
        "message",
    }.issubset(file_event)
    assert file_event["service"] == "ai-service"
    assert file_event["grounded"] is True


def test_request_middleware_preserves_gateway_request_id(
    log_file: Path,
) -> None:
    request_id = "gateway-request-123"
    with TestClient(main.app) as client:
        response = client.get("/health", headers={"X-Request-Id": request_id})

    assert response.status_code == 200
    assert response.headers["X-Request-Id"] == request_id
    event = _read_events(log_file)[0]
    assert event["request_id"] == request_id
    assert event["method"] == "GET"
    assert event["route"] == "/health"
    assert event["status_code"] == 200
    assert isinstance(event["latency_ms"], float)


def test_request_id_is_available_to_provider_events(
    log_file: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def fail_with_provider_error(*_: object) -> object:
        log_event(
            logging.ERROR,
            "LLM provider request timed out",
            provider="openrouter",
            model="test/model",
        )
        raise OpenRouterResponseError("safe public error")

    monkeypatch.setattr(main, "answer_question", fail_with_provider_error)
    request_id = "gateway_request-123"
    with TestClient(main.app) as client:
        response = client.post(
            "/v1/ask",
            headers={"X-Request-Id": request_id},
            json={
                "role": "junior-devops",
                "topic": "linux",
                "question": "this question must never appear in logs",
            },
        )

    assert response.status_code == 502
    events = _read_events(log_file)
    assert len(events) == 2
    assert all(event["request_id"] == request_id for event in events)
    log_text = log_file.read_text(encoding="utf-8")
    assert "this question must never appear in logs" not in log_text


@pytest.mark.anyio
async def test_provider_timeout_logs_metadata_not_prompt_or_error_text(
    log_file: Path,
) -> None:
    prompt_secret = "this prompt must never appear in logs"
    error_secret = "provider detail must never appear in logs"

    async def timeout(_: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout(error_secret)

    settings = Settings(
        openrouter_api_key="must-not-be-logged",
        openrouter_model="test/model",
        openrouter_site_url=None,
        openrouter_app_name=None,
        port=8000,
    )
    async with httpx.AsyncClient(
        transport=httpx.MockTransport(timeout),
        base_url="https://openrouter.ai/api/v1",
    ) as client:
        with pytest.raises(OpenRouterResponseError):
            await OpenRouterClient(settings, client).ask_messages(
                [{"role": "user", "content": prompt_secret}]
            )

    log_text = log_file.read_text(encoding="utf-8")
    event = _read_events(log_file)[0]
    assert event["message"] == "LLM provider request timed out"
    assert event["provider"] == "openrouter"
    assert event["model"] == "test/model"
    assert event["error_type"] == "ReadTimeout"
    assert prompt_secret not in log_text
    assert error_secret not in log_text
    assert "must-not-be-logged" not in log_text


@pytest.mark.anyio
async def test_retrieval_failure_logs_timing_without_database_error_details(
    log_file: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def fake_embed(*_: object) -> list[float]:
        return [0.1] * 768

    def failed_retrieval(*_: object) -> list[object]:
        raise RetrievalResponseError("password=do-not-log")

    monkeypatch.setattr(pipeline, "embed", fake_embed)
    monkeypatch.setattr(pipeline, "retrieve", failed_retrieval)
    settings = Settings(
        openrouter_api_key="unused",
        openrouter_model="test/model",
        openrouter_site_url=None,
        openrouter_app_name=None,
        port=8000,
        database_url="postgresql://not-logged",
    )

    with pytest.raises(RetrievalResponseError):
        await pipeline.answer_question(
            "junior-devops",
            "linux",
            "question not logged",
            settings,
            OpenRouterClient(settings),
        )

    log_text = log_file.read_text(encoding="utf-8")
    event = _read_events(log_file)[0]
    assert event["message"] == "RAG retrieval failed"
    assert event["provider"] == "postgresql"
    assert event["retrieval_ms"] >= 0
    assert event["error_type"] == "RetrievalResponseError"
    assert "do-not-log" not in log_text
    assert "postgresql://not-logged" not in log_text
    assert "question not logged" not in log_text

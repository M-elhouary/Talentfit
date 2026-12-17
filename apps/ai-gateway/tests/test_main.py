import json
from unittest.mock import AsyncMock
from uuid import UUID, uuid4

import httpx
import pytest
from redis.exceptions import ConnectionError

from app.config import settings
from app.logging import logger
from app.main import app

pytestmark = pytest.mark.anyio


async def test_success(client, body, monkeypatch):
    events = []
    monkeypatch.setattr(logger, "log", lambda level, message: events.append(json.loads(message)))
    rid = str(uuid4())
    response = await client.post("/v1/ask", json=body, headers={"X-Request-Id": rid})
    assert response.status_code == 200
    assert response.headers["X-Request-Id"] == rid
    assert response.json() == {"answer": "ok", "sources": [], "grounded": True, "request_id": rid}
    assert events[0]["user_id"] == "alice"
    assert events[0]["request_id"] == rid
    assert events[0]["route"] == "/v1/ask"
    assert "test-secret" not in str(events)
    assert body["question"] not in str(events)


async def test_bad_token_precedes_parsing(client):
    response = await client.post("/v1/ask", content="{", headers={"X-Internal-Token": "wrong"})
    assert response.status_code == 401
    assert UUID(response.json()["request_id"])
    assert not client.calls


async def test_example_token_disabled(client, body, monkeypatch):
    monkeypatch.setattr(settings, "internal_token", "replace-with-strong-secret")
    response = await client.post("/v1/ask", json=body, headers={"X-Internal-Token": settings.internal_token})
    assert response.status_code == 401


async def test_bad_requests(client, body):
    assert (await client.post("/v1/ask", json=body, headers={"X-User-Id": ""})).status_code == 400
    assert (await client.post("/v1/ask", content="{", headers={"Content-Type": "application/json"})).status_code == 400
    response = await client.post("/v1/ask", json={**body, "topic": " "})
    assert response.status_code == 422
    assert response.json()["error"] == "validation_error"
    assert body["question"] not in response.text
    assert not client.calls


async def test_health(client, monkeypatch):
    assert (await client.get("/health")).json() == {
        "status": "ok", "service": "ai-gateway", "ai_service_reachable": True, "redis_reachable": True
    }
    client.upstream = httpx.ConnectError("offline")
    monkeypatch.setattr(app.state.redis, "ping", AsyncMock(side_effect=ConnectionError()))
    health = (await client.get("/health")).json()
    assert not health["ai_service_reachable"]
    assert not health["redis_reachable"]


async def test_invalid_request_id_replaced(client, body):
    response = await client.post("/v1/ask", json=body, headers={"X-Request-Id": "invalid"})
    assert UUID(response.headers["X-Request-Id"])
    assert response.json()["request_id"] == response.headers["X-Request-Id"]

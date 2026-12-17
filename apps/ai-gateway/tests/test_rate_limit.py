from unittest.mock import AsyncMock

import pytest
from redis.exceptions import ConnectionError

from app.config import settings
from app.main import app

pytestmark = pytest.mark.anyio


@pytest.mark.parametrize("scope,window", [
    ("user_per_min", 60), ("user_per_hour", 3600), ("global_per_min", 60),
])
async def test_limits(client, body, monkeypatch, scope, window):
    monkeypatch.setattr(settings, f"rate_limit_{scope}", 1)
    assert (await client.post("/v1/ask", json=body)).status_code == 200
    blocked = await client.post("/v1/ask", json=body)
    assert blocked.status_code == 429
    assert 0 < blocked.json()["retry_after"] == int(blocked.headers["Retry-After"]) <= window
    assert len(client.calls) == 1
    other = await client.post("/v1/ask", json=body, headers={"X-User-Id": "bob"})
    assert other.status_code == (429 if scope == "global_per_min" else 200)


async def test_invalid_token_limit(client, body, monkeypatch):
    monkeypatch.setattr(settings, "rate_limit_anon_per_min", 1)
    del client.headers["X-Internal-Token"]
    assert (await client.post("/v1/ask", json=body)).status_code == 401
    assert (await client.post("/v1/ask", json=body, headers={"X-User-Id": "bob"})).status_code == 429
    assert not client.calls


async def test_redis_down(client, body, monkeypatch):
    monkeypatch.setattr(app.state.redis, "eval", AsyncMock(side_effect=ConnectionError()))
    assert (await client.post("/v1/ask", json=body)).status_code == 503
    assert not client.calls

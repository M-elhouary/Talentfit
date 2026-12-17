import os

import httpx
import pytest
from fakeredis.aioredis import FakeRedis


os.environ["INTERNAL_TOKEN"] = "test-secret"
os.environ["LOG_FILE"] = ""

from app.main import app


@pytest.fixture
def body():
    return {"role": "dev", "topic": "linux", "question": "private prompt"}


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client(monkeypatch):
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://gateway"
    ) as api:
        api.headers.update({"X-Internal-Token": "test-secret", "X-User-Id": "alice"})
        api.upstream = httpx.Response(200, json={"answer": "ok", "grounded": True})
        api.calls = []

        def respond(request):
            api.calls.append(request)
            if isinstance(api.upstream, Exception):
                raise api.upstream
            return api.upstream

        async with FakeRedis() as redis, httpx.AsyncClient(
            transport=httpx.MockTransport(respond), base_url="http://ai-service:8000"
        ) as upstream:
            monkeypatch.setattr(app.state, "redis", redis, raising=False)
            monkeypatch.setattr(app.state, "client", upstream, raising=False)
            yield api

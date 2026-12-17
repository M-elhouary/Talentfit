import json

import httpx
import pytest

pytestmark = pytest.mark.anyio


async def test_forwarding(client, body):
    response = await client.post("/v1/ask", json={**body, "role": " dev "})
    request, = client.calls
    assert str(request.url) == "http://ai-service:8000/v1/ask"
    assert json.loads(request.content) == body
    assert request.headers["X-Request-Id"] == response.headers["X-Request-Id"]
    assert "X-Internal-Token" not in request.headers
    assert "X-User-Id" not in request.headers


@pytest.mark.parametrize("upstream,status", [
    (httpx.Response(code, text="private detail"), code) for code in (422, 502, 503, 504)
] + [
    (httpx.Response(500, text="private detail"), 502),
    (httpx.Response(200, text="private detail"), 502),
    (httpx.Response(200, json={"answer": "private detail", "grounded": "true"}), 502),
    (httpx.ConnectError("private detail"), 503),
    (httpx.ReadTimeout("private detail"), 504),
])
async def test_safe_errors(client, body, upstream, status):
    client.upstream = upstream
    response = await client.post("/v1/ask", json=body)
    assert response.status_code == status
    assert response.json()["request_id"] == response.headers["X-Request-Id"]
    assert "private detail" not in response.text
    assert "retry_after" not in response.json()

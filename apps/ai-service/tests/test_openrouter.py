import json
import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app import main
from app.openrouter import OpenRouterClient, OpenRouterConfigurationError


def settings(api_key: str | None = "test-key") -> Settings:
    return Settings(
        openrouter_api_key=api_key,
        openrouter_model="test/model",
        openrouter_site_url=None,
        openrouter_app_name=None,
        port=8000,
    )


@pytest.mark.anyio
async def test_ask_returns_model_content() -> None:
    async def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers["Authorization"] == "Bearer test-key"
        body = json.loads(request.content)
        assert body["model"] == "test/model"
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": "Use small commits."}}]},
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(
        transport=transport,
        base_url="https://openrouter.ai/api/v1",
    ) as client:
        answer = await OpenRouterClient(settings(), client).ask("How should I use Git?")

    assert answer == "Use small commits."


@pytest.mark.anyio
async def test_ask_requires_api_key() -> None:
    async with httpx.AsyncClient() as client:
        with pytest.raises(OpenRouterConfigurationError):
            await OpenRouterClient(settings(None), client).ask("Question")


def test_health_does_not_expose_api_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(main, "settings", settings("secret"))
    with TestClient(main.app) as client:
        response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "ai-service",
        "openrouter_configured": True,
        "embedding_configured": True,
        "database_configured": False,
    }
    assert "secret" not in response.text

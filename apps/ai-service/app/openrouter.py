"""OpenRouter chat-completions client."""

from typing import Any

import httpx

from .config import Settings


class OpenRouterConfigurationError(RuntimeError):
    """Raised when the service cannot call OpenRouter because it is not configured."""


class OpenRouterResponseError(RuntimeError):
    """Raised when OpenRouter returns an invalid or unsuccessful response."""


class OpenRouterClient:
    def __init__(
        self,
        settings: Settings,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._settings = settings
        self._http_client = http_client

    async def ask(self, question: str, context: str = "") -> str:
        from .rag.prompts import build_messages

        messages = build_messages(
            role="",
            topic="",
            question=question,
            context=context,
        )
        return await self.ask_messages(messages)

    async def ask_messages(self, messages: list[dict[str, str]]) -> str:
        if not self._settings.openrouter_api_key:
            raise OpenRouterConfigurationError("OPENROUTER_API_KEY is not configured")

        headers = {
            "Authorization": f"Bearer {self._settings.openrouter_api_key}",
            "Content-Type": "application/json",
        }
        if self._settings.openrouter_site_url:
            headers["HTTP-Referer"] = self._settings.openrouter_site_url
        if self._settings.openrouter_app_name:
            headers["X-Title"] = self._settings.openrouter_app_name

        payload = {
            "model": self._settings.openrouter_model,
            "messages": messages,
        }

        owns_client = self._http_client is None
        client = self._http_client or httpx.AsyncClient(
            base_url="https://openrouter.ai/api/v1",
            timeout=httpx.Timeout(30.0),
        )
        try:
            response = await client.post(
                "/chat/completions",
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
            data: Any = response.json()
        except httpx.HTTPError as error:
            raise OpenRouterResponseError(
                "OpenRouter request failed"
            ) from error
        except ValueError as error:
            raise OpenRouterResponseError(
                "OpenRouter returned an invalid JSON response"
            ) from error
        finally:
            if owns_client:
                await client.aclose()

        try:
            content = data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as error:
            raise OpenRouterResponseError(
                "OpenRouter returned an unexpected response shape"
            ) from error

        if not isinstance(content, str) or not content.strip():
            raise OpenRouterResponseError("OpenRouter returned an empty answer")
        return content.strip()

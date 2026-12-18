"""OpenRouter chat-completions client."""

import logging
import time
from typing import Any

import httpx

from .config import Settings
from .structured_logging import log_event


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
            log_event(
                logging.ERROR,
                "LLM provider is not configured",
                provider="openrouter",
                model=self._settings.openrouter_model,
                error_type="OpenRouterConfigurationError",
            )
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
        started_at = time.perf_counter()
        try:
            response = await client.post(
                "/chat/completions",
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
            data: Any = response.json()
            try:
                content = data["choices"][0]["message"]["content"]
            except (KeyError, IndexError, TypeError) as error:
                raise OpenRouterResponseError(
                    "OpenRouter returned an unexpected response shape"
                ) from error

            if not isinstance(content, str) or not content.strip():
                raise OpenRouterResponseError("OpenRouter returned an empty answer")
        except httpx.TimeoutException as error:
            log_event(
                logging.ERROR,
                "LLM provider request timed out",
                provider="openrouter",
                model=self._settings.openrouter_model,
                generation_ms=round((time.perf_counter() - started_at) * 1000, 3),
                error_type=type(error).__name__,
            )
            raise OpenRouterResponseError(
                "OpenRouter request timed out"
            ) from error
        except httpx.HTTPStatusError as error:
            log_event(
                logging.ERROR,
                "LLM provider returned an unsuccessful status",
                provider="openrouter",
                model=self._settings.openrouter_model,
                generation_ms=round((time.perf_counter() - started_at) * 1000, 3),
                provider_status_code=error.response.status_code,
                error_type=type(error).__name__,
            )
            raise OpenRouterResponseError(
                "OpenRouter request failed"
            ) from error
        except httpx.HTTPError as error:
            log_event(
                logging.ERROR,
                "LLM provider request failed",
                provider="openrouter",
                model=self._settings.openrouter_model,
                generation_ms=round((time.perf_counter() - started_at) * 1000, 3),
                error_type=type(error).__name__,
            )
            raise OpenRouterResponseError(
                "OpenRouter request failed"
            ) from error
        except ValueError as error:
            log_event(
                logging.ERROR,
                "LLM provider returned invalid JSON",
                provider="openrouter",
                model=self._settings.openrouter_model,
                generation_ms=round((time.perf_counter() - started_at) * 1000, 3),
                error_type=type(error).__name__,
            )
            raise OpenRouterResponseError(
                "OpenRouter returned an invalid JSON response"
            ) from error
        except OpenRouterResponseError as error:
            log_event(
                logging.ERROR,
                "LLM provider returned an invalid response",
                provider="openrouter",
                model=self._settings.openrouter_model,
                generation_ms=round((time.perf_counter() - started_at) * 1000, 3),
                error_type=type(error).__name__,
            )
            raise
        finally:
            if owns_client:
                await client.aclose()

        log_event(
            logging.INFO,
            "LLM provider generation completed",
            provider="openrouter",
            model=self._settings.openrouter_model,
            generation_ms=round((time.perf_counter() - started_at) * 1000, 3),
        )
        return content.strip()

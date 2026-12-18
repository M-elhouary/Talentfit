import asyncio

import httpx
from pydantic import ValidationError

from .config import settings
from .errors import (
    UpstreamBadResponseError,
    UpstreamTimeoutError,
    UpstreamUnavailableError,
    map_upstream_status,
)
from .models import AskRequest, AskResponse


async def forward_ask(client: httpx.AsyncClient, body: AskRequest, request_id: str) -> AskResponse:
    try:
        async with asyncio.timeout(settings.ai_service_timeout):
            response = await client.post(
                "/v1/ask",
                json=body.model_dump(),
                headers={"X-Request-Id": request_id},
            )
    except (httpx.TimeoutException, TimeoutError) as exc:
        raise UpstreamTimeoutError(request_id) from exc
    except httpx.NetworkError as exc:
        raise UpstreamUnavailableError(request_id) from exc
    except httpx.RequestError as exc:
        raise UpstreamBadResponseError(request_id) from exc

    if response.status_code != 200:
        raise map_upstream_status(response.status_code, request_id)

    try:
        return AskResponse.model_validate_json(response.content, strict=True)
    except ValidationError as exc:
        raise UpstreamBadResponseError(request_id) from exc

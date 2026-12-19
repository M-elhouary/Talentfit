"""ASGI middleware for request IDs and safe HTTP request logs."""

import logging
import time
from typing import Any

from .structured_logging import (
    log_event,
    request_id_from_header,
    reset_request_id,
    set_request_id,
)


def _route_template(scope: dict[str, Any]) -> str:
    route = scope.get("route")
    route_path = getattr(route, "path", None)
    return route_path if isinstance(route_path, str) else "unmatched"


class RequestLoggingMiddleware:
    def __init__(self, app: Any) -> None:
        self.app = app

    async def __call__(self, scope: dict[str, Any], receive: Any, send: Any) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = dict(scope.get("headers", []))
        incoming_id = headers.get(b"x-request-id", b"").decode("latin-1")
        request_id = request_id_from_header(incoming_id)
        context_token = set_request_id(request_id)
        started_at = time.perf_counter()
        status_code = 500

        async def send_with_request_id(message: dict[str, Any]) -> None:
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = int(message["status"])
                response_headers = [
                    (name, value)
                    for name, value in message.get("headers", [])
                    if name.lower() != b"x-request-id"
                ]
                response_headers.append(
                    (b"x-request-id", request_id.encode("ascii"))
                )
                message["headers"] = response_headers
            await send(message)

        try:
            await self.app(scope, receive, send_with_request_id)
        except Exception as error:
            log_event(
                logging.ERROR,
                "HTTP request failed",
                method=scope.get("method"),
                route=_route_template(scope),
                status_code=500,
                latency_ms=round((time.perf_counter() - started_at) * 1000, 3),
                error_type=type(error).__name__,
            )
            raise
        else:
            level = (
                logging.ERROR
                if status_code >= 500
                else logging.WARNING
                if status_code >= 400
                else logging.INFO
            )
            log_event(
                level,
                "HTTP request completed",
                method=scope.get("method"),
                route=_route_template(scope),
                status_code=status_code,
                latency_ms=round((time.perf_counter() - started_at) * 1000, 3),
            )
        finally:
            reset_request_id(context_token)

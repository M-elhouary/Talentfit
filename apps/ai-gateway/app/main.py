from contextlib import asynccontextmanager
from time import perf_counter
from uuid import UUID, uuid4

import httpx
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError as FastAPIValidationError
from fastapi.responses import JSONResponse
from redis.asyncio import Redis
from redis.exceptions import RedisError

from .auth import authenticate
from .config import settings
from .errors import (
    BadRequestError,
    GatewayError,
    RequestValidationError,
    UnauthorizedError,
    UpstreamUnavailableError,
)
from .logging import log_request
from .models import AskRequest, GatewayAnswer
from .proxy import forward_ask
from .rate_limit import check_anonymous_limit, check_user_limits


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with Redis.from_url(
        settings.redis_url, socket_connect_timeout=1, socket_timeout=1
    ) as redis, httpx.AsyncClient(
        base_url=settings.ai_service_url, timeout=None, trust_env=False
    ) as client:
        app.state.redis = redis
        app.state.client = client
        yield


app = FastAPI(title="talentfit-ai-gateway", lifespan=lifespan)


def error_response(error: GatewayError) -> JSONResponse:
    headers = {"Retry-After": str(error.retry_after)} if error.retry_after else {}
    return JSONResponse(
        error.to_response().model_dump(exclude_none=True), error.status_code, headers=headers
    )


@app.exception_handler(FastAPIValidationError)
async def invalid_body(request: Request, error: FastAPIValidationError):
    if error.errors()[0]["type"] == "json_invalid":
        return error_response(BadRequestError(request.state.request_id))
    return error_response(RequestValidationError(request.state.request_id))


async def authorize(request: Request) -> None:
    request_id = request.state.request_id
    try:
        request.state.user_id = authenticate(
            request.headers.get("X-Internal-Token"), request.headers.get("X-User-Id"), request_id
        )
    except UnauthorizedError:
        host = request.client.host if request.client else "unknown"
        await check_anonymous_limit(app.state.redis, host, request_id)
        raise
    content_type = request.headers.get("content-type", "").split(";")[0]
    if content_type.strip().lower() != "application/json":
        raise BadRequestError(request_id)


@app.middleware("http")
async def trace(request: Request, call_next):
    started = perf_counter()
    try:
        request_id = str(UUID(request.headers.get("X-Request-Id", "")))
    except ValueError:
        request_id = str(uuid4())
    request.state.request_id = request_id
    try:
        # Authenticate before FastAPI parses potentially malformed JSON.
        if request.method == "POST" and request.url.path == "/v1/ask":
            await authorize(request)
        response = await call_next(request)
    except GatewayError as exc:
        response = error_response(exc)
    except RedisError:
        response = error_response(UpstreamUnavailableError(request_id))
    except Exception:
        response = error_response(GatewayError(request_id))
    response.headers["X-Request-Id"] = request_id
    log_request(request, response.status_code, started)
    return response


@app.get("/health")
async def health():
    try:
        ai_ok = (await app.state.client.get("/health", timeout=1)).is_success
    except httpx.RequestError:
        ai_ok = False

    try:
        redis_ok = await app.state.redis.ping()
    except RedisError:
        redis_ok = False

    return {
        "status": "ok",
        "service": "ai-gateway",
        "ai_service_reachable": ai_ok,
        "redis_reachable": redis_ok,
    }


@app.post("/v1/ask")
async def ask(request: Request, body: AskRequest) -> GatewayAnswer:
    request_id = request.state.request_id
    await check_user_limits(app.state.redis, request.state.user_id, request_id)
    result = await forward_ask(app.state.client, body, request_id)
    return GatewayAnswer(**result.model_dump(), request_id=request_id)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=settings.gateway_port, access_log=False)

# AI Gateway

TalentFit AI Gateway — a thin Python/FastAPI service that sits between the
Express backend and the existing Python AI service (`ai-service:8000`).

It adds auth validation, per-user rate limiting, request-ID tracing, and
clean error translation without modifying any existing service.

## Structure

- `app/main.py` — FastAPI app, routes, middleware
- `app/config.py` — Pydantic settings from env vars
- `app/auth.py` — X-Internal-Token validation
- `app/rate_limit.py` — Redis-backed rate limiting
- `app/proxy.py` — httpx client to ai-service:8000/v1/ask
- `app/errors.py` — Custom exceptions and HTTP mapping
- `app/logging.py` — Structured JSON logger (no secrets)
- `app/models.py` — Pydantic request/response models

## Deployment

Added as `ai-gateway` service in `compose.dev.yaml` and `compose.prod.yaml`.
Nginx routes `/api/ai/` to `http://ai-gateway:8003`.
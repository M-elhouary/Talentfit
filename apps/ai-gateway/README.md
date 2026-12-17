# AI Gateway

Express sends questions to the gateway on port 8003. The gateway checks the
token, limits requests with Redis, and forwards questions to the AI service.

## Run locally

From `apps/ai-gateway`, use Python 3.11+ and set these values in `.env`:

- `INTERNAL_TOKEN` must match the secret used by Express. Replace the example value.
- `REDIS_URL` and `AI_SERVICE_URL` must point to running services.
  The defaults use Docker hostnames.

```sh
python -m pip install -r requirements.txt
python -m app.main
```

## Routes

- `GET /health` reports whether Redis and the AI service are reachable.
- `POST /v1/ask` requires `X-Internal-Token`, `X-User-Id` and a JSON body.

```json
{"role":"junior-devops","topic":"linux","question":"How do I check disk usage?"}
```

Express must get the user ID from the session and keep the token on the server.

## Tests

```sh
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

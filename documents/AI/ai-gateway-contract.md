# TalentFit AI Gateway — Team Contract & Specification

**Version:** 1.0  
**Status:** Draft for team review  
**Owner:** DevOps (Python AI Gateway)  
**Service name:** `ai-gateway`  
**Internal URL:** `http://ai-gateway:8003`  
**Port:** `8003`

---

## 1. What we are building

The **AI Gateway** is a thin Python service (FastAPI) that sits between the Express backend and the existing Python AI service (`ai-service:8000`).

It is **Option A**: the gateway does **not** replace the existing AI service. It proxies requests to it, adds server-side authentication validation, per-user rate limiting, request-ID tracing, and clean error translation.

```
Browser (React)
     │  session cookie
     ▼
Express Backend (Node/Express, port 3000)
     │  POST /api/ai/ask
     │  headers: X-User-Id, X-Internal-Token, X-Request-Id
     ▼
Python AI Gateway (FastAPI, port 8003)
     │  validate token → rate limit → proxy → translate errors
     ▼
Existing Python AI Service (FastAPI, port 8000)
     POST /v1/ask { role, topic, question }
     ▼
OpenRouter (answer) + Gemini (embeddings, inside ai-service)
```

**What the gateway is NOT:**
- It is not the AI model provider (OpenRouter/Gemini are called by `ai-service`).
- It is not the authentication service (Express owns sessions/auth).
- It is not the database owner (Backend owns `rag_documents`/`rag_chunks` migrations).

---

## 2. Request route through the project

| Step | From | To | Method | Path | Notes |
|------|------|----|--------|------|-------|
| 1 | Browser | Express Backend | `POST` | `/api/ai/ask` | Frontend sends `{ role, topic, question }` with session cookie |
| 2 | Express Backend | AI Gateway | `POST` | `http://ai-gateway:8003/v1/ask` | Server-to-server; Express adds `X-User-Id`, `X-Internal-Token`, `X-Request-Id` |
| 3 | AI Gateway | Existing AI Service | `POST` | `http://ai-service:8000/v1/ask` | Gateway forwards body and request ID |
| 4 | Existing AI Service | OpenRouter / Gemini | `POST` | provider APIs | Inside `ai-service`; gateway has no direct provider access |

### Public contract (Frontend ↔ Express)

**Request:** `POST /api/ai/ask`  
**Body:**
```json
{
  "role": "junior-devops",
  "topic": "linux",
  "question": "How do I check disk usage in Linux?"
}
```
**Response (success):**
```json
{
  "answer": "Use `df -h` to check disk usage...",
  "sources": [
    { "title": "Disk Fundamentals", "section": "Checking usage" }
  ],
  "grounded": true,
  "request_id": "550e8400-e29b-41d4-a716-446655440000"
}
```
**Response (error):**
```json
{
  "error": "ai_service_unavailable",
  "message": "The AI service is temporarily unavailable.",
  "request_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

> The exact public route name and response shape are owned by the Express backend teammate. The gateway only defines the internal contract below.

---

## 3. Internal contract (Express Backend ↔ AI Gateway)

**Request:** `POST http://ai-gateway:8003/v1/ask`

### Headers

| Header | Required | Value | Owner | Purpose |
|--------|----------|-------|-------|---------|
| `Content-Type` | Yes | `application/json` | Express | Standard JSON body |
| `X-Internal-Token` | Yes | Shared secret | Express | Proves request came from Express, not a random caller |
| `X-User-Id` | Yes | UUID or user ID | Express | Trusted identity derived after session auth. **Never from browser.** |
| `X-Request-Id` | Yes | UUID | Express | Tracing ID. If missing, gateway generates one. |

### Body

```json
{
  "role": "junior-devops",
  "topic": "linux",
  "question": "How do I check disk usage in Linux?"
}
```

### Responses

| Status | Meaning | Body |
|--------|---------|------|
| `200` | Success | `{ answer, sources, grounded, request_id }` |
| `400` | Bad request (missing `X-User-Id` or invalid body) | `{ error, message, request_id }` |
| `401` | Unauthorized (invalid/missing `X-Internal-Token`) | `{ error, message, request_id }` |
| `422` | Validation error (role/topic/question invalid) | `{ error, message, request_id }` |
| `429` | Rate limited | `{ error, message, request_id, retry_after }` |
| `502` | AI service returned bad response | `{ error, message, request_id }` |
| `503` | AI service unavailable / config error | `{ error, message, request_id }` |
| `504` | Gateway timeout (AI service did not respond) | `{ error, message, request_id }` |

---

## 4. Authentication model (what "auth" means here)

1. **Browser → Express:** User authenticates via Express session/JWT. Express owns the session cookie.
2. **Express → Gateway:** Express calls the gateway **only after** verifying the session. It sends `X-User-Id` (the real, authenticated user ID) and `X-Internal-Token` (a shared secret between Express and the gateway).
3. **Gateway:** Trusts `X-User-Id` **only** when `X-Internal-Token` is valid. The gateway never accepts `X-User-Id` from a browser directly.
4. **Rate limiting:** Applied per `X-User-Id` in the gateway using Redis.

### What to agree with your backend teammate

- [ ] Public route path (e.g. `POST /api/ai/ask`)
- [ ] Public request/response shape
- [ ] Internal header names (proposed: `X-User-Id`, `X-Internal-Token`, `X-Request-Id`)
- [ ] Shared `X-Internal-Token` value (exchange privately, never in chat or repo)
- [ ] Whether Express sends `X-Request-Id` or lets the gateway generate it
- [ ] How Express translates gateway errors (`429`, `502`, `503`) into its standard error format

---

## 5. Rate limiting

| Scope | Limit | Purpose |
|-------|-------|---------|
| Per user (`X-User-Id`) | 20 requests / minute | Prevents one user from exhausting OpenRouter budget |
| Per user (`X-User-Id`) | 100 requests / hour | Burst allowance for follow-up questions |
| Global (all users) | 200 requests / minute | Protects gateway and `ai-service` from overload |
| Invalid/missing token | 5 requests / minute | Blocks scrapers and misconfigured callers |

**Storage:** Redis (already in your stack).  
**Keys:** `ratelimit:gateway:user:{userId}`, `ratelimit:gateway:global`  
**Response on limit:** `HTTP 429` with `Retry-After` header and `retry_after` in body.

---

## 6. Error translation rules

| AI Service status | Gateway status | User-facing meaning |
|-------------------|----------------|---------------------|
| `200` | `200` | Answer returned |
| `422` | `422` | Invalid role/topic/question |
| `502` (OpenRouter error) | `502` | AI provider error |
| `503` (AI service config/db down) | `503` | AI service temporarily unavailable |
| `504` (upstream timeout) | `504` | AI service did not respond in time |
| Connection refused | `503` | AI service unreachable |

The gateway must **never** leak API keys, database credentials, provider internals, or stack traces to the caller.

---

## 7. Observability

- **Health check:** `GET /health` → `{ status: "ok", service: "ai-gateway", ai_service_reachable: bool, redis_reachable: bool }`
- **Logging:** Structured JSON logs with `request_id`, `user_id`, `route`, `status_code`, `latency_ms`. No secrets.
- **ELK:** Gateway logs are labeled `talentfit_service=ai-gateway` in Docker Compose so Logstash routes them to `logstash-ai-gateway-*` indices.

---

## 8. Team responsibilities

| Role | Responsibility for AI Gateway |
|------|------------------------------|
| **DevOps (you)** | Build the gateway, add to Compose + nginx, Redis rate limiter, health checks, structured logging, secrets injection |
| **Backend teammate** | Auth verification, public `/api/ai/ask` route, forward to gateway with trusted headers, translate errors, share internal token privately |
| **Frontend teammate** | Call `/api/ai/ask`, display `answer`, `sources`, `grounded`, loading/error/retry states |
| **AI owner** | Confirms `/v1/ask` contract of `ai-service`, provider behavior, and error categories |

---

## 9. Open questions to resolve before coding

1. **Provider:** OpenRouter only for v1 (via existing `ai-service`), or add Gemini direct/failover later? → **Recommended: OpenRouter only for v1.**
2. **Auth header names:** Accept `X-User-Id`, `X-Internal-Token`, `X-Request-Id` as proposed?
3. **Rate limits:** 20/min per user, 100/hour per user, 200/min global?
4. **Port:** `8003`?
5. **Token exchange:** How will the `X-Internal-Token` secret be shared between DevOps and Backend (Compose env files, shared secret manager)?

---

## 10. Definition of done (integration ready)

- [ ] `apps/ai-gateway/` exists with FastAPI, auth, rate limiting, proxy, health check
- [ ] `ai-gateway` service added to `compose.dev.yaml` and `compose.prod.yaml`
- [ ] Nginx route `/api/ai/` → `ai-gateway:8003` added to dev and prod configs
- [ ] Gateway reaches `ai-service:8000` and Redis on Docker network
- [ ] `GET /health` returns OK
- [ ] `POST /v1/ask` returns `200` with valid body when called with correct headers
- [ ] `POST /v1/ask` returns `401` with wrong `X-Internal-Token`
- [ ] `POST /v1/ask` returns `429` after exceeding rate limit
- [ ] Structured JSON logs include `request_id` and no secrets
- [ ] Backend teammate has reviewed and accepted the contract
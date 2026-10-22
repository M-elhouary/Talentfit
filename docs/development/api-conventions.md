# API Conventions

**Project:** ft_transcendence — Interview Preparation & Company Labs Platform
**Prepared by:** Jamal — Technical Lead, Architecture & Security
**Audience:** All backend and frontend developers
**Related decisions:** [ADR-002 (backend structure)](../architecture/docs_architecture_architecture-decisions_Version2.md#adr-002-use-nodejs-express-and-typescript-for-the-backend), [ADR-003 (modular monolith)](../architecture/docs_architecture_architecture-decisions_Version2.md#adr-003-use-a-modular-monolith), [ADR-004 (REST)](../architecture/docs_architecture_architecture-decisions_Version2.md#adr-004-use-rest-for-the-main-api), [ADR-005 (Socket.IO)](../architecture/docs_architecture_architecture-decisions_Version2.md#adr-005-use-socketio-for-live-chat)

This document is the single reference for how we build and consume the HTTP API. If code and
this document disagree, this document wins until it is formally changed.

---

## 1. Base URL and versioning

- All endpoints live under **`/api/v1`**.
- The version is part of the path. Breaking changes are a new version (`/api/v2`), never a silent edit.
- There is no unversioned business endpoint. Only infrastructure probes may sit outside the prefix.

```text
Production:  https://<host>/api/v1
Local:       http://localhost:3000/api/v1
```

---

## 2. Transport, format, and casing

- Transport is **HTTPS** in production and **HTTP** only on localhost.
- Request and response bodies are **JSON** (`Content-Type: application/json`).
- Field names are **camelCase** in the API. The database uses snake_case; the mapping lives in Prisma and repository layers, never in the API contract.
- Timestamps are **ISO-8601 UTC** strings (`2026-10-10T12:00:00.000Z`).
- Identifiers are **UUID strings**.
- Enum values are **UPPER_SNAKE_CASE** (`STUDENT`, `PENDING`, `VERIFIED`).

### Standard field names

| Concept | Field | Notes |
|---|---|---|
| Primary key | `id` | UUID |
| Creation time | `createdAt` | ISO-8601 UTC |
| Update time | `updatedAt` | ISO-8601 UTC |
| Soft state | `isActive`, `isComplete` | booleans |
| Role | `role` | `STUDENT`, `COMPANY`, `ADMIN` |
| Verification | `verificationStatus` | `PENDING`, `VERIFIED`, `REJECTED` |

---

## 3. Authentication

The API uses **stateful, server-side sessions** (see [auth-flow.md](./auth-flow.md)). A session
is identified by an **opaque token**; the server stores only a hash of it.

Two transports are accepted:

1. **Browser (preferred):** httpOnly cookie named `sid`, set with `Secure`, `SameSite=Lax`.
2. **Programmatic clients:** `Authorization: Bearer <token>`.

Rules:

- The server never trusts a role or user id sent by the client; it resolves them from the session.
- A missing or invalid session returns **401 Unauthorized**.
- A valid session with the wrong role returns **403 Forbidden**.
- Frontend checks are for user experience only and never replace backend authorization (ADR-001, ADR-002).

```http
GET /api/v1/student/profile HTTP/1.1
Host: localhost:3000
Authorization: Bearer <session-token>
```

---

## 4. Response shapes

### 4.1 Single resource

Return the resource object directly.

```json
{
  "id": "9f1c...",
  "email": "student@example.com",
  "role": "STUDENT",
  "emailVerified": true,
  "isActive": true,
  "createdAt": "2026-10-10T12:00:00.000Z",
  "updatedAt": "2026-10-10T12:00:00.000Z"
}
```

### 4.2 Collection (paginated)

Always wrap lists in a `data` array with a `meta` object.

```json
{
  "data": [ { "id": "...", "companyName": "Demo Corp" } ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 57,
    "totalPages": 3
  }
}
```

### 4.3 Error

Errors always use this shape. Never return bare strings or HTML.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request body is invalid.",
    "requestId": "b3d1...",
    "details": [
      { "field": "email", "message": "must be a valid email address" }
    ]
  }
}
```

- `code` — stable machine-readable identifier.
- `message` — safe, human-readable summary; never leaks internals.
- `requestId` — the correlation id also emitted in logs.
- `details` — optional array of field-level problems (validation only).

### Error codes

| HTTP | `code` | Meaning |
|---|---|---|
| 400 | `BAD_REQUEST` | Malformed request |
| 401 | `UNAUTHENTICATED` | Missing, expired, or revoked session |
| 403 | `FORBIDDEN` | Authenticated but not permitted |
| 404 | `NOT_FOUND` | Resource does not exist or is not visible to the caller |
| 409 | `CONFLICT` | State conflict (duplicate email, duplicate resource) |
| 422 | `VALIDATION_ERROR` | Body/query/path failed schema validation |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server failure (no internal detail returned) |

---

## 5. HTTP methods and status codes

| Method | Purpose | Success status |
|---|---|---|
| `GET` | Read | `200` |
| `POST` | Create / action | `201` (created) or `200` (action) |
| `PATCH` | Partial update | `200` |
| `PUT` | Full replace (rare) | `200` |
| `DELETE` | Remove | `204` |

- `POST` that creates a resource returns **201** with the created resource.
- `POST` that performs an action (login, logout, approve) returns **200**.
- `DELETE` returns **204** with an empty body.
- Successful responses never include a `success: true` flag; the HTTP status is the signal.

---

## 6. Request flow (ADR-002)

Every request passes through the same pipeline. No module may skip a stage.

```text
HTTP request
    ↓
Request ID middleware        (attach correlation id)
    ↓
Request logging middleware   (method, path, status, duration — never bodies or secrets)
    ↓
Security middleware          (helmet, CORS, body size limits, rate limits)
    ↓
Authentication middleware    (resolve session → req.user)   [protected routes]
    ↓
Authorization middleware     (role / organization checks)   [protected routes]
    ↓
Validation middleware        (body, query, params)          [routes with input]
    ↓
Controller                   (thin — translate HTTP only)
    ↓
Service                      (business rules)
    ↓
Repository / database        (Prisma queries)
    ↓
Response
```

### Module layout

```text
modules/<feature>/
├── <feature>.routes.ts        route table + middleware wiring
├── <feature>.controller.ts    HTTP translation only
├── <feature>.service.ts       business rules
├── <feature>.repository.ts    Prisma queries
├── <feature>.schema.ts        request/response validation schemas
├── <feature>.types.ts         internal types
└── <feature>.test.ts          tests
```

Rules (from ADR-002):

- Controllers stay thin; business rules live in services.
- Database queries live in repositories or a database module.
- Every protected endpoint checks authorization.
- Every body, query parameter, and path parameter is validated.
- Errors use the common format above.
- No password, token, or secret is ever returned.

---

## 7. Validation

- Validation runs **after** authentication and authorization.
- Use one schema tool consistently (zod) and reject unknown fields.
- The same rules are mirrored in the frontend for UX, but the backend is authoritative.

Common constraints:

| Field | Rule |
|---|---|
| `email` | valid email, lowercased, unique |
| `password` | minimum 8 chars, at least one letter and one number |
| `firstName`, `lastName`, `companyName`, `contactName` | 1–100 chars, trimmed |
| `careerPath` | `FRONTEND` \| `BACKEND` \| `FULLSTACK` |
| `skills` | array of short strings, max 50 |
| UUID path params | valid UUID v4 |
| File uploads | allowed MIME types, max size (see §12) |

---

## 8. Pagination, filtering, sorting

All list endpoints accept:

| Query | Type | Default | Notes |
|---|---|---|---|
| `page` | integer ≥ 1 | `1` | 1-based |
| `pageSize` | integer 1–100 | `20` | capped server-side |
| `sort` | string | endpoint-specific | e.g. `createdAt:desc` |
| `q` | string | — | free-text where supported |
| filters | endpoint-specific | — | e.g. `status=PENDING`, `careerPath=BACKEND` |

- `pageSize` above 100 is clamped to 100, never rejected.
- List responses always include the `meta` object from §4.2.
- Advanced search (filters + sorting + pagination) is required by the Advanced search module; the exact filter set is agreed per endpoint.

---

## 9. Idempotency

- Repeating a `POST` that creates a resource must not create duplicates when the operation is semantically idempotent (e.g. submit, retry).
- Use a unique constraint or a client-supplied `Idempotency-Key` header for critical creates.
- Retries after a network failure must return the **same** result as the original call.
- Login, logout, and verification endpoints tolerate repeated calls without side effects.

---

## 10. Naming and path conventions

- Paths are **plural, lower-case, kebab-free**: `/student/projects`, `/admin/companies`.
- Sub-resources are nested only one level deep.
- Actions that are not CRUD use a verb suffix: `/auth/login`, `/auth/logout`, `/admin/companies/:id/approve`.
- Never expose internal ids that leak sequence information; we use UUIDs for this reason.
- The authenticated subject is implicit: `/student/profile`, not `/students/:id/profile`, for "my" resources. Admin routes explicitly target a resource id.

---

## 11. Security conventions

- CORS allowlist only the web origin; never `*` with credentials.
- Security headers via helmet; cookies are `httpOnly`, `Secure`, `SameSite=Lax`.
- Rate limit authentication endpoints (login, register, forgot-password) more strictly than reads.
- Never log passwords, tokens, cookies, file contents, or private messages.
- Never return stack traces; the error handler redacts them in production.
- Every endpoint that reads or writes user data enforces ownership or role scope on the server.

---

## 12. File upload conventions

- Uploads are `multipart/form-data`; only metadata is stored in the database.
- Allowed types: images (`image/png`, `image/jpeg`, `image/webp`), `application/pdf` for CVs; extend per feature.
- Maximum size: 10 MB per file (adjust per `purpose`).
- Each upload records `filename`, `mimeType`, `sizeBytes`, `checksum`, `purpose`.
- Files are stored **outside the web root**; access is always through `GET /api/v1/files/:fileId` after an authorization check.
- A file id alone never grants access: the caller must own the file or be an authorized viewer.
- Deleting a referenced file sets the profile reference to `null`; it never breaks the owning record.

---

## 13. Endpoint index (First Milestone — Accounts & Profiles)

### Health

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | none | Liveness |
| `GET` | `/health/ready` | none | Database readiness |

### Authentication

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register/student` | none | Register a student |
| `POST` | `/auth/register/company` | none | Register a company (starts `PENDING`) |
| `POST` | `/auth/login` | none | Sign in, create a session |
| `POST` | `/auth/logout` | session | Revoke the current session |
| `GET` | `/auth/me` | session | Current user + profile summary |
| `POST` | `/auth/verify-email` | none | Confirm an email token |
| `POST` | `/auth/resend-verification` | none | Re-issue a verification token |
| `POST` | `/auth/forgot-password` | none | Request a reset link |
| `POST` | `/auth/reset-password` | none | Complete a reset |
| `GET` | `/auth/oauth/:provider/start` | none | Begin OAuth (scheduled) |
| `GET` | `/auth/oauth/:provider/callback` | none | OAuth callback (scheduled) |

### Student

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/student/profile` | student | Read own profile |
| `PATCH` | `/student/profile` | student | Update own profile |
| `POST` | `/student/projects` | student | Add a project/experience |
| `PATCH` | `/student/projects/:projectId` | student | Update own project |
| `DELETE` | `/student/projects/:projectId` | student | Delete own project |

### Company

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/company/profile` | company | Read own profile |
| `PATCH` | `/company/profile` | company | Update own profile |

### Files

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/files` | session | Upload a file |
| `GET` | `/files/:fileId` | owner/viewer | Download/inspect an authorized file |
| `DELETE` | `/files/:fileId` | owner | Delete own file |

### Admin

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/admin/companies` | admin | List companies (`?status=PENDING`) |
| `POST` | `/admin/companies/:companyId/approve` | admin | Approve verification |
| `POST` | `/admin/companies/:companyId/reject` | admin | Reject verification |

> Endpoints for opportunities, labs, workspaces, submissions, AI review, chat, and analytics
> are **later milestones** and are intentionally not part of this document yet.

---

## 14. Worked examples

### Register a student

```http
POST /api/v1/auth/register/student
Content-Type: application/json

{
  "firstName": "Ada",
  "lastName": "Lovelace",
  "email": "ada@example.com",
  "password": "StrongPass123",
  "careerPath": "FULLSTACK"
}
```

```http
HTTP/1.1 201 Created

{
  "id": "0a1b...",
  "email": "ada@example.com",
  "role": "STUDENT",
  "emailVerified": false,
  "isActive": true,
  "createdAt": "2026-10-10T12:00:00.000Z"
}
```

### Validation failure

```http
HTTP/1.1 422 Unprocessable Entity

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request body is invalid.",
    "requestId": "b3d1...",
    "details": [
      { "field": "password", "message": "must contain at least one number" }
    ]
  }
}
```

### Wrong role

```http
GET /api/v1/admin/companies
Authorization: Bearer <student-session>

HTTP/1.1 403 Forbidden

{
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have access to this resource.",
    "requestId": "b3d1..."
  }
}
```

---

## 15. Change policy

- Adding an optional field to a response is non-breaking.
- Renaming or removing a field, changing a type, or changing a status code is **breaking** and requires a new version or a documented migration window.
- Contract changes must update this file and the shared types in `packages/contracts` in the same pull request.
- Chat live delivery is defined by ADR-005 (Socket.IO); its event contracts are documented separately and must perform the same authorization checks as REST.

---

> Questions or a proposed change? Open a pull request that updates this file and tag Jamal for the architecture/security review.

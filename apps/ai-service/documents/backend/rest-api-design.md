---
title: REST API Design
topic: rest-api
role: backend
license_note: Original engineering handbook material.
---

# REST API Design — A Complete Guide

> **Author's note:** This document is a self-contained reference on designing RESTful APIs for backend engineers. It covers REST constraints, resource modeling, HTTP method semantics, status codes, request/response design, versioning, authentication, pagination, filtering, error handling, idempotency, OpenAPI/Specification design, security, testing, and performance. It assumes familiarity with HTTP fundamentals but goes deep enough to be useful for designing, implementing, and operating production-grade APIs. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to REST](#1-introduction-to-rest)
2. [REST Constraints](#2-rest-constraints)
3. [Resource Modeling and URLs](#3-resource-modeling-and-urls)
4. [HTTP Method Semantics](#4-http-method-semantics)
5. [Request and Response Design](#5-request-and-response-design)
6. [HTTP Status Codes for APIs](#6-http-status-codes-for-apis)
7. [API Versioning Strategies](#7-api-versioning-strategies)
8. [Authentication and Authorization](#8-authentication-and-authorization)
9. [Pagination](#9-pagination)
10. [Filtering, Sorting, and Field Selection](#10-filtering-sorting-and-field-selection)
11. [Error Handling and Problem Details](#11-error-handling-and-problem-details)
12. [Idempotency](#12-idempotency)
13. [Hypermedia and HATEOAS](#13-hypermedia-and-hateoas)
14. [OpenAPI / API Specification Design](#14-openapi-api-specification-design)
15. [API Security Best Practices](#15-api-security-best-practices)
16. [API Testing Strategies](#16-api-testing-strategies)
17. [API Performance and Optimization](#17-api-performance-and-optimization)
18. [REST vs. Alternatives (GraphQL, gRPC, Webhooks)](#18-rest-vs-alternatives-graphql-grpc-webhooks)
19. [Practical Examples](#19-practical-examples)
20. [Questions & Answers](#20-questions--answers)
21. [Glossary](#21-glossary)
22. [Further Reading](#22-further-reading)

---

## 1. Introduction to REST

**REST** (Representational State Transfer) is an architectural style for distributed hypermedia systems, defined by Roy Fielding in his 2000 dissertation. A RESTful API uses HTTP as its application protocol and treats every piece of data as a **resource** identified by a URL.

### Core idea

Clients and servers exchange **representations** of resources (JSON, XML, HTML). The client does not manipulate server-side objects directly; it sends requests that cause the server to transition its state, and the server responds with a representation of the resulting state.

```
Client                              Server
  │                                   │
  │  GET /orders/123  (representation)│
  │─────────────────────────────────> │
  │                                   │  (fetch from DB)
  │<───────────────────────────────── │  (JSON representation)
  │  { "id":123, "status":"paid" }    │
  │                                   │
  │  PATCH /orders/123                │
  │  { "status":"shipped" }           │
  │─────────────────────────────────> │
  │                                   │  (update state)
  │<───────────────────────────────── │  200 OK + new representation
```

### REST vs. "RESTful"

- **REST** is the architectural style (a set of constraints).
- **RESTful** describes an API that adheres to those constraints.
- Many APIs called "RESTful" are actually **HTTP APIs** — they use HTTP verbs and URLs but violate REST constraints (e.g., verbs in URLs, no hypermedia, session state on the server). This is acceptable in practice; this document focuses on pragmatic RESTful design rather than dogmatic purity.

---

## 2. REST Constraints

Fielding's six constraints define what makes an API RESTful.

| Constraint | Meaning | Practical implication |
|------------|---------|----------------------|
| **Client-server** | Separation of concerns: client handles UI, server handles data/storage | UI and API can evolve independently |
| **Stateless** | Each request contains all information needed; server stores no client context between requests | Simplifies scaling; no server-side sessions |
| **Cacheable** | Responses must label themselves as cacheable or not | Clients/intermediaries can reuse responses, reducing server load |
| **Uniform interface** | Consistent way to interact with resources (resource identification, manipulation via representations, self-descriptive messages, hypermedia) | Simplifies and decouples architecture |
| **Layered system** | Client cannot tell whether it connects to the end server or an intermediary | Enables proxies, gateways, load balancers |
| **Code on demand** (optional) | Servers can extend client functionality by transferring executable code (e.g., JavaScript) | Rarely used in backend APIs |

### Uniform interface sub-constraints

1. **Resource identification in requests:** individual resources are identified in requests (e.g., URLs).
2. **Resource manipulation through representations:** clients modify resources by sending representations (e.g., JSON bodies).
3. **Self-descriptive messages:** each message includes enough information to describe how to process it (media type, headers).
4. **Hypermedia as the engine of application state (HATEOAS):** clients drive state transitions via links provided by the server.

> **Pragmatism note:** Full HATEOAS is rarely implemented. Most production APIs adopt constraints 1–5 and adopt hypermedia selectively (e.g., including `self` and related-resource links).

---

## 3. Resource Modeling and URLs

A **resource** is any conceptual entity (user, order, product, invoice). Each resource has a URL and one or more representations.

### URL design principles

- Use **nouns**, not verbs. URLs identify resources, not actions.
- Use **plural** collection names for consistency.
- Use **hierarchical** URLs for relationships.
- Use **query strings** for filtering, sorting, pagination — not for identifying resources.
- Keep URLs **stable**; avoid changing them once published.

#### Good URL design

```
✅ /v1/users                  (collection of users)
✅ /v1/users/123              (single user resource)
✅ /v1/users/123/orders       (sub-resource: orders of user 123)
✅ /v1/orders?status=open     (filtered collection)
✅ /v1/orders?sort=created_at&limit=20 (sorted, paginated)
✅ /v1/search?q=coffee        (search is a resource-like action)
```

#### Poor URL design (anti-patterns)

```
❌ /v1/getAllUsers            (verb in URL)
❌ /v1/createUser             (verb in URL)
❌ /v1/users/123/deleteOrder  (verb in URL; use DELETE on the order)
❌ /v1/runMigration           (action-oriented; not resource-based)
```

### Actions that don't fit CRUD

Some operations are actions, not resources. Two pragmatic approaches:

1. **Treat the action as a sub-resource:**
   ```
   POST /v1/orders/123/cancel
   POST /v1/invoices/456/pay
   ```
2. **Use a controller resource:**
   ```
   POST /v1/payments   (payment is itself a resource being created)
   ```

Avoid tunneling everything through POST (`/v1/updateUser`, `/v1/sendEmail`). Use the correct HTTP verb.

---

## 4. HTTP Method Semantics

### Method reference for APIs

| Method | Use | Idempotent | Safe | Request body? | Typical response |
|--------|-----|------------|------|---------------|------------------|
| **GET** | Retrieve a resource or collection | ✅ | ✅ | No | 200 + representation |
| **HEAD** | Headers only, no body | ✅ | ✅ | No | 200 + headers, no body |
| **POST** | Create a resource; submit a form; trigger an action | ❌ | ❌ | Yes | 201 + Location header |
| **PUT** | Replace an entire resource (create or update) | ✅ | ❌ | Yes | 200 or 204 |
| **PATCH** | Partially update a resource | ❌* | ❌ | Yes | 200 + updated representation |
| **DELETE** | Remove a resource | ✅ | ❌ | No | 204, 202, or 200 |
| **OPTIONS** | Describe supported communication options | ✅ | ✅ | No | 204 + Allow header |

*\*PATCH can be idempotent if implemented carefully, but the spec does not require it.*

### CRUD mapping

| Operation | HTTP method | URL | Example |
|-----------|-------------|-----|---------|
| Create | `POST` | `/v1/orders` | Create a new order |
| Read | `GET` | `/v1/orders/123` | Get order 123 |
| Read (list) | `GET` | `/v1/orders` | List orders |
| Update (full) | `PUT` | `/v1/orders/123` | Replace order 123 |
| Update (partial) | `PATCH` | `/v1/orders/123` | Change order status |
| Delete | `DELETE` | `/v1/orders/123` | Cancel order 123 |

> **Rule:** `POST` is not idempotent. A client retrying a `POST /v1/orders` may create duplicate orders. Use idempotency keys for write operations (see Section 12).

---

## 5. Request and Response Design

### Request design

A well-designed API request includes:
- Method and URL (identifies resource and action)
- Headers (content type, authorization, caching, idempotency key)
- Query parameters (filtering, pagination)
- Body (for POST/PUT/PATCH, typically JSON)

```http
PATCH /v1/users/123 HTTP/1.1
Host: api.example.com
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000

{
  "email": "alice.new@example.com"
}
```

### Response design

A well-designed API response includes:
- Status code (outcome)
- Headers (content type, cache directives, location, rate limits)
- Body (representation or error details)

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
ETag: "v3-abc123"
Cache-Control: private, max-age=60
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 998

{
  "id": 123,
  "email": "alice.new@example.com",
  "updated_at": "2024-01-15T10:30:00Z",
  "_links": {
    "self": { "href": "/v1/users/123" },
    "orders": { "href": "/v1/users/123/orders" }
  }
}
```

### Media types

Use `application/json` as the default. For API evolution, consider vendor media types:

```
application/vnd.acme.user+json; version=1.0
```

> **Caveat:** Vendor media types add complexity. Start with `application/json` and add versioning via URL path or header only when needed.

---

## 6. HTTP Status Codes for APIs

### 2xx — Success

| Code | Use in APIs |
|------|-------------|
| 200 OK | Successful GET, PUT, PATCH |
| 201 Created | Successful POST that created a resource; include `Location` header |
| 202 Accepted | Request accepted for asynchronous processing |
| 204 No Content | Successful DELETE or PUT with no body to return |

### 3xx — Redirection

| Code | Use in APIs |
|------|-------------|
| 301 Moved Permanently | Resource moved; clients should update bookmarks |
| 302 Found | Temporary redirect |
| 304 Not Modified | Conditional GET; cached copy still fresh |
| 307/308 Temporary/Permanent Redirect | Repeat request with same method |

### 4xx — Client Error

| Code | Use in APIs |
|------|-------------|
| 400 Bad Request | Malformed request or validation failure |
| 401 Unauthorized | Authentication required or failed |
| 403 Forbidden | Authenticated but not authorized |
| 404 Not Found | Resource does not exist |
| 405 Method Not Allowed | Verb not supported for this resource |
| 409 Conflict | Request conflicts with current state (duplicate, version mismatch) |
| 410 Gone | Resource permanently removed |
| 415 Unsupported Media Type | Body format not supported |
| 422 Unprocessable Entity | Well-formed but semantically invalid (business validation) |
| 429 Too Many Requests | Rate limit exceeded |
| 451 Unavailable For Legal Reasons | Blocked by legal demand |

### 5xx — Server Error

| Code | Use in APIs |
|------|-------------|
| 500 Internal Server Error | Unexpected server failure |
| 501 Not Implemented | Endpoint not implemented |
| 502 Bad Gateway | Upstream returned invalid response |
| 503 Service Unavailable | Temporary overload or maintenance |
| 504 Gateway Timeout | Upstream did not respond in time |

> **Rule:** Never return 200 with an `error` field to signal failure. Use the correct 4xx/5xx code and let clients rely on status codes.

---

## 7. API Versioning Strategies

### Why versioning

APIs evolve. Breaking changes (removing fields, changing types, renaming resources) require versioning so existing clients keep working.

### Common strategies

| Strategy | Example | Pros | Cons |
|----------|---------|------|------|
| **URL path versioning** | `/v1/users`, `/v2/users` | Explicit, simple, browser-friendly | URL clutter, version leakage into caches |
| **Header versioning** | `Accept: application/vnd.acme+json;version=1` | Clean URLs | Harder to discover, browser caching quirks |
| **Query parameter** | `/users?version=1` | Simple | Easily forgotten, cached incorrectly |
| **Media type versioning** | `application/vnd.acme.user+json;version=1` | Content negotiation | Complex client/server support |

### Recommendation

Use **URL path versioning** (`/v1/...`, `/v2/...`) for public APIs. It is explicit, easy to cache, and simple for clients to pin.

### Breaking vs. non-breaking changes

| Change | Breaking? | Action |
|--------|-----------|--------|
| Add optional field | No | Deploy directly |
| Add new endpoint | No | Deploy directly |
| Remove field | Yes | New version |
| Rename field | Yes | New version |
| Change field type | Yes | New version |
| Change status code | Yes | New version |
| Make required field optional | No* | Deploy directly (clients tolerate) |
| Make optional field required | Yes* | New version |

*\*Depends on client strictness. When in doubt, treat as breaking.*

---

## 8. Authentication and Authorization

### Authentication (who are you?)

| Method | Description | Best for |
|--------|-------------|----------|
| **API Key** | Static secret sent in header/query | Simple server-to-server integrations |
| **Basic Auth** | Base64-encoded `user:pass` in `Authorization` header | Internal tools, legacy |
| **Bearer Token (JWT/Opaque)** | Token in `Authorization: Bearer <token>` | Modern web/mobile APIs |
| **OAuth2** | Delegated authorization via authorization server | Third-party app access, SSO |
| **Session Cookie** | Session ID in cookie | Browser-based applications |

#### JWT example

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsaWNlIiwicm9sZSI6ImFkbWluIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
```

A JWT has three parts: `header.payload.signature`. The payload contains claims (sub, name, role, exp).

### Authorization (what can you do?)

| Model | Description | Best for |
|-------|-------------|----------|
| **RBAC** | Role-Based Access Control (admin, editor, viewer) | Most business applications |
| **ABAC** | Attribute-Based Access Control (user attributes, resource attributes, context) | Fine-grained, dynamic policies |
| **ReBAC** | Relationship-Based Access Control (user is owner of, member of) | Documents, folders, social graphs |

#### Middleware example (Express.js)

```javascript
const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  const auth = req.headers['authorization'];
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'missing token' });
  }
  const token = auth.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { sub, role, ... }
    next();
  } catch (err) {
    res.status(401).json({ error: 'invalid token' });
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'forbidden' });
    }
    next();
  };
}

app.get('/v1/admin/reports', authenticate, authorize('admin'), (req, res) => {
  res.json({ data: 'secret report' });
});
```

> **Best practice:** Use short-lived access tokens (5–15 minutes) and long-lived refresh tokens stored in `HttpOnly`, `Secure`, `SameSite` cookies. Rotate refresh tokens on use.

---

## 9. Pagination

Clients cannot fetch unlimited collections. Pagination bounds response size.

### Offset-based pagination

```http
GET /v1/orders?limit=20&offset=40
```

```json
{
  "data": [ ... ],
  "meta": {
    "limit": 20,
    "offset": 40,
    "total": 1500
  },
  "_links": {
    "self": { "href": "/v1/orders?limit=20&offset=40" },
    "next": { "href": "/v1/orders?limit=20&offset=60" },
    "prev": { "href": "/v1/orders?limit=20&offset=20" }
  }
}
```

| Pros | Cons |
|------|------|
| Simple to implement (SQL `LIMIT/OFFSET`) | Performance degrades at high offsets |
| Random page access possible | Inconsistent results if data changes between pages |

### Cursor-based pagination

```http
GET /v1/orders?limit=20&cursor=eyJpZCI6MTIzfQ==
```

```json
{
  "data": [ ... ],
  "meta": {
    "limit": 20,
    "cursor": "eyJpZCI6MTI0fQ=="
  },
  "_links": {
    "self": { "href": "/v1/orders?limit=20&cursor=..." },
    "next": { "href": "/v1/orders?limit=20&cursor=..." }
  }
}
```

| Pros | Cons |
|------|------|
| Stable results despite inserts/deletes | No random page access |
| Efficient (indexed seek on cursor) | More complex implementation |
| Good for infinite-scroll feeds | Cursor opaque to client |

### Recommendation

- Use **offset pagination** for admin dashboards and small/moderate datasets where users jump pages.
- Use **cursor pagination** for public feeds, mobile apps, and large datasets.
- Always cap `limit` (e.g., max 100) and provide a sensible default (e.g., 20).

---

## 10. Filtering, Sorting, and Field Selection

### Filtering

Use query parameters for filters:

```http
GET /v1/orders?status=paid&min_amount=100&from=2024-01-01&to=2024-01-31
```

For complex filters, support multiple values:

```http
GET /v1/orders?status=paid&status=shipped
```

### Sorting

```http
GET /v1/orders?sort=-created_at,amount
```

Convention: prefix with `-` for descending, no prefix for ascending. Support multiple fields separated by commas.

### Field selection (sparse fieldsets)

Let clients request only needed fields to reduce payload size:

```http
GET /v1/users/123?fields=id,name,email
```

```json
{
  "id": 123,
  "name": "Alice",
  "email": "alice@example.com"
}
```

### Best practices

- Document every filter/sort parameter in your API spec.
- Validate filter values; return `400` for unknown or malformed parameters.
- Whitelist sortable fields to prevent malicious sort injection.
- For field selection, default to returning a "summary" representation; allow `fields=*` or omitted to return full representation.

---

## 11. Error Handling and Problem Details

### Consistent error envelope

Return errors in a consistent JSON structure:

```http
HTTP/1.1 422 Unprocessable Entity
Content-Type: application/json

{
  "error": {
    "code": "validation_failed",
    "message": "One or more fields are invalid",
    "details": [
      { "field": "email", "issue": "invalid format" },
      { "field": "password", "issue": "too short (min 8)" }
    ],
    "request_id": "req_550e8400"
  }
}
```

### RFC 7807 Problem Details

Consider using `application/problem+json` (RFC 7807):

```http
HTTP/1.1 403 Forbidden
Content-Type: application/problem+json

{
  "type": "https://api.example.com/probs/insufficient-permissions",
  "title": "Insufficient permissions",
  "status": 403,
  "detail": "You do not have the 'admin' role required for this action.",
  "instance": "/v1/admin/reports"
}
```

### Error handling guidelines

- Return **one error per response** for authentication/authorization failures.
- Return **multiple field errors** for validation failures (`422`).
- Include a `request_id` for correlation with server logs.
- Never leak stack traces, database errors, or internal paths to clients.
- Log full details server-side; return sanitized messages client-side.

---

## 12. Idempotency

**Idempotency** means making the same request multiple times has the same effect as making it once. This matters for `POST` (create) requests, which are not inherently idempotent.

### Idempotency-Key pattern

```http
POST /v1/payments HTTP/1.1
Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000
Content-Type: application/json

{
  "amount": 1000,
  "currency": "USD",
  "destination": "acct_123"
}
```

Server behavior:
1. First request with key `K` → process, store result keyed by `K`, return `201`.
2. Retry with same key `K` → return stored result (`201` again), do not reprocess.
3. New request with different key → process normally.

### Implementation sketch (pseudo-code)

```
function handlePayment(request):
    key = request.headers["Idempotency-Key"]
    if cache.has(key):
        return cache.get(key)   // replay stored response
    result = processPayment(request.body)
    cache.set(key, result, ttl=24h)
    return result
```

### Where idempotency matters

| Endpoint | Idempotency needed? | Why |
|----------|---------------------|-----|
| `POST /orders` | Yes | Retries must not create duplicate orders |
| `GET /orders` | N/A | Already safe/idempotent |
| `PUT /orders/123` | Yes (by spec) | Replace is idempotent |
| `PATCH /orders/123` | Recommended | Partial updates can be retried safely |
| `DELETE /orders/123` | Yes (by spec) | Delete is idempotent |

> **Best practice:** Idempotency keys should be client-generated UUIDs. Store results with a TTL (e.g., 24 hours) so cache doesn't grow unbounded.

---

## 13. Hypermedia and HATEOAS

**HATEOAS** (Hypermedia as the Engine of Application State) means the client drives application flow by following links provided in server responses, rather than constructing URLs from documentation.

### Example response with links

```json
{
  "id": 123,
  "status": "paid",
  "_links": {
    "self": { "href": "/v1/orders/123" },
    "cancel": { "href": "/v1/orders/123/cancel", "method": "POST" },
    "customer": { "href": "/v1/customers/456" },
    "items": { "href": "/v1/orders/123/items" }
  }
}
```

The client discovers the `cancel` action dynamically from the response rather than hardcoding `/v1/orders/{id}/cancel`.

### Pragmatic adoption

Full HATEOAS is complex. Adopt it selectively:
- Always include a `self` link.
- Include links to directly related resources (customer, items).
- Include action links for state transitions (cancel, pay, refund) when the client cannot predict availability.

> **Caveat:** Many successful APIs (Stripe, GitHub) are "RESTful enough" without full HATEOAS. Prioritize consistent URLs and clear documentation over hypermedia dogma.

---

## 14. OpenAPI / API Specification Design

**OpenAPI** (formerly Swagger) is a standard for describing REST APIs. It enables code generation, documentation, and client SDKs.

### Minimal OpenAPI 3.0 example

```yaml
openapi: 3.0.3
info:
  title: Acme Orders API
  version: 1.0.0
  description: API for managing orders
servers:
  - url: https://api.example.com/v1
paths:
  /orders:
    get:
      summary: List orders
      parameters:
        - in: query
          name: limit
          schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
      responses:
        '200':
          description: A list of orders
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: array
                    items: $ref: '#/components/schemas/Order'
                  meta:
                    $ref: '#/components/schemas/Meta'
    post:
      summary: Create an order
      requestBody:
        required: true
        content:
          application/json:
            schema: $ref: '#/components/schemas/CreateOrderRequest'
      responses:
        '201':
          description: Order created
          headers:
            Location:
              schema: { type: string }
          content:
            application/json:
              schema: $ref: '#/components/schemas/Order'
components:
  schemas:
    Order:
      type: object
      properties:
        id: { type: integer }
        status: { type: string, enum: [pending, paid, shipped, cancelled] }
        total: { type: number }
    CreateOrderRequest:
      type: object
      required: [customer_id, items]
      properties:
        customer_id: { type: integer }
        items:
          type: array
          items: { type: string }
    Meta:
      type: object
      properties:
        total: { type: integer }
```

### Benefits

- Single source of truth for API contract.
- Auto-generated interactive docs (Swagger UI, Redoc).
- Client SDK generation (OpenAPI Generator).
- Request/response validation (Prism, openapi-validator).
- Contract testing (Pact, Schemathesis).

### Workflow

1. Design OpenAPI spec first (**design-first**).
2. Review with stakeholders.
3. Generate server stubs or write handlers against the spec.
4. Add schema validation middleware.
5. Publish docs.

---

## 15. API Security Best Practices

### Transport security

- **Always use HTTPS.** Terminate TLS at the load balancer or API gateway.
- Enforce HSTS: `Strict-Transport-Security: max-age=31536000; includeSubDomains`.

### Authentication

- Validate every request; unauthenticated endpoints should be explicit and intentional.
- Use short-lived tokens; rotate refresh tokens.
- Never transmit credentials in URLs.

### Authorization

- Enforce object-level authorization on every request (prevent IDOR — Insecure Direct Object Reference).
- Check that `req.user` owns the resource or has the required role before returning/modifying data.

### Input validation

- Validate all input: type, length, format, range.
- Use parameterized queries to prevent SQL injection.
- Sanitize output to prevent XSS if returning HTML.

### Rate limiting

- Limit requests per API key, user ID, or IP.
- Return `429 Too Many Requests` with `Retry-After` header.
- Use distributed counters (Redis) for multi-instance deployments.

### Security headers

```http
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Content-Security-Policy: default-src 'self'
Referrer-Policy: no-referrer
```

### Sensitive data

- Never return passwords, tokens, or secret keys in responses.
- Mask credit cards, SSNs (`****1234`).
- Hash passwords with bcrypt/argon2; never store plaintext.

### Example: IDOR vulnerability

```
❌ GET /v1/orders/123  (no ownership check → user B can read user A's order)
✅ GET /v1/orders/123  (check: order.user_id == req.user.id, or req.user.role == admin)
```

---

## 16. API Testing Strategies

### Test pyramid for APIs

```
        /\
       /  \   E2E (few, slow, full flow)
      /    \
     /      \ Integration (moderate)
    /________\ Unit (many, fast, business logic)
```

| Level | Scope | Tools | Speed |
|-------|-------|-------|-------|
| **Unit** | Individual functions/services | Jest, pytest, Go test | Fast |
| **Integration** | Endpoints + DB + auth | Supertest, httptest, RestAssured | Moderate |
| **Contract** | Request/response match OpenAPI spec | Prism, Schemathesis, Dredge | Moderate |
| **E2E** | Full user flow across services | Cypress, Playwright, k6 | Slow |

### Example: integration test (Node.js/Supertest)

```javascript
const request = require('supertest');
const app = require('../app');

describe('POST /v1/orders', () => {
  it('creates an order and returns 201', async () => {
    const res = await request(app)
      .post('/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ customer_id: 1, items: ['sku-1'] })
      .expect(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.status).toBe('pending');
    expect(res.headers.location).toContain('/v1/orders/');
  });

  it('rejects missing customer_id with 422', async () => {
    const res = await request(app)
      .post('/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [] })
      .expect(422);
    expect(res.body.error.code).toBe('validation_failed');
  });
});
```

### Contract testing

Use tools like Schemathesis to generate invalid/fuzz inputs against your OpenAPI spec:

```bash
schemathesis run http://localhost:8080/openapi.yaml
```

### What to test

- Happy path for every endpoint.
- Invalid input (400/422).
- Missing authentication (401).
- Insufficient authorization (403).
- Resource not found (404).
- Conflict/business rule violation (409).
- Rate limiting (429).
- Idempotency key replay.
- Pagination boundaries (limit=0, limit=101, negative offset).

---

## 17. API Performance and Optimization

### Response size

- Use sparse fieldsets (`fields=`) so clients request only what they need.
- Paginate collections; never return unbounded lists.
- Avoid over-fetching nested objects unless requested (`?expand=items`).

### Compression

Enable gzip/Brotli for text responses (JSON). Do not compress already-compressed content.

```http
Accept-Encoding: gzip, deflate, br
...
Content-Encoding: br
Content-Type: application/json
```

### Caching

- Use `ETag` and `Last-Modified` for conditional requests (`If-None-Match`, `If-Modified-Since` → `304`).
- Set `Cache-Control` appropriately (public/private, max-age).
- Cache read-heavy, slowly-changing resources aggressively (e.g., product catalog).
- Never cache responses containing user-specific or sensitive data (`no-store`).

### Database optimization

- Add indexes on filtered/sorted columns.
- Avoid N+1 queries: eager-load relationships (`SELECT` with `JOIN` or batch fetch).
- Use connection pooling.

### Async processing

- Offload slow work (email, reports, image processing) to background jobs.
- Return `202 Accepted` with a job URL; client polls or receives webhook.

```http
POST /v1/reports
HTTP/1.1 202 Accepted
Location: /v1/jobs/abc-123
```

---

## 18. REST vs. Alternatives (GraphQL, gRPC, Webhooks)

| Style | Protocol | Strengths | Weaknesses | Best for |
|-------|----------|-----------|------------|----------|
| **REST** | HTTP/JSON | Universal, simple, cacheable, tooling | Over/under-fetching, many round-trips | Public APIs, web/mobile backends |
| **GraphQL** | HTTP | Clients request exactly what they need | Complex caching, query depth risks, schema complexity | Flexible client requirements, mobile |
| **gRPC** | HTTP/2 + Protobuf | Fast, strongly typed, code generation, streaming | Not browser-friendly, binary format | Service-to-service (microservices) |
| **Webhooks** | HTTP callbacks | Server pushes events to clients | Client must expose public endpoint, retry handling | Event-driven integrations |

### Choosing

- **Public API for third parties:** REST (simplest, broadest tooling).
- **Mobile app with varied screens:** GraphQL (reduces round-trips and over-fetching).
- **Internal microservices:** gRPC (performance, strong typing).
- **Event notifications:** Webhooks (server-initiated).

> Many production systems use **multiple styles**: REST for public API, gRPC internally, webhooks for events.

---

## 19. Practical Examples

### 19.1 Express.js REST API (orders)

```javascript
const express = require('express');
const app = express();
app.use(express.json());

// In-memory store for demonstration
const orders = new Map();

// POST /v1/orders — create
app.post('/v1/orders', (req, res) => {
  const { customer_id, items } = req.body;
  if (!customer_id || !Array.isArray(items) || items.length === 0) {
    return res.status(422).json({
      error: { code: 'validation_failed', message: 'customer_id and non-empty items required' }
    });
  }
  const id = orders.size + 1;
  const order = { id, customer_id, items, status: 'pending', created_at: new Date().toISOString() };
  orders.set(id, order);
  res.status(201)
    .set('Location', `/v1/orders/${id}`)
    .json(order);
});

// GET /v1/orders/:id — read
app.get('/v1/orders/:id', (req, res) => {
  const order = orders.get(parseInt(req.params.id, 10));
  if (!order) return res.status(404).json({ error: { code: 'not_found', message: 'order not found' } });
  res.json(order);
});

// GET /v1/orders — list with pagination
app.get('/v1/orders', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
  const offset = parseInt(req.query.offset, 10) || 0;
  const all = Array.from(orders.values());
  const page = all.slice(offset, offset + limit);
  res.json({
    data: page,
    meta: { limit, offset, total: all.length },
    _links: {
      self: { href: `/v1/orders?limit=${limit}&offset=${offset}` },
      next: offset + limit < all.length ? { href: `/v1/orders?limit=${limit}&offset=${offset + limit}` } : null,
      prev: offset > 0 ? { href: `/v1/orders?limit=${limit}&offset=${Math.max(0, offset - limit)}` } : null
    }
  });
});

// PATCH /v1/orders/:id — partial update
app.patch('/v1/orders/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!orders.has(id)) return res.status(404).json({ error: { code: 'not_found', message: 'order not found' } });
  const order = orders.get(id);
  if (req.body.status) order.status = req.body.status;
  res.json(order);
});

// DELETE /v1/orders/:id — delete
app.delete('/v1/orders/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!orders.has(id)) return res.status(204).end(); // idempotent
  orders.delete(id);
  res.status(204).end();
});

app.listen(8080, () => console.log('API listening on :8080'));
```

### 19.2 curl session

```bash
# Create an order
curl -X POST http://localhost:8080/v1/orders \
  -H "Content-Type: application/json" \
  -d '{"customer_id":1,"items":["sku-1","sku-2"]}' \
  -i

# GET the order
curl -i http://localhost:8080/v1/orders/1

# List with pagination
curl -i "http://localhost:8080/v1/orders?limit=10&offset=0"

# Update status
curl -X PATCH http://localhost:8080/v1/orders/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"paid"}' \
  -i

# Delete (idempotent)
curl -X DELETE http://localhost:8080/v1/orders/1 -i
curl -X DELETE http://localhost:8080/v1/orders/1 -i  # 204 again
```

### 19.3 Idempotency middleware (Express)

```javascript
const idempotencyStore = new Map(); // In production: Redis with TTL

function idempotencyMiddleware(req, res, next) {
  if (req.method !== 'POST') return next();
  const key = req.headers['idempotency-key'];
  if (!key) return next();

  const cached = idempotencyStore.get(key);
  if (cached) {
    res.status(cached.status).set(cached.headers).json(cached.body);
    return;
  }

  // Intercept the response
  const originalSend = res.send;
  res.send = function (body) {
    idempotencyStore.set(key, {
      status: res.statusCode,
      headers: res.getHeaders(),
      body: typeof body === 'string' ? JSON.parse(body) : body
    });
    return originalSend.call(this, body);
  };
  next();
}

app.use(idempotencyMiddleware);
```

---

## 20. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What does REST stand for?**
**A:** REST stands for Representational State Transfer, an architectural style for distributed hypermedia systems defined by Roy Fielding.

---

**Q2. What is a resource in REST?**
**A:** A resource is any conceptual entity (user, order, product) that can be identified by a URL and manipulated through representations (JSON, XML).

---

**Q3. What is the difference between REST and an HTTP API?**
**A:** REST is a specific architectural style with constraints (stateless, uniform interface, cacheable, etc.). An HTTP API simply uses HTTP; many so-called RESTful APIs are HTTP APIs that do not fully satisfy all REST constraints.

---

**Q4. Why use nouns instead of verbs in URLs?**
**A:** URLs identify resources. Using nouns (`/orders`) aligns with HTTP verbs (`GET`, `POST`, `DELETE`) that express the action; putting verbs in URLs (`/createOrder`) mixes concerns and breaks uniform interface.

---

**Q5. What is the difference between PUT and PATCH?**
**A:** PUT replaces an entire resource (client sends the full representation). PATCH applies partial changes (client sends only fields to modify). PUT is idempotent; PATCH is not guaranteed to be.

---

**Q6. What does a 201 status code mean?**
**A:** `201 Created` means the request succeeded and a new resource was created. It is the standard response for a successful POST that creates a resource, typically with a `Location` header pointing to the new resource.

---

**Q7. What does a 404 status code mean in an API?**
**A:** `404 Not Found` means the server could not find a resource at the requested URL — either the path is wrong or the resource was deleted.

---

**Q8. What does a 429 status code mean?**
**A:** `429 Too Many Requests` means the client has exceeded a rate limit. The response usually includes a `Retry-After` header indicating when to retry.

---

**Q9. What is idempotency and why does it matter for POST?**
**A:** Idempotency means repeating a request has the same effect as making it once. `POST` is not inherently idempotent, so retries can create duplicates; idempotency keys prevent this.

---

**Q10. What is API versioning and why use URL path versioning?**
**A:** API versioning lets you introduce breaking changes without breaking existing clients. URL path versioning (`/v1/`, `/v2/`) is explicit, cache-friendly, and easy for clients to pin to a version.

---

**Q11. What is the difference between authentication and authorization?**
**A:** Authentication verifies identity (who are you?). Authorization checks permissions (what can you do?).

---

**Q12. What is an idempotency key?**
**A:** An idempotency key is a client-generated unique value (often UUID) sent in a header (e.g., `Idempotency-Key`) so the server can recognize and replay previous responses instead of reprocessing.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What are Fielding's six REST constraints?**
**A:** Client-server, stateless, cacheable, uniform interface, layered system, and code on demand (optional).

---

**Q14. What does stateless mean for an API server?**
**A:** Each request must contain all information needed to process it. The server does not store session state between requests, which simplifies horizontal scaling.

---

**Q15. What is the uniform interface constraint?**
**A:** It requires resource identification in URLs, manipulation through representations, self-descriptive messages, and hypermedia-driven state transitions — making interactions consistent and decoupled.

---

**Q16. How do you model a one-to-many relationship in URLs?**
**A:** Use hierarchical URLs: `/v1/users/123/orders` identifies orders belonging to user 123.

---

**Q17. When should you use query parameters vs. path segments?**
**A:** Path segments identify resources (`/users/123`). Query parameters filter, sort, paginate, or select fields (`?status=open&limit=20`).

---

**Q18. What is offset pagination and what is its drawback?**
**A:** Offset pagination uses `LIMIT` and `OFFSET` (e.g., `?limit=20&offset=40`). Drawback: performance degrades at high offsets and results can shift if data changes between pages.

---

**Q19. What is cursor pagination and when is it better?**
**A:** Cursor pagination uses an opaque token pointing to a starting position (e.g., `?cursor=abc`). It gives stable results despite inserts/deletes and is efficient for large datasets and infinite-scroll feeds.

---

**Q20. What is RFC 7807 Problem Details?**
**A:** RFC 7807 standardizes error responses as `application/problem+json` with fields like `type`, `title`, `status`, `detail`, and `instance` for consistent, machine-readable errors.

---

**Q21. What is an ETag and how is it used in caching?**
**A:** An ETag is an opaque validator for a resource version. Clients send it in `If-None-Match`; if unchanged, the server returns `304 Not Modified` without a body, saving bandwidth.

---

**Q22. What is sparse field selection and why use it?**
**A:** Sparse field selection lets clients request only specific fields (`?fields=id,name`), reducing payload size and improving performance, especially on mobile.

---

**Q23. What is HATEOAS and is it required?**
**A:** HATEOAS (Hypermedia as the Engine of Application State) means clients drive application flow via links in responses. It is not strictly required; many pragmatic APIs include links selectively without full HATEOAS.

---

**Q24. What is OpenAPI and what is it used for?**
**A:** OpenAPI is a standard for describing REST APIs (YAML/JSON). It enables documentation generation, client SDK generation, request/response validation, and contract testing.

---

**Q25. What is an idempotency key TTL and why set one?**
**A:** A TTL (time-to-live) limits how long an idempotency result is stored, preventing unbounded cache growth while covering the typical client retry window (e.g., 24 hours).

---

**Q26. How do you design an action that doesn't fit CRUD (e.g., cancel an order)?**
**A:** Model it as a sub-resource (`POST /v1/orders/123/cancel`) or as a new resource (`POST /v1/cancellations`). Avoid verb-heavy URLs like `/cancelOrder`.

---

**Q27. What is the difference between 400 and 422?**
**A:** `400 Bad Request` means the request is malformed (syntax error). `422 Unprocessable Entity` means the request is well-formed but semantically invalid (business validation failure).

---

**Q28. What is a Location header used for?**
**A:** `Location` indicates the URL of a newly created resource (`201 Created`) or a redirect target (`3xx`).

---

**Q29. What is rate limiting and how do you signal it to clients?**
**A:** Rate limiting caps requests per client per time window. Signal it with `429 Too Many Requests` and a `Retry-After` header.

---

**Q30. What are security headers and name three?**
**A:** Security headers instruct browsers/clients on safe behavior. Examples: `Strict-Transport-Security` (force HTTPS), `X-Content-Type-Options: nosniff` (prevent MIME sniffing), `Content-Security-Policy` (restrict content sources).

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you prevent IDOR (Insecure Direct Object Reference) in a REST API?**
**A:** On every request, verify the authenticated user owns the requested resource or has a role permitting access. Never trust the ID in the URL alone; check `resource.owner_id == user.id` or `user.is_admin`.

---

**Q32. How do you version an API without breaking existing clients?**
**A:** Introduce non-breaking changes (add optional fields, new endpoints) in the same version. Introduce breaking changes (remove fields, change types) in a new version (`/v2/`) and support `/v1/` for a deprecation period with sunset headers.

---

**Q33. What is the difference between optimistic and pessimistic concurrency in APIs?**
**A:** Optimistic concurrency uses ETags/versions (`If-Match`) and rejects updates if the resource changed. Pessimistic concurrency locks the resource during the update. REST typically uses optimistic concurrency via ETags.

---

**Q34. How do you implement conditional requests with ETags?**
**A:** Server returns an `ETag` header. Client sends `If-None-Match` on subsequent GETs; if the ETag matches, server returns `304`. For updates, client sends `If-Match`; server rejects (`412 Precondition Failed`) if the resource changed.

---

**Q35. What is the CAP theorem relevance to API design?**
**A:** In distributed API systems, you cannot simultaneously guarantee Consistency, Availability, and Partition tolerance. API designers choose trade-offs (e.g., eventual consistency for availability) and document them.

---

**Q36. How do you secure API keys?**
**A:** Transmit over HTTPS only, send in headers (not URLs), rotate periodically, scope permissions (least privilege), store hashed in the database, and monitor for abuse.

---

**Q37. What is a webhook and how does it differ from polling?**
**A:** A webhook is an HTTP callback the server makes to a client URL when an event occurs. It is server-initiated and more efficient than client polling, but the client must expose a public endpoint and handle retries.

---

**Q38. How do you handle partial failures in bulk operations (e.g., create 100 orders)?**
**A:** Return a `207 Multi-Status` with per-item results, or accept the batch and process asynchronously with a job ID. Report which items succeeded and which failed with reasons.

---

**Q39. What is content negotiation and how is it used in APIs?**
**A:** Content negotiation lets client and server agree on representation format via `Accept` and `Content-Type` headers. APIs typically use `application/json` but can support XML, CSV, etc.

---

**Q40. How do you document deprecated API endpoints?**
**A:** Add `Sunset` response header with a deprecation date, mark the endpoint as deprecated in OpenAPI (`deprecated: true`), communicate to consumers, and maintain the old version for a defined migration window.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A client retries a POST /v1/payments after a network timeout and gets charged twice. How do you prevent this?**
**A:**
1. Implement idempotency keys: require `Idempotency-Key` on payment creation.
2. On first request, process payment and store result keyed by the idempotency key.
3. On retry with the same key, return the stored result without reprocessing.
4. Set a TTL (e.g., 24h) on idempotency records.
5. Make the payment provider call itself idempotent where possible (use their idempotency key).
6. Require clients to generate keys client-side (UUIDs) and document the contract.

---

**Q42. Your API returns 500 for validation errors instead of 422. How do you fix it?**
**A:**
1. Add validation middleware before business logic runs.
2. Distinguish schema errors (malformed JSON → 400) from business validation (missing required field, invalid email → 422).
3. Return a consistent error envelope with `code`, `message`, and `details` array.
4. Ensure unhandled exceptions still return 500, but validation failures never reach that path.
5. Add tests asserting status codes for invalid inputs.

---

**Q43. You need to let mobile clients fetch only the fields they need to save bandwidth. How do you design this?**
**A:**
1. Add a `fields` query parameter: `GET /v1/users/123?fields=id,name,email`.
2. Whitelist allowed fields per resource to prevent arbitrary field access.
3. Return only requested fields (plus `id` always).
4. Default to a "summary" representation when `fields` is omitted; allow `fields=*` for full.
5. Document in OpenAPI and provide a client SDK.

---

**Q44. A third-party developer reports that your API is down, but your monitoring shows all green. What do you check?**
**A:**
1. Verify the developer is calling the correct base URL and version path (`/v1/`).
2. Check if they are hitting an edge case: rate limit (429), auth (401/403), or deprecated endpoint.
3. Inspect access logs for their IP/API key to see actual status codes returned.
4. Check DNS/TLS and CORS if calling from a browser.
5. Reproduce with `curl` from a different network; compare request headers they send vs. expected.

---

**Q45. You need to support both REST and GraphQL for the same data. How do you avoid duplicating business logic?**
**A:**
1. Extract business logic into a service layer used by both REST controllers and GraphQL resolvers.
2. Keep transport concerns (validation, auth, pagination) at the edge; business rules live in services.
3. Use the same data access layer (ORM/queries) for both.
4. Expose a subset via GraphQL and a broader set via REST, as appropriate.
5. Consider GraphQL as a facade over the REST API or shared services.

---

## 21. Glossary

| Term | Meaning |
|------|---------|
| **API** | Application Programming Interface — a contract for software components to communicate. |
| **CRUD** | Create, Read, Update, Delete — the four basic data operations. |
| **ETag** | Opaque validator for cached resource validation. |
| **HATEOAS** | Hypermedia as the Engine of Application State — clients follow links in responses. |
| **Idempotency** | Same result whether a request is made once or multiple times. |
| **OpenAPI** | Standard specification for describing REST APIs. |
| **Pagination** | Splitting large result sets into pages (offset or cursor based). |
| **Rate limiting** | Capping requests per client per time window. |
| **REST** | Representational State Transfer — architectural style for web APIs. |
| **Resource** | Any entity identifiable by a URL (user, order, product). |
| **Stateless** | Server stores no client context between requests. |
| **Webhook** | Server-initiated HTTP callback to a client URL on an event. |

---

## 22. Further Reading

- *RESTful Web APIs* — Leonard Richardson, Mike Amundsen, Sam Ruby
- *Designing Web APIs* — Brenda Jin, Saurabh Sahni, Amiram Sahni
- *Undisturbed REST* — Mike Stowe
- [Fielding's Dissertation — Architectural Styles and the Design of Network-based Software Architectures](https://www.ics.uci.edu/~fielding/pubs/dissertation/top.htm)
- [RFC 7230–7235 — HTTP/1.1](https://tools.ietf.org/html/rfc7230)
- [RFC 7807 — Problem Details for HTTP APIs](https://tools.ietf.org/html/rfc7807)
- [OpenAPI Specification](https://spec.openapis.org/)
- [JSON:API](https://jsonapi.org/)
- [Microsoft REST API Guidelines](https://github.com/microsoft/api-guidelines)
- [Google API Design Guide](https://cloud.google.com/apis/design)

---

### ✅ Summary

> **REST API design** centers on resources identified by URLs, manipulated via standard HTTP methods, and represented in formats like JSON. Pragmatic REST emphasizes consistent URLs, correct status codes (2xx/4xx/5xx), idempotent writes via idempotency keys, pagination for collections, validation, and security (HTTPS, auth, authorization on every request). Version via URL paths, document with OpenAPI, test across the pyramid, and optimize with caching, compression, and sparse fieldsets. Choose REST for public APIs, GraphQL for flexible clients, gRPC for internal services, and webhooks for events.

*End of document.*

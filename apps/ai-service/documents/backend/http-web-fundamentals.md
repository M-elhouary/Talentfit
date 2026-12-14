---
title: HTTP & Web Fundamentals for Backend
topic: http-web
role: backend
license_note: Original engineering handbook material.
---

# HTTP & Web Fundamentals for Backend — A Complete Guide

> **Author's note:** This document is a self-contained reference on HTTP and web fundamentals for backend engineers. It covers the HTTP protocol, methods, status codes, headers, cookies, sessions, caching, HTTPS/TLS, WebSockets, REST principles, and common backend patterns. It assumes no prior web protocol knowledge but goes deep enough to be useful for designing, debugging, and operating production backend services. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to the Web and HTTP](#1-introduction-to-the-web-and-http)
2. [HTTP Protocol Basics](#2-http-protocol-basics)
3. [HTTP Methods](#3-http-methods)
4. [HTTP Status Codes](#4-http-status-codes)
5. [HTTP Headers](#5-http-headers)
6. [The HTTP Request/Response Lifecycle](#6-the-http-request-response-lifecycle)
7. [Cookies and Sessions](#7-cookies-and-sessions)
8. [HTTPS and TLS](#8-https-and-tls)
9. [HTTP Caching](#9-http-caching)
10. [Content Negotiation](#10-content-negotiation)
11. [REST Principles and Resource Modeling](#11-rest-principles-and-resource-modeling)
12. [WebSockets and Server-Sent Events](#12-websockets-and-server-sent-events)
13. [Common Backend Web Patterns](#13-common-backend-web-patterns)
14. [Debugging HTTP with CLI Tools](#14-debugging-http-with-cli-tools)
15. [HTTP Performance and Optimization](#15-http-performance-and-optimization)
16. [Security Headers and Common Vulnerabilities](#16-security-headers-and-common-vulnerabilities)
17. [HTTP/2 and HTTP/3](#17-http2-and-http3)
18. [Practical Examples](#18-practical-examples)
19. [Questions & Answers](#19-questions--answers)
20. [Glossary](#20-glossary)
21. [Further Reading](#21-further-reading)

---

## 1. Introduction to the Web and HTTP

**HTTP** (Hypertext Transfer Protocol) is the application-layer protocol that powers the web. It defines how clients (browsers, mobile apps, backend services) communicate with servers over a network.

### Client–server model

```
Client                              Server
  │                                   │
  │─── HTTP Request ─────────────────>│
  │                                   │  (process request)
  │<─── HTTP Response ────────────────│
  │                                   │
```

HTTP is:
- **Stateless:** each request is independent; the server does not inherently remember previous requests from the same client.
- **Text-based:** original HTTP/1.x messages are human-readable text.
- **Request–response:** the client always initiates; the server never pushes unsolicited messages in basic HTTP.

### Why backend engineers need HTTP

Every backend service that exposes an API speaks HTTP (or a protocol built on it). Understanding HTTP deeply means you can:
- Design intuitive, correct APIs.
- Debug failed requests using status codes and headers.
- Optimize performance via caching and compression.
- Secure services with TLS and security headers.
- Choose the right protocol (HTTP/1.1, HTTP/2, HTTP/3, WebSocket, gRPC) for the use case.

---

## 2. HTTP Protocol Basics

### URL structure

```
https://api.example.com:443/v1/users/123?active=true#section
│        │         │      │    │          │         │
scheme   host     port   path  query     fragment
                  │
              default 443 (https) / 80 (http)
```

| Component | Description | Example |
|-----------|-------------|---------|
| **Scheme** | Protocol used | `https`, `http` |
| **Host** | Server domain or IP | `api.example.com` |
| **Port** | TCP port (default: 80/http, 443/https) | `443` |
| **Path** | Resource location on server | `/v1/users/123` |
| **Query** | Key-value parameters | `?active=true&page=2` |
| **Fragment** | Client-side anchor (never sent to server) | `#section` |

### HTTP message structure

An HTTP message (request or response) consists of:

1. **Start line** — request line or status line
2. **Headers** — `Name: Value` pairs, terminated by a blank line
3. **Optional body** — payload after the blank line

#### HTTP request example

```http
GET /v1/users/123 HTTP/1.1
Host: api.example.com
Accept: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
User-Agent: backend-client/1.0
```

#### HTTP response example

```http
HTTP/1.1 200 OK
Content-Type: application/json
Content-Length: 87
Cache-Control: max-age=60
ETag: "abc123"

{"id":123,"name":"Alice","active":true}
```

---

## 3. HTTP Methods

HTTP methods (verbs) indicate the desired action on a resource.

### Safe vs. idempotent

| Property | Meaning |
|----------|---------|
| **Safe** | Does not change server state (read-only) |
| **Idempotent** | Making the same request multiple times has the same effect as making it once |

### Method reference

| Method | Safe | Idempotent | Typical use | Request body? |
|--------|------|-----------|-------------|---------------|
| **GET** | ✅ | ✅ | Retrieve a resource or collection | No |
| **HEAD** | ✅ | ✅ | Get headers only, no body | No |
| **POST** | ❌ | ❌ | Create a resource; submit data; trigger action | Yes |
| **PUT** | ❌ | ✅ | Replace an entire resource (create or update) | Yes |
| **PATCH** | ❌ | ❌* | Partial update of a resource | Yes |
| **DELETE** | ❌ | ✅ | Remove a resource | No |
| **OPTIONS** | ✅ | ✅ | Describe supported methods for a resource | No |
| **TRACE** | ✅ | ✅ | Echo request back (diagnostic) | No |

*\*PATCH can be idempotent if implemented carefully, but the spec does not require it.*

### When to use each method

- **GET `/users`** — list all users (safe, cacheable).
- **GET `/users/123`** — retrieve one user (safe, cacheable).
- **POST `/users`** — create a new user; server assigns the ID (not safe, not idempotent — repeated calls create multiple users).
- **PUT `/users/123`** — replace user 123 entirely; client knows the ID (idempotent).
- **PATCH `/users/123`** — update only the email field of user 123 (partial update).
- **DELETE `/users/123`** — remove user 123 (idempotent: deleting an already-deleted user still results in absence).
- **HEAD `/users/123`** — check if user exists without downloading the body.

> **Anti-pattern:** Using POST for everything (e.g., `POST /updateUser`, `POST /deleteUser`). Use the correct verb so caches, proxies, and clients can reason about semantics.

---

## 4. HTTP Status Codes

Status codes are grouped by the first digit.

### 1xx — Informational

| Code | Meaning | When backend returns it |
|------|---------|------------------------|
| 100 Continue | Client should continue sending the body | Large uploads, after `Expect: 100-continue` |
| 101 Switching Protocols | Server agrees to change protocol | Upgrading to WebSocket |

### 2xx — Success

| Code | Meaning | When backend returns it |
|------|---------|------------------------|
| 200 OK | Request succeeded | GET, PUT, PATCH successful |
| 201 Created | Resource created | POST successful creation |
| 202 Accepted | Request accepted, processing later | Async job queued |
| 204 No Content | Success, no body to return | DELETE successful; successful PUT with no content |
| 206 Partial Content | Range request satisfied | Resumable downloads, video streaming |

### 3xx — Redirection

| Code | Meaning | When backend returns it |
|------|---------|------------------------|
| 301 Moved Permanently | Resource moved permanently; update bookmarks | Domain migration |
| 302 Found | Temporary redirect | Temporary maintenance page |
| 304 Not Modified | Cached copy is still fresh | Conditional GET with `If-None-Match` |
| 307 Temporary Redirect | Repeat request with same method | Temporary relocation, preserve POST |
| 308 Permanent Redirect | Permanent, preserve method | Like 301 but preserves method and body |

### 4xx — Client Error

| Code | Meaning | When backend returns it |
|------|---------|------------------------|
| 400 Bad Request | Malformed request | Validation error, missing required field |
| 401 Unauthorized | Authentication required | Missing or invalid auth token |
| 403 Forbidden | Authenticated but not allowed | User lacks permission for resource |
| 404 Not Found | Resource does not exist | Wrong ID, deleted resource |
| 405 Method Not Allowed | Verb not supported for resource | POST to a GET-only endpoint |
| 409 Conflict | Request conflicts with current state | Duplicate email, version mismatch |
| 422 Unprocessable Entity | Semantic error | Validation failed despite well-formed request |
| 429 Too Many Requests | Rate limit exceeded | Client sent too many requests |
| 451 Unavailable For Legal Reasons | Blocked by legal demand | Court order, censorship |

### 5xx — Server Error

| Code | Meaning | When backend returns it |
|------|---------|------------------------|
| 500 Internal Server Error | Unexpected server bug | Unhandled exception |
| 501 Not Implemented | Server does not support functionality | Unimplemented endpoint |
| 502 Bad Gateway | Upstream server returned invalid response | Load balancer talking to unhealthy backend |
| 503 Service Unavailable | Server temporarily overloaded or down | Maintenance mode, circuit breaker open |
| 504 Gateway Timeout | Upstream did not respond in time | Slow downstream service |

> **Rule:** Never return 500 for client mistakes (validation errors belong in 4xx). Never return 200 with an `error` field in the body to indicate failure — use the correct status code.

---

## 5. HTTP Headers

Headers carry metadata about the request, response, or payload.

### Common request headers

| Header | Purpose | Example |
|--------|---------|---------|
| `Host` | Target host and port | `api.example.com:443` |
| `User-Agent` | Client software identity | `curl/8.0`, `Mozilla/5.0...` |
| `Accept` | Media types client can handle | `application/json` |
| `Content-Type` | Media type of request body | `application/json` |
| `Authorization` | Client credentials | `Bearer <token>` |
| `Accept-Encoding` | Compression algorithms supported | `gzip, deflate, br` |
| `If-None-Match` | Conditional request via ETag | `"abc123"` |
| `If-Modified-Since` | Conditional request via date | `Wed, 21 Oct 2015 07:28:00 GMT` |
| `Referer` | Page that linked to the resource | `https://example.com/page` |

### Common response headers

| Header | Purpose | Example |
|--------|---------|---------|
| `Content-Type` | Media type of response body | `application/json; charset=utf-8` |
| `Content-Length` | Body size in bytes | `1234` |
| `Content-Encoding` | Compression applied | `gzip` |
| `Cache-Control` | Caching directives | `max-age=3600, private` |
| `ETag` | Opaque validator for cached copy | `"v1.4"` |
| `Last-Modified` | Resource last changed date | `Wed, 21 Oct 2015 07:28:00 GMT` |
| `Location` | Redirect target URL | `https://example.com/new` |
| `Set-Cookie` | Cookie to store on client | `session=abc; HttpOnly; Secure` |
| `WWW-Authenticate` | Authentication challenge | `Bearer realm="api"` |

### Custom headers

Custom headers traditionally use the `X-` prefix (e.g., `X-Custom-Header`). This convention is now deprecated ([RFC 6648](https://tools.ietf.org/html/rfc6648)); use descriptive names without `X-` for new headers.

---

## 6. The HTTP Request/Response Lifecycle

### Step-by-step

```
1. DNS resolution       host → IP address
2. TCP connection       client opens TCP socket to server:port
3. TLS handshake        (HTTPS only) establish encrypted channel
4. HTTP request         client sends method + path + headers + body
5. Server processing    backend parses request, applies logic, queries DB
6. HTTP response        server sends status + headers + body
7. TCP close/keep-alive connection closed or reused for next request
```

```
Timeline:
Client                                              Server
  │                                                     │
  │── DNS query ───────────────────────────────────────>│  (or local cache)
  │<── DNS response ─────────────────────────────────── │
  │── TCP SYN ─────────────────────────────────────────>│
  │<── TCP SYN-ACK ──────────────────────────────────── │
  │── TCP ACK ─────────────────────────────────────────>│  (connection established)
  │── TLS ClientHello ─────────────────────────────────>│  (HTTPS)
  │<── TLS ServerHello + Cert ──────────────────────── │
  │── TLS Finished ────────────────────────────────────>│  (encrypted tunnel ready)
  │── GET /users/123 HTTP/1.1 ─────────────────────────>│
  │                                                     │  (app logic, DB query)
  │<── HTTP/1.1 200 OK + JSON body ──────────────────── │
  │── TCP FIN ─────────────────────────────────────────>│  (or keep-alive)
```

### Keep-alive and connection reuse

HTTP/1.1 defaults to persistent connections (`Connection: keep-alive`). The TCP connection stays open after a response, allowing the client to send more requests without repeating DNS, TCP, and TLS handshakes. Backends should tune `keep-alive` timeouts and maximum requests per connection.

### Pipelining (HTTP/1.1)

HTTP pipelining lets a client send multiple requests on one connection without waiting for responses. It is rarely enabled due to head-of-line blocking and poor proxy support. HTTP/2 solves this properly via multiplexing.

---

## 7. Cookies and Sessions

Because HTTP is stateless, backends use cookies and sessions to recognize returning clients.

### Cookies

A cookie is a small piece of data the server asks the browser to store and send back on subsequent requests.

**Setting a cookie:**

```http
Set-Cookie: session_id=abc123; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600
```

| Attribute | Meaning |
|-----------|---------|
| `Path` | URL path for which the cookie is valid |
| `Domain` | Domain scope (defaults to current host) |
| `HttpOnly` | JavaScript cannot read the cookie (prevents XSS theft) |
| `Secure` | Cookie only sent over HTTPS |
| `SameSite` | `Strict`, `Lax`, or `None` — controls cross-site cookie sending (CSRF protection) |
| `Max-Age` | Lifetime in seconds (session cookie if omitted) |

**Sending a cookie back:**

```http
Cookie: session_id=abc123; theme=dark
```

### Sessions

A session is server-side state associated with a client, usually keyed by a session ID stored in a cookie.

**Typical session flow:**

1. Client logs in → backend validates credentials → backend creates session record (in DB or Redis) → backend sets `Set-Cookie: session_id=<id>`.
2. Client sends `Cookie: session_id=<id>` on each request → backend looks up session → backend knows the authenticated user.

**Stateless alternative (JWT):** The backend issues a signed token instead of server-side session storage. The client sends it in `Authorization: Bearer <token>`. No server lookup needed, but revocation is harder.

> **Recommendation:** Use `HttpOnly`, `Secure`, `SameSite=Lax` cookies for session IDs. For APIs consumed by mobile or SPA clients, consider `Authorization: Bearer` with short-lived JWTs and refresh tokens.

---

## 8. HTTPS and TLS

**HTTPS** is HTTP over TLS (Transport Layer Security). It encrypts the connection and authenticates the server.

### Why HTTPS matters

- **Confidentiality:** eavesdroppers cannot read passwords, cookies, or request bodies.
- **Integrity:** attackers cannot modify traffic in transit.
- **Authentication:** clients verify they are talking to the real server (via certificate).
- **Browser requirements:** modern browsers mark HTTP sites as "Not Secure" and restrict features (geolocation, service workers, etc.) on non-HTTPS origins.

### TLS handshake (simplified)

```
Client                                              Server
  │                                                     │
  │── ClientHello (cipher suites, versions) ───────────>│
  │<── ServerHello + Certificate ────────────────────── │
  │<── ServerKeyExchange (optional) ─────────────────── │
  │<── ServerHelloDone ──────────────────────────────── │
  │── ClientKeyExchange ───────────────────────────────>│
  │── ChangeCipherSpec + Finished ─────────────────────>│
  │<── ChangeCipherSpec + Finished ──────────────────── │
  │                                                     │  (encrypted application data flows)
```

### Certificates and CAs

- A **certificate** binds a public key to an identity (domain name).
- A **CA** (Certificate Authority) signs certificates after verifying identity.
- Clients trust a set of root CAs built into the OS or browser.
- **Self-signed certificates** are not trusted by default; use them only for internal dev environments.

### Obtaining certificates

```bash
# Let's Encrypt via certbot (free, automated)
sudo certbot certonly --standalone -d api.example.com

# The certificate and key are typically placed at:
# /etc/letsencrypt/live/api.example.com/fullchain.pem
# /etc/letsencrypt/live/api.example.com/privkey.pem
```

### TLS termination options

| Approach | Where TLS ends | Pros | Cons |
|----------|---------------|------|------|
| **Edge termination** (load balancer / CDN) | Load balancer | Simple, centralized cert management | Traffic between LB and backend is unencrypted (use internal TLS for sensitive data) |
| **Passthrough** | Backend server | End-to-end encryption | LB cannot inspect or route based on HTTP content |
| **Re-encryption** | LB decrypts, re-encrypts to backend | Best security; LB can route | Higher CPU cost |

---

## 9. HTTP Caching

Caching reduces latency and backend load by storing responses closer to the client.

### Cache locations

```
Browser cache  →  CDN edge  →  Reverse proxy (Varnish/Nginx)  →  Backend
  (client)          (ISP/edge)       (in front of your service)
```

### Cache-Control directives

| Directive | Meaning |
|-----------|---------|
| `max-age=N` | Response is fresh for N seconds |
| `public` | May be cached by any cache (CDN, browser) |
| `private` | May be cached only by the browser (not shared caches) |
| `no-cache` | Must revalidate with server before use |
| `no-store` | Never store the response (sensitive data) |
| `must-revalidate` | Must not use stale responses under any circumstance |

### Validation headers

| Header | Purpose |
|--------|---------|
| `ETag` | Opaque version identifier (`"v1.4"`) |
| `Last-Modified` | Date the resource changed |
| `If-None-Match` | Client sends ETag to check freshness → 304 if unchanged |
| `If-Modified-Since` | Client sends date → 304 if unchanged |

### Conditional GET flow

```
Client: GET /users/123
        If-None-Match: "v1.4"

Server: (checks if ETag matches current version)
        → If match: 304 Not Modified (no body)
        → If changed: 200 OK + new body + new ETag
```

### Caching best practices

- Cache **GET** responses; never cache POST/PUT/PATCH/DELETE by default.
- Use `Cache-Control: no-store` for responses containing PII, auth tokens, or financial data.
- Set appropriate `max-age` — static assets can be cached for months; API responses usually seconds to minutes.
- Use ETags or `Last-Modified` for efficient revalidation rather than re-downloading.
- Beware of **cache stampede**: when a popular cache entry expires, thousands of requests hit the backend simultaneously. Mitigate with short stale-while-revalidate windows or request collapsing.

---

## 10. Content Negotiation

Content negotiation lets client and server agree on the representation format.

### Server-driven negotiation (headers)

| Header | Purpose | Example values |
|--------|---------|----------------|
| `Accept` | Desired response media type | `application/json`, `text/html`, `application/xml` |
| `Accept-Language` | Preferred language | `en-US, en;q=0.5` |
| `Accept-Encoding` | Compression | `gzip, br` |
| `Accept-Charset` | Character set | `utf-8` |

**Quality values (`q`)** express preference weight (1.0 = highest, 0 = unacceptable):

```
Accept: application/json; q=1.0, text/html; q=0.5, */*; q=0.1
```

### Proactive vs. agent-driven negotiation

- **Proactive:** server chooses based on request headers (simpler, but server might guess wrong).
- **Agent-driven:** server lists options (e.g., 300 Multiple Choices), client picks (rarely used).

### Backend implementation

```python
# Pseudocode: choose response format based on Accept header
accept = request.headers.get("Accept", "application/json")

if "application/json" in accept:
    return json.dumps(data), 200, {"Content-Type": "application/json"}
elif "text/html" in accept:
    return render_template("users.html", data), 200, {"Content-Type": "text/html"}
else:
    return {"error": "Unsupported format"}, 406
```

---

## 11. REST Principles and Resource Modeling

**REST** (Representational State Transfer) is an architectural style for networked applications. It constrains how resources are identified and manipulated.

### REST constraints

| Constraint | Meaning |
|------------|---------|
| **Client-server** | Separation of concerns; client handles UI, server handles data |
| **Stateless** | Each request contains all info needed; no server-side session |
| **Cacheable** | Responses label themselves as cacheable or not |
| **Uniform interface** | Consistent way to interact with resources (URLs, verbs, headers) |
| **Layered system** | Client doesn't know if it's talking to the end server or an intermediary |
| **Code on demand** (optional) | Server can send executable code (e.g., JavaScript) |

### Resource modeling

A **resource** is any conceptual entity (user, order, product). Each resource has a **URL** and one or more **representations** (JSON, HTML, XML).

#### Good URL design

```
✅ /v1/users                  (collection)
✅ /v1/users/123              (single resource)
✅ /v1/users/123/orders       (sub-resource)
✅ /v1/orders?status=open     (filtering via query string)
✅ /v1/users?sort=name&limit=20 (sorting and pagination)

❌ /v1/getAllUsers           (verb in URL — not RESTful)
❌ /v1/createUser            (verb in URL)
❌ /v1/users/123/delete      (verb in URL; use DELETE on /users/123)
```

### Resource relationships

```json
{
  "id": 123,
  "name": "Alice",
  "orders": {
    "href": "/v1/users/123/orders"
  },
  "_links": {
    "self": { "href": "/v1/users/123" },
    "orders": { "href": "/v1/users/123/orders" }
  }
}
```

> **HATEOAS:** The client drives application state by following links provided by the server. Full HATEOAS is rare in practice; pragmatic APIs include a few key links (`self`, related collections) without full hypermedia.

### Idempotency keys

For POST operations that create resources, support idempotency keys so retries don't create duplicates:

```http
POST /v1/payments
Idempotency-Key: unique-client-generated-uuid-1234
```

If the same key is used twice, return the original response instead of creating a duplicate.

---

## 12. WebSockets and Server-Sent Events

HTTP is request–response. For server-initiated updates, use WebSockets or SSE.

### WebSocket

Full-duplex, persistent connection over TCP. Starts as an HTTP upgrade request.

```
Client: GET /chat HTTP/1.1
        Upgrade: websocket
        Connection: Upgrade
        Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==

Server: HTTP/1.1 101 Switching Protocols
        Upgrade: websocket
        Connection: Upgrade
        Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

- **Use case:** chat, multiplayer games, collaborative editing, live dashboards.
- **Trade-off:** stateful connections consume server memory; harder to scale behind load balancers (need sticky sessions or pub/sub backend like Redis).

### Server-Sent Events (SSE)

One-way: server → client over a normal HTTP connection with `text/event-stream`.

```http
GET /events HTTP/1.1
Accept: text/event-stream

HTTP/1.1 200 OK
Content-Type: text/event-stream
Cache-Control: no-cache

data: {"message": "hello"}

data: {"message": "world"}

```

- **Use case:** stock tickers, notifications, live logs.
- **Trade-off:** unidirectional only; client reconnects automatically on drop; limited by HTTP connection count per domain (less relevant with HTTP/2).

### Choosing between them

| Scenario | Recommendation |
|----------|---------------|
| Bidirectional, low-latency | WebSocket |
| Server pushes updates to client | SSE (simpler, works over HTTP/1.1) |
| Infrequent client polling | HTTP long polling or standard polling |
| Many concurrent connections | WebSocket or SSE with connection pooling |

---

## 13. Common Backend Web Patterns

### Reverse proxy

```
Client ───> [Nginx / Envoy / Cloudflare] ───> Backend Pool
                         (TLS, rate limiting, routing, load balancing)
```

Responsibilities: TLS termination, compression, rate limiting, routing by path/host, health checks, buffering slow clients.

### API Gateway

A reverse proxy with additional concerns: authentication, request transformation, response aggregation, protocol translation (HTTP ↔ gRPC), billing/quota.

### Load balancing

| Algorithm | Description |
|-----------|-------------|
| Round robin | Distribute sequentially |
| Least connections | Send to server with fewest active connections |
| IP hash | Same client IP → same backend (session affinity) |
| Weighted | Assign capacity weights to backends |

### Health checks

Backends expose an endpoint (e.g., `/health` or `/ready`) that returns 200 when healthy. Load balancers stop sending traffic to failing instances.

```http
GET /health HTTP/1.1
Host: api.example.com

HTTP/1.1 200 OK
Content-Type: application/json

{"status":"healthy","db":"up","redis":"up"}
```

### Circuit breaker

When a downstream dependency is failing, stop calling it temporarily to avoid cascading failure. After a cooldown, try again ("half-open") to see if it recovered.

### Rate limiting

Limit requests per client (by IP, API key, or user ID) to prevent abuse. Return `429 Too Many Requests` with `Retry-After` header when exceeded.

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 60
Content-Type: application/json

{"error":"rate limit exceeded","retry_after":60}
```

---

## 14. Debugging HTTP with CLI Tools

### curl

```bash
# Basic GET with headers
curl -i https://api.example.com/v1/users/123

# POST with JSON body
curl -X POST https://api.example.com/v1/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Alice","email":"alice@example.com"}'

# View response headers only
curl -I https://api.example.com/v1/users/123

# Follow redirects
curl -L https://example.com

# Limit time
curl --max-time 10 https://api.example.com/v1/users/123

# Send cookies
curl -b "session=abc123" https://api.example.com/v1/profile

# Verbose (see TLS handshake, headers)
curl -v https://api.example.com/v1/users/123
```

### httpie (user-friendly alternative to curl)

```bash
http https://api.example.com/v1/users/123
http POST https://api.example.com/v1/users name=Alice email=alice@example.com
```

### openssl (TLS debugging)

```bash
# Check certificate
openssl s_client -connect api.example.com:443 -servername api.example.com

# Check certificate expiry
echo | openssl s_client -connect api.example.com:443 2>/dev/null | openssl x509 -noout -dates
```

### ngrep / tcpdump (packet-level)

```bash
# View HTTP traffic on port 443 (won't decrypt TLS without keys)
sudo tcpdump -i any port 443 -s 0 -w capture.pcap
```

---

## 15. HTTP Performance and Optimization

### Compression

Enable `Accept-Encoding: gzip, deflate, br` and respond with `Content-Encoding`. Brotli (`br`) typically compresses better than gzip.

```http
Accept-Encoding: gzip, deflate, br
...
Content-Encoding: br
Content-Type: application/json
```

- **Do not compress** already-compressed content (images, videos, PDFs) — it wastes CPU and can increase size.
- Compress text: JSON, HTML, CSS, JavaScript, XML.

### Keep-alive / connection pooling

Backend clients should reuse HTTP connections (connection pools) to avoid repeated TCP/TLS handshakes. Most language HTTP clients support this by default.

### Response size

- Return only needed fields (sparse fieldsets): `GET /users?fields=id,name`
- Use pagination for collections: `GET /users?limit=50&offset=0` or cursor-based.
- Avoid over-fetching nested objects unless requested.

### Persistent connections and timeouts

| Timeout | Recommended value | Purpose |
|---------|-------------------|---------|
| Connect timeout | 5–10 s | Time to establish TCP |
| TLS timeout | 5–10 s | Time to complete handshake |
| Read timeout | 10–30 s | Time to receive first byte / between bytes |
| Overall request timeout | 30–60 s | Maximum total request time |

---

## 16. Security Headers and Common Vulnerabilities

### Security headers

| Header | Purpose | Example |
|--------|---------|---------|
| `Strict-Transport-Security` | Force HTTPS | `max-age=31536000; includeSubDomains` |
| `X-Content-Type-Options` | Prevent MIME sniffing | `nosniff` |
| `X-Frame-Options` | Prevent clickjacking | `DENY` or `SAMEORIGIN` |
| `Content-Security-Policy` | Restrict script sources | `default-src 'self'` |
| `Referrer-Policy` | Control referrer info | `no-referrer`, `strict-origin` |
| `Permissions-Policy` | Control browser features | `geolocation=()`, `camera=()` |
| `X-XSS-Protection` | Legacy XSS filter | `1; mode=block` (deprecated, use CSP instead) |

### Common vulnerabilities

| Vulnerability | Cause | Defense |
|--------------|-------|---------|
| **SQL Injection** | Unsanitized user input in SQL queries | Parameterized queries / ORM |
| **XSS** | Unescaped user output in HTML | Context-aware escaping, CSP |
| **CSRF** | Browser sends cookies automatically on cross-site requests | `SameSite` cookies, CSRF tokens, `Origin` checks |
| **IDOR** | Direct object reference without authorization check | Check ownership on every request |
| **Authentication bypass** | Missing auth on internal endpoints | Centralized auth middleware |
| **Sensitive data exposure** | Returning too much data, logging secrets | Field-level filtering, avoid logging tokens |

### Example: secure response headers (Nginx)

```nginx
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
add_header Content-Security-Policy "default-src 'self'" always;
add_header Referrer-Policy "no-referrer" always;
```

---

## 17. HTTP/2 and HTTP/3

### HTTP/2

Key improvements over HTTP/1.1:
- **Multiplexing:** multiple requests/responses over one TCP connection (no head-of-line blocking at HTTP level).
- **Header compression:** HPACK reduces header overhead.
- **Server push:** server can proactively send resources (deprecated in practice, rarely used).
- **Binary framing:** more efficient than text.

HTTP/2 requires HTTPS in practice (all major browsers enforce it).

### HTTP/3

Built on **QUIC** (UDP-based) instead of TCP.
- Eliminates head-of-line blocking at the transport layer (lost packet doesn't stall all streams).
- Faster connection establishment (0-RTT for returning clients).
- Connection migration (IP changes don't drop the connection).

### Backend implications

| Protocol | When to use |
|----------|-------------|
| HTTP/1.1 | Simple services, internal APIs, compatibility |
| HTTP/2 | Browser-facing APIs, many small resources, multiplexing helps |
| HTTP/3 | High-latency/mobile networks, real-time apps |
| gRPC (HTTP/2) | Service-to-service communication, strict schemas |
| WebSocket | Bidirectional real-time |

Most backends terminate HTTP/2 at the load balancer and speak HTTP/1.1 to the application, or support HTTP/2 natively (e.g., Go's `net/http`, Node.js `http2`).

---

## 18. Practical Examples

### 18.1 Simple HTTP server (Go)

```go
package main

import (
    "encoding/json"
    "log"
    "net/http"
    "time"
)

type User struct {
    ID    int    `json:"id"`
    Name  string `json:"name"`
    Email string `json:"email"`
}

var users = map[int]User{
    1: {ID: 1, Name: "Alice", Email: "alice@example.com"},
    2: {ID: 2, Name: "Bob",   Email: "bob@example.com"},
}

func loggingMiddleware(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        start := time.Now()
        next.ServeHTTP(w, r)
        log.Printf("%s %s %s", r.Method, r.URL.Path, time.Since(start))
    })
}

func usersHandler(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "application/json")
    w.Header().Set("Cache-Control", "max-age=60")

    switch r.Method {
    case http.MethodGet:
        id := r.PathValue("id") // Go 1.22+
        // parse id, look up user...
        json.NewEncoder(w).Encode(users[1])
    case http.MethodPost:
        var u User
        json.NewDecoder(r.Body).Decode(&u)
        // create user...
        w.WriteHeader(http.StatusCreated)
        json.NewEncoder(w).Encode(u)
    default:
        http.Error(w, `{"error":"method not allowed"}`, http.StatusMethodNotAllowed)
    }
}

func main() {
    mux := http.NewServeMux()
    mux.HandleFunc("GET /v1/users/{id}", usersHandler)
    mux.HandleFunc("POST /v1/users", usersHandler)

    server := &http.Server{
        Addr:         ":8080",
        Handler:      loggingMiddleware(mux),
        ReadTimeout:  10 * time.Second,
        WriteTimeout: 10 * time.Second,
        IdleTimeout:  120 * time.Second,
    }

    log.Println("Server starting on :8080")
    log.Fatal(server.ListenAndServe())
}
```

Run:
```bash
go run main.go
curl -i http://localhost:8080/v1/users/1
```

### 18.2 Express.js route with validation

```javascript
const express = require('express');
const app = express();
app.use(express.json());

// Security headers via helmet (install separately: npm i helmet)
const helmet = require('helmet');
app.use(helmet());

// GET with conditional caching
app.get('/v1/users/:id', (req, res) => {
  const user = { id: req.params.id, name: 'Alice' };
  const etag = `"v1-${req.params.id}"`;
  
  res.set('ETag', etag);
  res.set('Cache-Control', 'private, max-age=60');
  
  if (req.get('If-None-Match') === etag) {
    return res.status(304).end();
  }
  
  res.json(user);
});

// POST with idempotency key
app.post('/v1/payments', (req, res) => {
  const idempotencyKey = req.get('Idempotency-Key');
  if (!idempotencyKey) {
    return res.status(400).json({ error: 'Idempotency-Key required' });
  }
  // Process payment, check for duplicate key...
  res.status(201).json({ status: 'created', idempotency_key: idempotencyKey });
});

app.listen(8080, () => console.log('Listening on :8080'));
```

### 18.3 curl debugging session

```bash
# 1. Check if endpoint is up
curl -I https://api.example.com/health

# 2. Create a resource
curl -X POST https://api.example.com/v1/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Alice","email":"alice@example.com"}' \
  -i

# 3. Retrieve with conditional cache
ETAG=$(curl -s -I https://api.example.com/v1/users/1 | grep -i etag | awk '{print $2}' | tr -d '\r')
curl -i -H "If-None-Match: $ETAG" https://api.example.com/v1/users/1

# 4. Test rate limiting (expect 429)
for i in {1..15}; do curl -s -o /dev/null -w "%{http_code} " https://api.example.com/v1/users/1; done
echo
```

---

## 19. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What does HTTP stand for?**
**A:** HTTP stands for Hypertext Transfer Protocol. It is the application-layer protocol used to transfer hypertext (HTML, JSON, etc.) between clients and servers on the web.

---

**Q2. What is the difference between HTTP and HTTPS?**
**A:** HTTP sends data in plaintext over TCP. HTTPS is HTTP layered over TLS (Transport Layer Security), which encrypts the connection, verifies server identity via certificates, and protects data confidentiality and integrity. HTTPS uses TCP port 443 by default; HTTP uses port 80.

---

**Q3. What is a stateless protocol?**
**A:** A stateless protocol treats each request as independent. The server does not inherently remember previous requests from the same client. HTTP is stateless; state is reconstructed using cookies, tokens, or session IDs sent with each request.

---

**Q4. What are the main parts of an HTTP message?**
**A:** An HTTP message consists of a start line (request line or status line), zero or more headers (`Name: Value`), a blank line, and an optional body.

---

**Q5. What is the difference between GET and POST?**
**A:** GET retrieves a resource and is safe and idempotent (no side effects, repeatable). POST submits data to create a resource or trigger an action; it is neither safe nor idempotent by default (repeating it may create duplicates).

---

**Q6. What does a 201 status code mean?**
**A:** `201 Created` means the request succeeded and a new resource was created as a result. It is the standard response for a successful `POST` that creates a resource.

---

**Q7. What does a 404 status code mean?**
**A:** `404 Not Found` means the server could not find a resource matching the requested URL. The client may have used the wrong path, or the resource may have been deleted.

---

**Q8. What does a 500 status code mean?**
**A:** `500 Internal Server Error` means the server encountered an unexpected condition that prevented it from fulfilling the request. It indicates a server-side bug or failure, not a client mistake.

---

**Q9. What is an HTTP header?**
**A:** An HTTP header is a `Name: Value` pair in an HTTP message that carries metadata — for example, content type, cache directives, authentication credentials, or encoding information.

---

**Q10. What is a URL?**
**A:** A URL (Uniform Resource Locator) identifies a resource on the network. It includes the scheme (`https`), host (`api.example.com`), optional port, path (`/v1/users`), query string (`?page=2`), and fragment (`#section`).

---

**Q11. What is the default port for HTTPS?**
**A:** The default port for HTTPS is 443. The default port for HTTP is 80.

---

**Q12. What is the request line in an HTTP request?**
**A:** The request line is the first line of an HTTP request, containing the method, target URI, and protocol version — e.g., `GET /v1/users/123 HTTP/1.1`.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between safe and idempotent HTTP methods?**
**A:** A **safe** method does not change server state (e.g., GET, HEAD). An **idempotent** method produces the same result whether called once or multiple times (e.g., GET, PUT, DELETE). GET is both safe and idempotent; POST is neither; PUT is idempotent but not safe.

---

**Q14. When should you use PUT vs. PATCH?**
**A:** Use **PUT** to replace an entire resource (the client sends the complete representation). Use **PATCH** to apply partial modifications (the client sends only the fields to change). PUT is idempotent; PATCH is not guaranteed to be idempotent.

---

**Q15. What is the purpose of the `Host` header?**
**A:** The `Host` header specifies the domain and port the client is trying to reach. It is required in HTTP/1.1 because multiple websites can share the same IP address; the header tells the server which virtual host to route the request to.

---

**Q16. How do cookies work in HTTP?**
**A:** The server sends `Set-Cookie` headers in a response. The browser stores the cookie and sends it back in a `Cookie` header on subsequent requests to the same domain. Attributes like `HttpOnly`, `Secure`, and `SameSite` control how the cookie is handled.

---

**Q17. What is the difference between `Cache-Control: public` and `private`?**
**A:** `public` means the response may be cached by any cache (browser, CDN, intermediary proxies). `private` means the response is intended for a single user and may only be cached by the browser, not by shared caches like CDNs.

---

**Q18. What is an ETag and how is it used?**
**A:** An ETag is an opaque validator (version identifier) for a resource, returned in an `ETag` response header. The client sends it back in `If-None-Match` on later requests. If the resource hasn't changed, the server returns `304 Not Modified` without a body, saving bandwidth.

---

**Q19. What is content negotiation?**
**A:** Content negotiation is the process by which client and server agree on the representation format of a resource. The client uses headers like `Accept`, `Accept-Language`, and `Accept-Encoding`; the server responds with `Content-Type`, `Content-Language`, or `Content-Encoding`.

---

**Q20. What does `429 Too Many Requests` mean?**
**A:** `429` means the client has sent too many requests in a given time window — the server is rate-limiting the client. The response often includes a `Retry-After` header indicating when the client may try again.

---

**Q21. What is REST?**
**A:** REST (Representational State Transfer) is an architectural style for networked applications. Its key constraints include client-server separation, statelessness, cacheability, a uniform interface (URLs + HTTP methods), and layered systems.

---

**Q22. What is HATEOAS?**
**A:** HATEOAS (Hypermedia as the Engine of Application State) means the client drives application flow by following hyperlinks provided by the server in responses, rather than constructing URLs from out-of-band documentation.

---

**Q23. What is an idempotency key and why use it?**
**A:** An idempotency key is a client-generated unique value sent in a header (e.g., `Idempotency-Key`) on write requests. If the server has already processed a request with that key, it returns the cached response instead of performing the action again, preventing duplicates on retries.

---

**Q24. What is a reverse proxy and what does it do?**
**A:** A reverse proxy sits between clients and backend servers. It handles TLS termination, load balancing, rate limiting, routing, compression, and buffering, shielding backends from direct internet exposure.

---

**Q25. What is a health check endpoint?**
**A:** A health check endpoint (e.g., `/health`) returns a simple status (typically HTTP 200 with JSON like `{"status":"healthy"}`) to indicate the service is operational. Load balancers use it to decide whether to route traffic to an instance.

---

**Q26. What is the `Authorization` header used for?**
**A:** The `Authorization` header carries client credentials for authentication. Common schemes include `Bearer <token>` (OAuth2/JWT), `Basic <base64credentials>`, and `API-Key <key>`.

---

**Q27. What is the difference between a 301 and 302 redirect?**
**A:** `301 Moved Permanently` indicates the resource has permanently moved; clients and search engines should update bookmarks. `302 Found` indicates a temporary redirect; the original URL should still be used for future requests.

---

**Q28. What is HTTP pipelining and why is it rarely used?**
**A:** HTTP pipelining sends multiple requests on one connection without waiting for responses. It is rarely used because of head-of-line blocking (a slow request blocks later ones) and poor support from proxies. HTTP/2 multiplexing replaces it properly.

---

**Q29. What is the purpose of `Content-Type`?**
**A:** `Content-Type` tells the recipient the media type of the body (e.g., `application/json`, `text/html`). It ensures the client or server parses the payload correctly.

---

**Q30. What is `SameSite` in a cookie?**
**A:** `SameSite` controls whether a cookie is sent with cross-site requests. `Strict` never sends it cross-site; `Lax` sends it on safe top-level navigations; `None` sends it cross-site (requires `Secure`). It is a defense against CSRF attacks.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How does HTTP keep-alive work and why does it matter?**
**A:** Keep-alive (persistent connections) keeps the TCP connection open after a response so subsequent requests reuse it. This avoids repeated DNS, TCP, and TLS handshakes, reducing latency and server load. Backends must tune keep-alive timeouts and max requests per connection to avoid resource exhaustion.

---

**Q32. What is head-of-line blocking and how do HTTP/2 and HTTP/3 address it?**
**A:** Head-of-line blocking occurs when one slow message blocks all messages behind it. In HTTP/1.1 pipelining, a slow response blocks later responses on the same connection. HTTP/2 multiplexes streams over one TCP connection, but a lost TCP packet still blocks all streams (TCP-level HOL blocking). HTTP/3 over QUIC (UDP) eliminates transport-level HOL blocking because streams are independent.

---

**Q33. How does TLS session resumption work?**
**A:** After a full TLS handshake, client and server can resume the session using a session ID or session ticket, skipping expensive cryptographic operations on reconnect. This reduces latency and CPU cost for repeat connections.

---

**Q34. What is OCSP stapling and why use it?**
**A:** OCSP stapling lets the server attach a time-stamped CA-signed proof that its certificate is not revoked to the TLS handshake. Clients don't need to contact the CA separately, improving privacy and reducing handshake latency.

---

**Q35. How does HTTP/2 header compression (HPACK) work?**
**A:** HPACK uses a static table of common header names/values and a dynamic table of previously seen headers. Instead of sending full headers, the sender references table indices, dramatically reducing header overhead — especially important with many cookies or large headers.

---

**Q36. What is a cache stampede and how do you prevent it?**
**A:** A cache stampede occurs when a popular cache entry expires and thousands of concurrent requests hit the backend simultaneously to regenerate it. Prevention: short `stale-while-revalidate` windows, request collapsing (one request regenerates, others wait), probabilistic early expiration, or pre-warming caches.

---

**Q37. How do you securely handle authentication in a stateless API?**
**A:** Use short-lived bearer tokens (JWT or opaque) sent in `Authorization: Bearer`. Store refresh tokens in `HttpOnly`, `Secure`, `SameSite` cookies. Rotate refresh tokens, bind tokens to device fingerprints where needed, and maintain a revocation list (blocklist) for compromised tokens.

---

**Q38. What are the trade-offs between cookie-based sessions and token-based auth?**
**A:**
- **Cookies:** automatic browser handling, CSRF risk (mitigated by `SameSite`), easy to invalidate server-side, good for browser apps.
- **Tokens (Authorization header):** no CSRF, no automatic sending (explicit client control), harder to revoke (need blocklist), good for mobile/SPA/microservices.

---

**Q39. How does a circuit breaker protect a backend service?**
**A:** A circuit breaker tracks calls to a dependency. After a threshold of failures, it "opens" and fails fast without calling the dependency. After a cooldown, it goes "half-open" and allows trial calls. If those succeed, it closes; if not, it reopens. This prevents cascading failures and gives the dependency time to recover.

---

**Q40. What is reverse DNS and when is it used in backend systems?**
**A:** Reverse DNS maps an IP address to a hostname (PTR record). Backends use it for anti-spam (mail servers verify sending IPs), logging (display hostnames instead of IPs), and some authentication schemes. It is separate from forward DNS and is controlled by the IP owner, not the domain owner.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A mobile app reports that API requests fail intermittently with 401 Unauthorized, but only after the app has been open for several hours. How do you troubleshoot?**
**A:**
1. Check the token lifetime — access tokens are typically short-lived (5–30 min). The app likely has an expired access token and isn't refreshing it.
2. Verify the app implements refresh-token rotation: when the access token expires, use the refresh token to obtain a new access token transparently.
3. Inspect network logs on the device: look for 401 responses followed by a refresh-token request and a subsequent successful retry.
4. Check server-side: is the refresh token being invalidated on logout or password change? Is the blocklist being consulted?
5. Fix: implement automatic token refresh with retry logic; surface re-authentication only when refresh also fails.

---

**Q42. Your API response times spike after deploying a new feature that returns large nested JSON. What do you do?**
**A:**
1. Identify the slow endpoint using access logs and APM tracing.
2. Check response size — large nested payloads increase serialization, transfer, and client parsing time.
3. Add sparse fieldsets (`?fields=id,name`) so clients request only what they need.
4. Add pagination with sensible default limits (e.g., 20–50 items) and maximum caps.
5. Enable gzip/Brotli compression for text responses.
6. Add caching (`Cache-Control`, ETag) for read-heavy endpoints.
7. Re-deploy and monitor p95 latency and bytes-per-response.

---

**Q43. A client reports that your API returns `502 Bad Gateway` when calling through their corporate proxy, but direct calls work. What could be wrong?**
**A:**
1. The proxy may have a smaller maximum header size than your server — large cookies or auth headers get rejected. Check `proxy_buffer_size` / `large_client_header_buffers` on the proxy.
2. The proxy may not support HTTP/2 or WebSocket upgrades if you use them. Downgrade or configure the proxy accordingly.
3. The proxy may be inspecting and modifying headers (e.g., stripping `Authorization`). Compare request headers with and without the proxy.
4. The proxy may have a shorter idle timeout, closing keep-alive connections prematurely. Align keep-alive settings.
5. Test with `curl --proxy` to reproduce, then compare request/response headers directly vs. through proxy.

---

**Q44. You need to support both browser clients and mobile clients on the same API. How do you handle authentication differently?**
**A:**
1. **Browser clients:** Use `HttpOnly`, `Secure`, `SameSite=Lax` cookies for session IDs. This prevents XSS theft and CSRF. Add CSRF tokens for state-changing requests if `SameSite` support is uncertain.
2. **Mobile clients:** Store access tokens in secure enclave/keychain; send them in `Authorization: Bearer` header. Use refresh tokens stored securely, rotated on use.
3. **Shared:** Issue the same JWT format to both. Validate signatures and expiration centrally. Use short access-token lifetimes and refresh-token rotation for both.

---

**Q45. Your service is behind a load balancer that terminates TLS. How do you ensure end-to-end security and get the real client IP?**
**A:**
1. **Real client IP:** The load balancer forwards the original client IP in `X-Forwarded-For` or `X-Real-IP`. Configure your backend to trust the load balancer's proxy and parse the first entry in `X-Forwarded-For` for logging, rate limiting, and geo-blocking.
2. **End-to-end security:** Enable TLS between the load balancer and backend (re-encryption) if traffic traverses untrusted networks. Use private certificates or an internal CA.
3. **Do not** trust `X-Forwarded-For` from untrusted sources — only honor it from known load balancer IPs.
4. Terminate TLS at the edge for certificate management simplicity, but enforce TLS to backend for sensitive data.

---

## 20. Glossary

| Term | Meaning |
|------|---------|
| **Cache-Control** | HTTP header defining caching behavior (max-age, public, private, no-store). |
| **Cookie** | Small data stored by client and sent back to server on subsequent requests. |
| **ETag** | Opaque validator for cached resource validation. |
| **HTTP** | Hypertext Transfer Protocol; application-layer protocol for web communication. |
| **HTTPS** | HTTP over TLS; encrypted and authenticated web traffic. |
| **Idempotent** | Operation with same result whether executed once or multiple times. |
| **MIME type** | Standard identifier for data format (e.g., `application/json`). |
| **Query string** | Key-value parameters appended to URL after `?`. |
| **Rate limiting** | Restricting number of requests a client can make in a time window. |
| **REST** | Architectural style using stateless, resource-oriented HTTP interactions. |
| **Status code** | 3-digit number indicating result of HTTP request (1xx–5xx). |
| **TLS** | Transport Layer Security; cryptographic protocol behind HTTPS. |
| **URL** | Uniform Resource Locator; address of a network resource. |
| **User-Agent** | Header identifying client software. |
| **WebSocket** | Full-duplex, persistent connection over TCP, initiated via HTTP upgrade. |

---

## 21. Further Reading

- *HTTP: The Definitive Guide* — David Gourley & Brian Totty
- *Web Performance in Action* — Jeremy Wagner
- *High Performance Browser Networking* — Ilya Grigorik (https://hpbn.co)
- [RFC 7230–7235 — HTTP/1.1 specification](https://tools.ietf.org/html/rfc7230)
- [RFC 7540 — HTTP/2 specification](https://tools.ietf.org/html/rfc7540)
- [RFC 9114 — HTTP/3 specification](https://tools.ietf.org/html/rfc9114)
- [MDN Web Docs — HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP)
- [REST API Tutorial](https://restfulapi.net/)
- [OWASP — Secure Headers Project](https://owasp.org/www-project-secure-headers/)

---

### ✅ Summary

> **HTTP** is the stateless request–response protocol that backend services use to communicate with clients. Mastery means understanding methods (GET/POST/PUT/PATCH/DELETE), status codes (2xx/4xx/5xx), headers, cookies and sessions, HTTPS/TLS, caching, content negotiation, and REST resource design. Production backends also need security headers, rate limiting, health checks, compression, and operational tooling (curl, openssl) to debug and secure real traffic. Modern protocols (HTTP/2, HTTP/3) improve multiplexing and latency but require proper termination and observability.

*End of document.*

---
title: HTTP, Fetch, and the Network for Frontend
topic: http-fetch-frontend
role: frontend
license_note: Original engineering handbook material.
---

# HTTP, Fetch, and the Network for Frontend — A Complete Guide

> **Author's note:** This document is a self-contained reference on HTTP and network programming for frontend engineers. It covers HTTP fundamentals, the Fetch API, request/response lifecycle, headers, caching, authentication, error handling, retry strategies, WebSockets, Server-Sent Events, performance optimization, security, testing, and debugging. It assumes familiarity with JavaScript fundamentals and the browser DOM but goes deep enough to be useful for building robust, performant, and secure client-side network layers. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to HTTP for Frontend](#1-introduction-to-http-for-frontend)
2. [HTTP Protocol Basics](#2-http-protocol-basics)
3. [HTTP Methods and Status Codes](#3-http-methods-and-status-codes)
4. [Request and Response Headers](#4-request-and-response-headers)
5. [The Fetch API](#5-the-fetch-api)
6. [Making Requests with Fetch](#6-making-requests-with-fetch)
7. [Handling Responses and Errors](#7-handling-responses-and-errors)
8. [Authentication in Frontend Requests](#8-authentication-in-frontend-requests)
9. [HTTP Caching for Frontend](#9-http-caching-for-frontend)
10. [Retry, Timeout, and Backoff Strategies](#10-retry-timeout-and-backoff-strategies)
11. [Aborting Requests](#11-aborting-requests)
12. [WebSockets](#12-websockets)
13. [Server-Sent Events (SSE)](#13-server-sent-events-sse)
14. [XMLHttpRequest (legacy)](#14-xmlhttprequest-legacy)
15. [Network Performance Optimization](#15-network-performance-optimization)
16. [Security Considerations](#16-security-considerations)
17. [Testing Frontend Network Code](#17-testing-frontend-network-code)
18. [Debugging Network Issues](#18-debugging-network-issues)
19. [Practical Examples](#19-practical-examples)
20. [Questions & Answers](#20-questions--answers)
21. [Glossary](#21-glossary)
22. [Further Reading](#22-further-reading)

---

## 1. Introduction to HTTP for Frontend

**HTTP** (Hypertext Transfer Protocol) is the application-layer protocol that frontend applications use to communicate with servers. Every frontend action — loading a page, submitting a form, fetching user data — ultimately becomes one or more HTTP requests.

### Frontend–backend contract

```
Browser (frontend)                          Server (backend)
      │                                         │
      │─── HTTP Request (GET /api/users/1) ───> │
      │                                         │  (query DB)
      │<─── HTTP Response (200 + JSON) ─────── │
      │                                         │
      │─ render UI from response data ─────────►│
```

### Why frontend engineers need HTTP knowledge

- Design correct request/response shapes with backend teams.
- Handle failures gracefully (timeouts, 5xx, network loss).
- Optimize performance (caching, compression, connection reuse).
- Secure data in transit (HTTPS, tokens, CORS).
- Debug failed requests using browser DevTools.

### HTTP is request–response

The client (browser) always initiates. The server never pushes unsolicited messages in basic HTTP — real-time updates require WebSockets, SSE, or polling.

---

## 2. HTTP Protocol Basics

### URL structure

```
https://api.example.com:443/v1/users/123?active=true#section
│       │        │      │    │          │         │
scheme  host     port   path  query    fragment
             │
          default 443 (https) / 80 (http)
```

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
User-Agent: frontend-app/1.0
```

#### HTTP response example

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Length: 87
Cache-Control: max-age=60
ETag: "abc123"

{"id":123,"name":"Alice","active":true}
```

### HTTP versions

| Version | Key features | Frontend relevance |
|---------|-------------|-------------------|
| HTTP/1.1 | Request–response, keep-alive, pipelining (rare) | Baseline compatibility |
| HTTP/2 | Multiplexing, header compression (HPACK), server push | Faster loading, better concurrency |
| HTTP/3 | QUIC (UDP-based), no head-of-line blocking | Lower latency on lossy networks |

Browsers negotiate the best version automatically; frontend code rarely needs to know which is used.

---

## 3. HTTP Methods and Status Codes

### Method semantics for frontend

| Method | Use | Safe | Idempotent | Body? |
|--------|-----|------|------------|-------|
| **GET** | Retrieve a resource | ✅ | ✅ | No |
| **HEAD** | Headers only | ✅ | ✅ | No |
| **POST** | Create a resource; submit a form | ❌ | ❌ | Yes |
| **PUT** | Replace an entire resource | ❌ | ✅ | Yes |
| **PATCH** | Partially update a resource | ❌ | ❌* | Yes |
| **DELETE** | Remove a resource | ❌ | ✅ | No |
| **OPTIONS** | Describe supported options | ✅ | ✅ | No |

*\*PATCH can be idempotent if implemented carefully.*

### Status code groups

| Group | Meaning | Frontend handling |
|-------|---------|-------------------|
| **1xx** | Informational | Rarely handled explicitly |
| **2xx** | Success | Render data (200), created (201), no content (204) |
| **3xx** | Redirection | Followed automatically by browser/fetch |
| **4xx** | Client error | Show validation message, auth prompt, or not-found UI |
| **5xx** | Server error | Show error UI, retry, or fallback |

### Common status codes

| Code | Name | Frontend meaning |
|------|------|------------------|
| 200 | OK | Request succeeded; render response |
| 201 | Created | Resource created (POST); show success |
| 204 | No Content | Success, no body (DELETE success) |
| 301/302 | Redirect | Handled automatically by browser |
| 304 | Not Modified | Use cached copy (conditional request) |
| 400 | Bad Request | Malformed input; show validation errors |
| 401 | Unauthorized | Not authenticated; show login prompt |
| 403 | Forbidden | Authenticated but not allowed; show error |
| 404 | Not Found | Resource missing; show 404 page |
| 409 | Conflict | State conflict (e.g., duplicate email) |
| 422 | Unprocessable Entity | Validation errors; render field errors |
| 429 | Too Many Requests | Rate limited; show retry-after message |
| 500 | Internal Server Error | Server bug; show generic error, retry optionally |
| 502 | Bad Gateway | Upstream failure; retry |
| 503 | Service Unavailable | Server overloaded; retry with backoff |
| 504 | Gateway Timeout | Upstream timeout; retry |

> **Rule:** Never treat 200 with an `error` field as success. Use the status code as the source of truth for request outcome.

---

## 4. Request and Response Headers

### Common request headers

| Header | Purpose | Example |
|--------|---------|---------|
| `Accept` | Media types client can handle | `application/json` |
| `Content-Type` | Media type of request body | `application/json` |
| `Authorization` | Client credentials | `Bearer <token>` |
| `Accept-Encoding` | Compression supported | `gzip, deflate, br` |
| `Accept-Language` | Preferred language | `en-US,en;q=0.9` |
| `Referer` | Referring page | `https://app.example.com/page` |
| `Origin` | Origin making the request | `https://app.example.com` (CORS preflight) |
| `If-None-Match` | Conditional request via ETag | `"v1.4"` |
| `If-Modified-Since` | Conditional request via date | `Wed, 21 Oct 2015 07:28:00 GMT` |

### Common response headers

| Header | Purpose | Example |
|--------|---------|---------|
| `Content-Type` | Media type of response | `application/json` |
| `Content-Length` | Body size in bytes | `1234` |
| `Content-Encoding` | Compression applied | `gzip` |
| `Cache-Control` | Caching directives | `max-age=3600, private` |
| `ETag` | Opaque validator | `"v1.4"` |
| `Last-Modified` | Resource last changed | `Wed, 21 Oct 2015 07:28:00 GMT` |
| `Location` | Redirect target | `https://example.com/new` |
| `Set-Cookie` | Cookie to store | `session=abc; HttpOnly; Secure` |
| `Retry-After` | Wait time (429/503) | `60` (seconds) or HTTP-date |
| `Access-Control-Allow-Origin` | CORS allowed origin | `https://app.example.com` |

> **Note:** Headers are case-insensitive per HTTP spec, but JavaScript `headers.get()` is case-insensitive too.

---

## 5. The Fetch API

**Fetch** is the modern browser API for making HTTP requests. It returns Promises and is available in all modern browsers and Node.js (18+).

### Fetch signature

```javascript
fetch(input, init)
  .then(response => { ... })
  .catch(error => { ... });
```

- `input`: URL string or Request object
- `init`: optional object with `method`, `headers`, `body`, `credentials`, `mode`, `cache`, `redirect`, `referrerPolicy`, `signal`, `keepalive`

### Basic fetch

```javascript
fetch('/api/users/123')
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error('Failed:', error));
```

### Fetch options reference

| Option | Values | Default | Purpose |
|--------|--------|---------|---------|
| `method` | GET, POST, PUT, PATCH, DELETE | GET | HTTP method |
| `headers` | Headers object | {} | Request headers |
| `body` | string, FormData, Blob, etc. | null | Request body |
| `credentials` | omit, same-origin, include | omit | Send cookies |
| `mode` | cors, no-cors, same-origin | cors | CORS mode |
| `cache` | default, no-cache, reload, force-cache, only-if-cached | default | Cache behavior |
| `redirect` | follow, error, manual | follow | Redirect handling |
| `signal` | AbortSignal | null | Abort request |

> **Key gotcha:** `fetch` does NOT reject on HTTP error statuses (404, 500). It only rejects on network failure. Always check `response.ok`.

---

## 6. Making Requests with Fetch

### GET request

```javascript
async function getUser(id) {
  const response = await fetch(`/api/users/${id}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Failed to load user: ${response.status}`);
  }
  return await response.json();
}
```

### POST with JSON

```javascript
async function createUser(userData) {
  const response = await fetch('/api/users', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(userData),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `Failed: ${response.status}`);
  }
  return await response.json();
}
```

### POST with FormData

```javascript
async function uploadFile(formElement) {
  const formData = new FormData(formElement);
  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData, // browser sets Content-Type with boundary
  });
  return await response.json();
}
```

> **Note:** Do NOT set `Content-Type` manually when sending `FormData`; the browser sets it with the correct multipart boundary.

### Sending credentials (cookies)

```javascript
fetch('/api/profile', {
  credentials: 'include', // sends cookies for same-origin and cross-origin
});
```

Values: `omit` (default), `same-origin`, `include`.

---

## 7. Handling Responses and Errors

### Response object

```javascript
const response = await fetch('/api/data');
response.ok;           // boolean: status 200–299
response.status;       // number: 200, 404, 500
response.statusText;   // string: 'OK', 'Not Found'
response.headers;      // Headers object
response.url;          // final URL after redirects
```

### Reading body (consume once)

Body can be read only once. Choose one method:

- `response.text()` — plain text
- `response.json()` — parsed JSON
- `response.formData()` — form data
- `response.blob()` — binary data
- `response.arrayBuffer()` — raw buffer
- `response.body` — ReadableStream

### Error handling pattern

```javascript
async function request(url, options = {}) {
  try {
    const response = await fetch(url, options);
    
    // fetch only rejects on network error, not HTTP errors
    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const err = new Error(errorBody.message || `HTTP ${response.status}`);
      err.status = response.status;
      err.body = errorBody;
      throw err;
    }
    
    return await response.json();
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Request was cancelled');
    }
    throw error;
  }
}
```

### Network failure vs HTTP error

| Scenario | `fetch` rejects? | `response.ok` | Handling |
|----------|-----------------|---------------|----------|
| DNS failure / offline | ✅ Yes | N/A | Catch in try/catch |
| 200 OK | ❌ No | true | Read body |
| 404 Not Found | ❌ No | false | Throw based on status |
| 500 Server Error | ❌ No | false | Throw based on status |
| Timeout (via AbortController) | ✅ Yes (AbortError) | N/A | Catch and retry/notify |

---

## 8. Authentication in Frontend Requests

### Bearer token (Authorization header)

```javascript
const token = localStorage.getItem('accessToken'); // or from memory

fetch('/api/protected', {
  headers: {
    Authorization: `Bearer ${token}`,
  },
});
```

**Risk:** `localStorage` is accessible via JavaScript → vulnerable to XSS theft. Prefer `HttpOnly` cookies for tokens.

### Cookie-based auth

```javascript
fetch('/api/profile', {
  credentials: 'include', // sends HttpOnly cookies
});
```

Server sets cookie:
```http
Set-Cookie: session=abc123; HttpOnly; Secure; SameSite=Lax; Path=/;
```

### Refresh token pattern

```javascript
let accessToken = null;
let refreshToken = null;

async function authenticatedFetch(url, options = {}) {
  let response = await fetch(url, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${accessToken}` },
  });
  
  // If 401, try refreshing once
  if (response.status === 401 && refreshToken) {
    const refreshRes = await fetch('/auth/refresh', {
      method: 'POST',
      credentials: 'include', // refresh token in HttpOnly cookie
    });
    if (refreshRes.ok) {
      const data = await refreshRes.json();
      accessToken = data.accessToken;
      // Retry original request
      response = await fetch(url, {
        ...options,
        headers: { ...options.headers, Authorization: `Bearer ${accessToken}` },
      });
    } else {
      // Refresh failed — logout user
      window.location.href = '/login';
    }
  }
  
  return response;
}
```

> **Best practice:** Short-lived access tokens (5–15 min), long-lived refresh tokens in `HttpOnly` `SameSite` cookies, rotate refresh tokens on use.

---

## 9. HTTP Caching for Frontend

### Why cache

- Faster repeat visits
- Reduced server load and bandwidth
- Offline resilience

### Cache-Control directives

| Directive | Meaning |
|-----------|---------|
| `max-age=N` | Fresh for N seconds |
| `s-maxage=N` | Fresh for N seconds in shared caches (CDN) |
| `public` | Any cache may store |
| `private` | Only browser cache (not CDN) |
| `no-cache` | Must revalidate before use |
| `no-store` | Never store (sensitive data) |
| `must-revalidate` | Must not use stale without revalidation |
| `stale-while-revalidate=N` | Serve stale while revalidating in background |

### Conditional requests

```http
Request:  GET /api/users/123
          If-None-Match: "v1.4"
Response: 304 Not Modified (if unchanged)
          or 200 + new body + new ETag (if changed)
```

```javascript
// Fetch with ETag
const cacheKey = `/api/users/${id}`;
const cached = sessionStorage.getItem(cacheKey);
const headers = {};
if (cached) {
  const { data, etag } = JSON.parse(cached);
  headers['If-None-Match'] = etag;
}

const response = await fetch(`/api/users/${id}`, { headers });

if (response.status === 304) {
  return JSON.parse(cached).data;
}

const data = await response.json();
const etag = response.headers.get('ETag');
sessionStorage.setItem(cacheKey, JSON.stringify({ data, etag }));
return data;
```

### Fetch cache option

```javascript
fetch('/api/data', { cache: 'force-cache' });  // use cache if available
fetch('/api/data', { cache: 'no-cache' });     // revalidate with server
fetch('/api/data', { cache: 'no-store' });     // bypass cache entirely
fetch('/api/data', { cache: 'reload' });       // fetch and update cache
```

> **Rule:** Never cache responses with PII or auth data in shared caches. Use `private` or `no-store` for user-specific data.

---

## 10. Retry, Timeout, and Backoff Strategies

### Timeout with AbortController

```javascript
async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}
```

### Exponential backoff retry

```javascript
async function fetchWithRetry(url, options = {}, maxRetries = 3, baseDelay = 1000) {
  let lastError;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      
      // Don't retry client errors (4xx) except 429
      if (response.status === 429 || response.status >= 500) {
        const retryAfter = response.headers.get('Retry-After');
        const delay = retryAfter ? parseInt(retryAfter, 10) * 1000 : baseDelay * 2 ** attempt;
        await new Promise(r => setTimeout(r, delay + Math.random() * 300)); // jitter
        continue;
      }
      
      return response;
    } catch (error) {
      lastError = error;
      if (error.name === 'AbortError') throw error;
      if (attempt < maxRetries) {
        await new Promise(r => setTimeout(r, baseDelay * 2 ** attempt + Math.random() * 300));
      }
    }
  }
  
  throw lastError;
}
```

### Jitter

Add randomness to retry delays to prevent thundering herds (many clients retrying simultaneously):

```
delay = baseDelay * 2^attempt + random(0, 300ms)
```

### What to retry

| Scenario | Retry? |
|----------|--------|
| Network failure (DNS, timeout) | ✅ Yes |
| 429 Too Many Requests | ✅ Yes (respect Retry-After) |
| 500/502/503/504 | ✅ Yes (idempotent requests only) |
| 400/401/403/404 | ❌ No (client error) |
| Non-idempotent POST (create payment) | ⚠️ Only with idempotency key |

> **Rule:** Only retry idempotent operations (GET, PUT, DELETE) or requests with an idempotency key, to avoid duplicate side effects.

---

## 11. Aborting Requests

### AbortController

```javascript
const controller = new AbortController();

fetch('/api/data', { signal: controller.signal })
  .then(...)
  .catch(err => {
    if (err.name === 'AbortError') {
      console.log('Request aborted');
    }
  });

// Abort after 5 seconds
setTimeout(() => controller.abort(), 5000);

// Abort on component unmount (React example)
// useEffect cleanup: controller.abort();
```

### Abort on navigation

```javascript
let controller;
function loadData() {
  if (controller) controller.abort();
  controller = new AbortController();
  fetch('/api/data', { signal: controller.signal });
}

// Abort when user navigates away
window.addEventListener('beforeunload', () => controller?.abort());
```

> **Best practice:** Always abort in-flight requests when a component unmounts or a user navigates away, to avoid state updates on unmounted components and wasted work.

---

## 12. WebSockets

**WebSocket** provides full-duplex, persistent communication over a single TCP connection, initiated via HTTP upgrade.

### WebSocket lifecycle

```
Client: GET /chat HTTP/1.1
        Upgrade: websocket
        Connection: Upgrade
        Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==

Server: HTTP/1.1 101 Switching Protocols
        Upgrade: websocket
        Connection: Upgrade
        Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=

Both sides can now send messages bidirectionally.
```

### WebSocket API

```javascript
const ws = new WebSocket('wss://api.example.com/chat');

ws.onopen = () => {
  console.log('Connected');
  ws.send(JSON.stringify({ type: 'join', room: 'general' }));
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Received:', data);
};

ws.onerror = (error) => {
  console.error('WebSocket error:', error);
};

ws.onclose = (event) => {
  console.log('Disconnected', event.code, event.reason);
};

// Send
ws.send(JSON.stringify({ type: 'message', text: 'Hello' }));

// Close
ws.close();
```

### WebSocket vs HTTP polling

| | WebSocket | HTTP polling | SSE |
|---|-----------|--------------|-----|
| Direction | Bidirectional | Client → Server | Server → Client |
| Connection | Persistent | New per poll | Persistent (one-way) |
| Overhead | Low after handshake | High (headers per poll) | Low |
| Best for | Chat, games, collaboration | Occasional updates | Notifications, tickers |

### Reconnection

```javascript
function createWebSocket(url) {
  const ws = new WebSocket(url);
  let reconnectTimeout;
  
  ws.onclose = () => {
    reconnectTimeout = setTimeout(() => createWebSocket(url), 3000);
  };
  
  ws.onopen = () => clearTimeout(reconnectTimeout);
  
  return ws;
}
```

> **Caveat:** WebSockets don't automatically reconnect. Implement reconnection with exponential backoff. Heartbeats (ping/pong) detect dead connections.

---

## 13. Server-Sent Events (SSE)

**SSE** is a one-way, server-to-client streaming protocol over a standard HTTP connection with `text/event-stream`.

### SSE API

```javascript
const eventSource = new EventSource('/api/events');

eventSource.onopen = () => console.log('SSE connected');

eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Event:', data);
};

eventSource.onerror = (error) => {
  console.error('SSE error:', error);
};

// Named events
eventSource.addEventListener('user-joined', (event) => {
  console.log('User joined:', event.data);
});

// Close
eventSource.close();
```

### Server response format

```http
HTTP/1.1 200 OK
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive

data: {"message": "hello"}

data: {"message": "world"}

event: user-joined
data: {"userId": 42}

id: 123
data: {"message": "with id"}
```

- `data:` — message payload
- `event:` — custom event type
- `id:` — last-event-id for reconnection resumption
- Blank line — ends a message

### SSE vs WebSocket

| | SSE | WebSocket |
|---|-----|-----------|
| Direction | Server → client only | Bidirectional |
| Protocol | HTTP | Custom (ws/wss) |
| Reconnection | Automatic (built-in) | Manual |
| Firewall | Works over standard HTTP | May need upgrade handling |
| Best for | Notifications, feeds, dashboards | Chat, multiplayer games |

---

## 14. XMLHttpRequest (legacy)

**XMLHttpRequest (XHR)** is the older API for HTTP requests, predating Fetch. Still used in legacy codebases.

```javascript
const xhr = new XMLHttpRequest();
xhr.open('GET', '/api/users/123');
xhr.setRequestHeader('Accept', 'application/json');
xhr.withCredentials = true; // send cookies

xhr.onload = function() {
  if (xhr.status >= 200 && xhr.status < 300) {
    console.log(JSON.parse(xhr.responseText));
  } else {
    console.error('Error:', xhr.status);
  }
};

xhr.onerror = function() {
  console.error('Network error');
};

xhr.ontimeout = function() {
  console.error('Request timed out');
};

xhr.timeout = 10000;
xhr.send();
```

### XHR vs Fetch

| Feature | XHR | Fetch |
|---------|-----|-------|
| API style | Event callbacks | Promises |
| Stream response | Yes | Yes (ReadableStream) |
| Request cancellation | `abort()` | AbortController |
| Progress tracking | `onprogress` | ReadableStream |
| Browser support | Very old | Modern (IE no) |

> **Recommendation:** Use Fetch for new code. Maintain XHR only in legacy codebases.

---

## 15. Network Performance Optimization

### Reduce request count

- Bundle and minify JS/CSS.
- Use HTTP/2 multiplexing (many requests over one connection).
- Inline critical CSS and font subsets.

### Reduce payload size

- Enable gzip/Brotli compression (server-side).
- Serve appropriately sized images (responsive images, `srcset`).
- Use modern formats (WebP, AVIF).
- Tree-shake unused code.

### Connection reuse

- HTTP/2 multiplexes multiple requests over one TCP connection (no domain sharding needed).
- Keep-alive connections in HTTP/1.1 reduce handshake overhead.

### Prioritize critical resources

```html
<link rel="preload" as="script" href="critical.js" fetchpriority="high">
<link rel="preload" as="image" href="hero.jpg">
<link rel="preconnect" href="https://api.example.com">
```

### Measure with Navigation Timing API

```javascript
window.addEventListener('load', () => {
  const nav = performance.getEntriesByType('navigation')[0];
  console.log('DNS:', nav.domainLookupEnd - nav.domainLookupStart);
  console.log('TCP:', nav.connectEnd - nav.connectStart);
  console.log('TTFB:', nav.responseStart - nav.requestStart);
  console.log('DOMContentLoaded:', nav.domContentLoadedEventEnd - nav.fetchStart);
});
```

---

## 16. Security Considerations

### HTTPS everywhere

- Always use `https://` for API endpoints.
- Browsers mark HTTP sites as "Not Secure."
- Mixed content (HTTPS page loading HTTP resources) is blocked or downgraded.

### CSRF protection

- Use `SameSite=Lax` or `Strict` cookies.
- For cookie-based auth, include CSRF tokens on state-changing requests (`POST`, `PUT`, `DELETE`).
- Verify `Origin`/`Referer` headers on the server.

```javascript
// Include CSRF token from meta tag
const token = document.querySelector('meta[name="csrf-token"]').content;
fetch('/api/action', {
  method: 'POST',
  headers: { 'X-CSRF-Token': token, 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
});
```

### XSS prevention

- Never insert raw user input into `innerHTML`.
- Use `textContent` for text.
- Sanitize HTML with a library (DOMPurify) if you must render user HTML.
- Use `HttpOnly` cookies so tokens aren't accessible via `document.cookie`.

### Content Security Policy (CSP)

```http
Content-Security-Policy: default-src 'self'; script-src 'self' https://trusted.cdn.com; object-src 'none';
```

Restricts sources for scripts, styles, images, frames. Mitigates XSS impact.

### Sensitive data

- Never log tokens, passwords, or PII to console in production.
- Don't store secrets in frontend code (API keys visible to users).
- Use environment variables only for public configuration.

---

## 17. Testing Frontend Network Code

### Mocking fetch

```javascript
// Jest example
global.fetch = jest.fn();

test('fetchUser returns data on success', async () => {
  fetch.mockResolvedValueOnce({
    ok: true,
    json: jest.fn().mockResolvedValue({ id: 1, name: 'Alice' }),
  });
  
  const user = await fetchUser(1);
  expect(user.name).toBe('Alice');
});

test('fetchUser throws on 404', async () => {
  fetch.mockResolvedValueOnce({ ok: false, status: 404 });
  await expect(fetchUser(999)).rejects.toThrow();
});
```

### Mock Service Worker (MSW)

```javascript
import { setupServer } from 'msw/node';
import { rest } from 'msw';

const server = setupServer(
  rest.get('/api/users/:id', (req, res, ctx) => {
    return res(ctx.json({ id: req.params.id, name: 'Alice' }));
  })
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

### What to test

- Request URL, method, headers, body.
- Response handling (200, 401, 404, 500).
- Error states and loading states.
- Retry behavior.
- Token inclusion/exclusion.
- Abort on unmount.

---

## 18. Debugging Network Issues

### Browser DevTools Network panel

| Column | Meaning |
|--------|---------|
| Status | HTTP status code |
| Type | Resource type (XHR, fetch, script, image) |
| Initiator | Who triggered the request |
| Size | Transfer size / content size |
| Time | Total request time |
| Waterfall | Timing breakdown (DNS, connect, SSL, send, wait, receive) |

### Common issues and fixes

| Symptom | Cause | Fix |
|---------|-------|-----|
| CORS error | Server missing `Access-Control-Allow-Origin` | Configure server CORS; don't use `*` with credentials |
| 401 Unauthorized | Missing/invalid token | Check token storage and `Authorization` header |
| 429 Too Many Requests | Rate limited | Respect `Retry-After`; implement backoff |
| Request pending forever | No timeout | Use `AbortController` with timeout |
| Duplicate requests | Component remounting | Abort previous request on unmount |
| Mixed content blocked | HTTP resource on HTTPS page | Use HTTPS for all resources |

### Console errors

- `TypeError: Failed to fetch` — network failure (DNS, offline, CORS preflight failure).
- `net::ERR_INTERNET_DISCONNECTED` — no network.
- `net::ERR_NAME_NOT_RESOLVED` — DNS failure.

---

## 19. Practical Examples

### 19.1 API client class (reusable fetch wrapper)

```javascript
class ApiClient {
  constructor(baseUrl, options = {}) {
    this.baseUrl = baseUrl;
    this.token = options.token || null;
    this.defaultHeaders = options.defaultHeaders || {};
    this.maxRetries = options.maxRetries || 3;
  }

  setToken(token) {
    this.token = token;
  }

  async request(path, { method = 'GET', body, headers = {}, ...opts } = {}) {
    const url = `${this.baseUrl}${path}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const fetchOptions = {
      method,
      headers: {
        'Accept': 'application/json',
        ...(this.token && { 'Authorization': `Bearer ${this.token}` }),
        ...this.defaultHeaders,
        ...headers,
      },
      signal: controller.signal,
      ...opts,
    };

    if (body && typeof body !== 'string' && !(body instanceof FormData)) {
      fetchOptions.headers['Content-Type'] = 'application/json';
      fetchOptions.body = JSON.stringify(body);
    }

    let lastError;
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await fetch(url, fetchOptions);
        
        if (response.status === 429 || (response.status >= 500 && attempt < this.maxRetries)) {
          const retryAfter = response.headers.get('Retry-After');
          const delay = retryAfter ? parseInt(retryAfter, 10) * 1000 : 1000 * 2 ** attempt;
          await new Promise(r => setTimeout(r, delay + Math.random() * 300));
          continue;
        }

        if (!response.ok) {
          const errorBody = await response.json().catch(() => ({}));
          const err = new Error(errorBody.message || `HTTP ${response.status}`);
          err.status = response.status;
          err.body = errorBody;
          throw err;
        }

        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          return await response.json();
        }
        return await response.text();
      } catch (error) {
        lastError = error;
        if (error.name === 'AbortError') throw new Error('Request cancelled');
        if (attempt < this.maxRetries && error.name !== 'TypeError') {
          await new Promise(r => setTimeout(r, 1000 * 2 ** attempt));
        } else {
          throw error;
        }
      } finally {
        clearTimeout(timeout);
      }
    }
    throw lastError;
  }

  get(path, options) { return this.request(path, { method: 'GET', ...options }); }
  post(path, body, options) { return this.request(path, { method: 'POST', body, ...options }); }
  put(path, body, options) { return this.request(path, { method: 'PUT', body, ...options }); }
  patch(path, body, options) { return this.request(path, { method: 'PATCH', body, ...options }); }
  delete(path, options) { return this.request(path, { method: 'DELETE', ...options }); }
}

// Usage
const api = new ApiClient('https://api.example.com/v1', { token: localStorage.getItem('token') });
const user = await api.get('/users/123');
```

### 19.2 React hook for data fetching

```javascript
import { useState, useEffect, useCallback } from 'react';

function useFetch(url, options = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(url, { credentials: 'include', ...options });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [url, JSON.stringify(options)]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await fetchData();
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

// Usage
function UserProfile({ userId }) {
  const { data: user, loading, error } = useFetch(`/api/users/${userId}`);
  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  return <div>{user.name}</div>;
}
```

### 19.3 SSE client for notifications

```javascript
class NotificationClient {
  constructor(url) {
    this.eventSource = new EventSource(url);
    this.listeners = new Map();
  }

  on(event, callback) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(callback);
  }

  connect() {
    this.eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      this.dispatch('message', data);
    };
    
    this.eventSource.addEventListener('notification', (event) => {
      const data = JSON.parse(event.data);
      this.dispatch('notification', data);
    });
    
    this.eventSource.onerror = (err) => {
      console.error('SSE error', err);
      this.dispatch('error', err);
    };
  }

  dispatch(event, data) {
    const callbacks = this.listeners.get(event) || [];
    callbacks.forEach(cb => cb(data));
  }

  close() {
    this.eventSource.close();
  }
}

// Usage
const notifications = new NotificationClient('/api/notifications/stream');
notifications.on('notification', (data) => {
  console.log('New notification:', data.title);
});
notifications.connect();
```

### 19.4 Upload with progress tracking

```javascript
async function uploadFile(file, onProgress) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
    // Note: fetch doesn't expose upload progress directly.
    // Use XMLHttpRequest for upload progress, or a library like axios.
  });
  return await response.json();
}

// XMLHttpRequest for upload progress:
function uploadFileWithProgress(file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', file);
    
    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) {
        onProgress(event.loaded / event.total);
      }
    });
    
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText));
      } else {
        reject(new Error(`HTTP ${xhr.status}`));
      }
    });
    
    xhr.addEventListener('error', () => reject(new Error('Upload failed')));
    xhr.addEventListener('abort', () => reject(new Error('Upload aborted')));
    
    xhr.open('POST', '/api/upload');
    xhr.send(formData);
    
    return { abort: () => xhr.abort() };
  });
}
```

---

## 20. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What does HTTP stand for?**
**A:** HTTP stands for Hypertext Transfer Protocol, the application-layer protocol used to transfer data between clients (browsers) and servers on the web.

---

**Q2. What is the difference between HTTP and HTTPS?**
**A:** HTTP sends data in plaintext over TCP. HTTPS is HTTP layered over TLS, which encrypts the connection and authenticates the server via certificates. HTTPS uses port 443 by default; HTTP uses port 80.

---

**Q3. What is the Fetch API?**
**A:** Fetch is the modern browser API for making HTTP requests. It returns Promises and is the standard replacement for XMLHttpRequest in frontend code.

---

**Q4. What is a URL?**
**A:** A URL (Uniform Resource Locator) identifies a resource on the network. It includes the scheme (`https`), host (`api.example.com`), optional port, path (`/v1/users`), query string (`?page=2`), and fragment (`#section`).

---

**Q5. What is the difference between GET and POST?**
**A:** GET retrieves a resource and is safe and idempotent (no side effects, repeatable). POST submits data to create a resource or trigger an action; it is neither safe nor idempotent by default.

---

**Q6. What does a 200 status code mean?**
**A:** `200 OK` means the request succeeded. It is the standard successful response for GET, PUT, and PATCH requests.

---

**Q7. What does a 404 status code mean?**
**A:** `404 Not Found` means the server could not find a resource at the requested URL — either the path is wrong or the resource was deleted.

---

**Q8. What does a 401 status code mean?**
**A:** `401 Unauthorized` means authentication is required or has failed. The client should authenticate (e.g., log in) and retry.

---

**Q9. What does a 429 status code mean?**
**A:** `429 Too Many Requests` means the client has exceeded a rate limit. The response usually includes a `Retry-After` header indicating when to retry.

---

**Q10. What does a 500 status code mean?**
**A:** `500 Internal Server Error` means the server encountered an unexpected condition. It indicates a server-side failure, not a client mistake.

---

**Q11. What is the difference between `fetch` rejecting and an HTTP error status?**
**A:** `fetch` only rejects on network failure (DNS, offline, abort). HTTP error statuses (404, 500) do NOT cause rejection — they resolve normally with `response.ok` set to `false`. You must check `response.ok` manually.

---

**Q12. What is `response.json()`?**
**A:** `response.json()` reads the response body and parses it as JSON, returning a Promise that resolves to the parsed JavaScript value. The body can only be read once.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What are common HTTP request headers?**
**A:** `Accept` (desired response format), `Content-Type` (body format), `Authorization` (credentials), `Accept-Encoding` (compression), `If-None-Match` (ETag validation), `Referer`.

---

**Q14. What are common HTTP response headers?**
**A:** `Content-Type`, `Content-Length`, `Content-Encoding`, `Cache-Control`, `ETag`, `Last-Modified`, `Set-Cookie`, `Location`, `Retry-After`, `Access-Control-Allow-Origin`.

---

**Q15. What is an ETag and how is it used?**
**A:** An ETag is an opaque validator for a resource version, returned in an `ETag` header. The client sends it in `If-None-Match`; if unchanged, the server returns `304 Not Modified` without a body, saving bandwidth.

---

**Q16. What is `Cache-Control: max-age=N`?**
**A:** It tells caches (browser, CDN) that the response is fresh for N seconds, after which it must be revalidated or refetched.

---

**Q17. What is `credentials: 'include'` in fetch?**
**A:** It tells fetch to send cookies and HTTP authentication headers with the request, including cross-origin requests. The server must respond with a specific origin (not `*`) and `Access-Control-Allow-Credentials: true`.

---

**Q18. What is CORS?**
**A:** CORS (Cross-Origin Resource Sharing) is an HTTP-header mechanism that lets servers opt into allowing cross-origin requests from specific origins, bypassing the same-origin policy restrictions for reads.

---

**Q19. What is a preflight request?**
**A:** A preflight is an `OPTIONS` request the browser sends before certain cross-origin requests (non-simple methods like PUT/DELETE, or custom headers) to verify the server allows the actual request.

---

**Q20. What is `AbortController`?**
**A:** `AbortController` allows cancelling an in-progress fetch request by calling `abort()`, which rejects the fetch promise with an `AbortError`. Use it to cancel requests when components unmount.

---

**Q21. What is exponential backoff?**
**A:** Exponential backoff increases the delay between retry attempts exponentially (e.g., 1s, 2s, 4s, 8s), usually with jitter (randomness) to prevent thundering herds.

---

**Q22. What requests are safe to retry?**
**A:** Idempotent requests (GET, PUT, DELETE) and requests with an idempotency key. Avoid retrying non-idempotent POST requests (e.g., payments) without a dedup key, as it may cause duplicate side effects.

---

**Q23. What is WebSocket?**
**A:** WebSocket is a full-duplex, persistent connection over a single TCP connection, initiated via HTTP upgrade. It enables bidirectional real-time communication (chat, games, collaboration).

---

**Q24. What is Server-Sent Events (SSE)?**
**A:** SSE is a one-way, server-to-client streaming protocol over HTTP with `text/event-stream`. It is simpler than WebSocket for server-initiated updates (notifications, tickers) and reconnects automatically.

---

**Q25. What is `EventSource`?**
**A:** `EventSource` is the browser API for consuming Server-Sent Events. It connects to an SSE endpoint and dispatches `message` and named events as data arrives.

---

**Q26. What is XMLHttpRequest (XHR)?**
**A:** XHR is the older API for HTTP requests, using event callbacks instead of Promises. It supports upload progress tracking natively, unlike Fetch. Use Fetch for new code.

---

**Q27. What is `FormData`?**
**A:** `FormData` is an API for constructing key/value pairs representing form fields and files, used with `fetch` to submit forms or upload files. The browser sets the multipart `Content-Type` automatically.

---

**Q28. What is `Referer` header?**
**A:** `Referer` (misspelled in the spec) indicates the address of the previous page from which a link to the current page was followed. Used for analytics and CSRF protection, but can leak sensitive URLs.

---

**Q29. What is `Origin` header?**
**A:** `Origin` indicates the origin (scheme + host + port) making a cross-origin request. Servers use it in CORS to decide whether to allow the request.

---

**Q30. What is `navigator.onLine`?**
**A:** `navigator.onLine` is a boolean indicating whether the browser believes it is online. It is unreliable (may be true on a captive portal). Listen to `online`/`offline` events and verify with actual requests.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you handle authentication token refresh transparently?**
**A:** Store a short-lived access token and a long-lived refresh token (in `HttpOnly` cookies). On a 401 response, call the refresh endpoint once, store the new access token, and retry the original request. If refresh fails, log the user out.

---

**Q32. What is the difference between `cache: 'force-cache'` and `cache: 'no-cache'` in fetch?**
**A:** `force-cache` uses the cached response if available, even if stale. `no-cache` always revalidates with the server (conditional request) before using the cache.

---

**Q33. What is `stale-while-revalidate`?**
**A:** A `Cache-Control` extension that allows a cache to serve a stale response immediately while asynchronously fetching a fresh copy in the background, improving perceived performance.

---

**Q34. What is request/response body consumption limit?**
**A:** A response body (or request body) can be consumed only once (via `json()`, `text()`, `blob()`, etc.). To reuse, clone the response: `response.clone()`.

---

**Q35. What is `ReadableStream` and how is it related to fetch?**
**A:** `response.body` is a `ReadableStream` that lets you read the response body in chunks as they arrive, useful for large downloads or streaming JSON without waiting for the full body.

---

**Q36. How do you prevent duplicate form submissions on slow networks?**
**A:** Disable the submit button on click, use an idempotency key on POST requests, show a loading state, and re-enable only after the request settles (success or error).

---

**Q37. What is `AbortError` and when does it occur?**
**A:** `AbortError` is thrown when a fetch request is aborted via `AbortController.abort()`. Check `error.name === 'AbortError'` to distinguish cancellations from real failures.

---

**Q38. What is a service worker's role in networking?**
**A:** A service worker is a background script that intercepts network requests, enabling offline caching (Cache API), custom caching strategies, push notifications, and background sync independent of the page.

---

**Q39. How do you debug a CORS issue?**
**A:** Check the Network tab for the failed request and the console error. Verify the server sends `Access-Control-Allow-Origin` matching your origin. For credentialed requests, ensure the origin is echoed exactly (not `*`) and `Access-Control-Allow-Credentials: true` is present. Check preflight (`OPTIONS`) responses too.

---

**Q40. What is `navigator.sendBeacon`?**
**A:** `sendBeacon` asynchronously sends a small amount of data to a server without delaying page unload, ideal for analytics/telemetry on page exit. It is non-blocking and guaranteed to complete.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A frontend API request works locally but fails with a CORS error in production. What do you check?**
**A:**
1. Compare the origin in production vs. local (different domain/port/protocol).
2. Verify the production server sends `Access-Control-Allow-Origin` matching the production frontend origin (not `*` if credentials are used).
3. Check if the production API is behind a proxy/CDN that strips or alters CORS headers.
4. If credentials are needed, confirm `credentials: 'include'` is set and the server echoes the origin + `Access-Control-Allow-Credentials: true`.
5. Contact the API team or configure a same-origin proxy to avoid CORS entirely.

---

**Q42. A fetch request hangs indefinitely and never resolves. How do you fix it?**
**A:**
1. Wrap the fetch with `AbortController` and a timeout (`setTimeout(() => controller.abort(), 5000)`).
2. Catch `AbortError` and show a user-friendly timeout message.
3. Investigate the server side: Is the endpoint slow or stuck? Check server logs and timeouts.
4. Consider whether the request should be retried or surfaced as an error to the user.

---

**Q43. A user submits a form twice because the first response was slow, creating duplicate orders. How do you prevent this?**
**A:**
1. Disable the submit button immediately on click and show a loading state.
2. Send an idempotency key with the POST request (client-generated UUID).
3. On the server, reject duplicate idempotency keys and return the original response.
4. Re-enable the button only after the request settles (success or error).
5. Optionally, redirect to a confirmation page after success so resubmission isn't possible.

---

**Q44. Your API responses are large and slow to parse with `response.json()`. How do you optimize?**
**A:**
1. Request only needed fields via sparse fieldsets (`?fields=id,name`) if the API supports it.
2. Paginate large collections instead of returning everything.
3. Compress responses (server enables gzip/Brotli).
4. Cache responses with appropriate `Cache-Control` and ETags.
5. For very large payloads, consider streaming (`response.body` as `ReadableStream`) or binary formats (Protocol Buffers) instead of JSON.

---

**Q45. You need to send analytics data when a user leaves the page without delaying navigation. How do you do it?**
**A:**
1. Use `navigator.sendBeacon('/api/analytics', data)` — it sends asynchronously and is guaranteed to complete even after page unload.
2. Listen to `pagehide` or `visibilitychange` (more reliable than `beforeunload` on modern browsers).
3. Keep the payload small (a few KB max).
4. Fall back to a synchronous `fetch` with `keepalive: true` if `sendBeacon` is unavailable.

---

## 21. Glossary

| Term | Meaning |
|------|---------|
| **HTTP** | Hypertext Transfer Protocol — application-layer protocol for web communication |
| **HTTPS** | HTTP over TLS — encrypted and authenticated traffic |
| **Fetch API** | Modern browser API for HTTP requests, returning Promises |
| **XMLHttpRequest** | Legacy HTTP request API using event callbacks |
| **CORS** | Cross-Origin Resource Sharing — controlled cross-origin access |
| **Preflight** | `OPTIONS` request before certain cross-origin requests |
| **ETag** | Opaque validator for cached resource validation |
| **Cache-Control** | Header defining caching behavior |
| **AbortController** | API to cancel in-progress fetch requests |
| **WebSocket** | Full-duplex persistent connection over TCP |
| **SSE** | Server-Sent Events — server-to-client streaming over HTTP |
| **FormData** | API for constructing form key/value pairs and file uploads |
| **Idempotency key** | Client-generated ID to detect duplicate request processing |
| **Exponential backoff** | Retry delay increasing exponentially with jitter |
| **sendBeacon** | Asynchronous data send guaranteed to complete on page exit |
| **TTFB** | Time to First Byte — server response time |

---

## 22. Further Reading

- *High Performance Browser Networking* — Ilya Grigorik (https://hpbn.co)
- [MDN Web Docs — Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API)
- [MDN Web Docs — HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP)
- [MDN Web Docs — CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
- [MDN Web Docs — WebSocket](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)
- [MDN Web Docs — Server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)
- [Web Vitals — web.dev](https://web.dev/vitals/)
- [HTTP/2 explained](https://http2.explained/)

---

### ✅ Summary

> **HTTP** is the backbone of frontend–server communication. Use the Fetch API for requests, always check `response.ok` (fetch doesn't reject on HTTP errors), handle authentication via tokens or `HttpOnly` cookies with `credentials: 'include'`, and cache responses with `Cache-Control`/ETags. Implement timeouts and retries with exponential backoff, abort requests on unmount with `AbortController`, and choose WebSocket/SSE for real-time needs. Secure traffic with HTTPS, CORS, CSRF tokens, and CSP. Test with mocked fetch/MSW and debug with the DevTools Network panel.

*End of document.*

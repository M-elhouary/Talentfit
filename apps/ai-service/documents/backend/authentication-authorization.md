---
title: Authentication & Authorization
topic: auth
role: backend
license_note: Original engineering handbook material.
---

# Authentication & Authorization — A Complete Guide

> **Author's note:** This document is a self-contained reference on authentication and authorization for backend engineers. It covers the distinction between authN and authZ, session-based auth, JWTs, OAuth2 and OpenID Connect, API keys, RBAC/ABAC/ReBAC, password hashing, multi-factor authentication, single sign-on, token revocation, common vulnerabilities, and production patterns. It assumes familiarity with HTTP and REST basics but goes deep enough to be useful for designing and securing production identity systems. A large Q&A section follows the body.

---

## Table of Contents

1. [AuthN vs AuthZ](#1-authn-vs-authz)
2. [Authentication Factors](#2-authentication-factors)
3. [Session-Based Authentication](#3-session-based-authentication)
4. [JSON Web Tokens (JWT)](#4-json-web-tokens-jwt)
5. [OAuth2 Framework](#5-oauth2-framework)
6. [OpenID Connect (OIDC)](#6-openid-connect-oidc)
7. [API Keys and Machine Auth](#7-api-keys-and-machine-auth)
8. [Password Storage and Hashing](#8-password-storage-and-hashing)
9. [Multi-Factor Authentication (MFA)](#9-multi-factor-authentication-mfa)
10. [Single Sign-On (SSO)](#10-single-sign-on-sso)
11. [Authorization Models: RBAC, ABAC, ReBAC](#11-authorization-models-rbac-abac-rebac)
12. [Token Lifecycle and Revocation](#12-token-lifecycle-and-revocation)
13. [Common Vulnerabilities](#13-common-vulnerabilities)
14. [Secure Token Storage and Transmission](#14-secure-token-storage-and-transmission)
15. [Identity Providers and Social Login](#15-identity-providers-and-social-login)
16. [Authentication in Distributed Systems](#16-authentication-in-distributed-systems)
17. [Practical Examples](#17-practical-examples)
18. [Questions & Answers](#18-questions--answers)
19. [Glossary](#19-glossary)
20. [Further Reading](#20-further-reading)

---

## 1. AuthN vs AuthZ

**Authentication (AuthN)** answers: "Who are you?" It verifies the identity of a user, service, or device.

**Authorization (AuthZ)** answers: "What are you allowed to do?" It checks whether an authenticated principal may perform an action on a resource.

```
User ──login──► [AuthN: verify password/MFA] ──► Session/Token issued
                                             │
                                             ▼
                          Request arrives with token
                                             │
                                             ▼
                          [AuthZ: check role/permission on resource]
                                             │
                      Allowed ────────────► 200 OK + data
                      Denied  ────────────► 403 Forbidden
```

| | Question | Example |
|---|----------|---------|
| **AuthN** | Who is the caller? | Validating a JWT signature and expiration |
| **AuthZ** | Can the caller do this? | Checking `req.user.role === 'admin'` before deleting |

> **Rule:** Always authenticate before authorizing. AuthZ decisions are meaningless without a trusted identity.

---

## 2. Authentication Factors

Authentication factors are categories of evidence used to prove identity.

| Factor | Description | Examples |
|--------|-------------|----------|
| **Something you know** | Knowledge | Password, PIN, security question |
| **Something you have** | Possession | Phone, security key, authenticator app, token |
| **Something you are** | Inheritance (biometric) | Fingerprint, face ID, iris scan |
| **Somewhere you are** | Location | IP geolocation, GPS |
| **Something you do** | Behavior | Typing rhythm, gesture |

**Single-factor authentication (1FA)** uses one factor (usually a password). **Multi-factor authentication (MFA)** requires two or more independent factors — significantly stronger against phishing and credential theft.

> **Recommendation:** Require MFA for privileged accounts (admins, support engineers) and encourage it for all users.

---

## 3. Session-Based Authentication

Session-based auth is stateful: the server creates a session record after login and sends a session ID to the client, typically in a cookie.

### Session flow

```
1. POST /login  {username, password}  ─────────────────────► Server
                                                              │
                                                              │ (verify credentials)
                                                              │ (create session row in DB/Redis)
2. ←────────────────  Set-Cookie: session_id=abc; HttpOnly; Secure; SameSite=Lax
   Browser receives cookie
                                                              │
3. GET /profile  Cookie: session_id=abc  ───────────────────► Server
                                                              │
                                                              │ (lookup session_id → user)
                                                              │ (attach user to request)
4. ←────────────────  200 OK + user data
```

### Session storage options

| Storage | Pros | Cons |
|---------|------|------|
| **In-memory** | Fast, simple | Doesn't survive restarts; doesn't scale to multiple servers |
| **Redis / Memcached** | Fast, shared across servers, TTL support | Extra infrastructure |
| **Database** | Durable, simple | Slower; every request hits DB unless cached |

### Session security attributes

```http
Set-Cookie: session_id=abc123; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600
```

| Attribute | Purpose |
|-----------|---------|
| `HttpOnly` | JavaScript cannot read the cookie (mitigates XSS theft) |
| `Secure` | Cookie sent only over HTTPS |
| `SameSite=Lax/Strict` | Controls cross-site cookie sending (mitigates CSRF) |
| `Max-Age` / `Expires` | Session lifetime in seconds |
| `Path` / `Domain` | Scope of the cookie |

### Session lifecycle

- **Creation:** on successful login, generate a cryptographically random session ID, store it server-side with user ID and expiry.
- **Validation:** on each request, look up the session ID; if missing or expired, return `401`.
- **Renewal:** optionally extend expiry on activity (sliding expiration).
- **Invalidation:** delete session on logout, password change, or suspicious activity (invalidate all sessions for a user).

> **Caveat:** Session cookies are automatically sent by browsers on every request to the domain, including cross-origin requests. This makes them convenient but vulnerable to CSRF unless protected with `SameSite` and anti-CSRF tokens.

---

## 4. JSON Web Tokens (JWT)

A JWT is a compact, self-contained token that carries claims (information about the subject) and is digitally signed so the recipient can verify integrity.

### JWT structure

```
Header.Payload.Signature
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.   ← Header (alg, typ)
eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsaWNlIiwiZXhwIjoxNzA0MDYwODAwfQ.   ← Payload (claims)
SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c   ← Signature
```

| Part | Content | Example |
|------|---------|---------|
| **Header** | Algorithm, token type | `{"alg":"HS256","typ":"JWT"}` |
| **Payload** | Claims | `sub`, `name`, `role`, `exp`, `iat` |
| **Signature** | HMAC or digital signature | `HMACSHA256(base64(header)+"."+base64(payload), secret)` |

### Common claims

| Claim | Meaning |
|-------|---------|
| `sub` | Subject (user ID) |
| `iss` | Issuer |
| `aud` | Audience (intended recipient) |
| `exp` | Expiration time (Unix timestamp) |
| `nbf` | Not before |
| `iat` | Issued at |
| `jti` | JWT ID (unique identifier, for revocation) |
| `scope` / `roles` | Authorizations |

### JWT verification

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

The server verifies the signature with the secret key (symmetric, HS256) or public key (asymmetric, RS256), then checks `exp`, `iss`, `aud`.

### JWT pros and cons

| Pros | Cons |
|------|------|
| Stateless — no server-side session store | Cannot easily revoke (must wait for expiry or use a blocklist) |
| Scales horizontally — any service with the key can verify | Larger than session IDs (payload is in the token) |
| Good for APIs, mobile, SSO | Payload is base64-encoded, not encrypted (don't put secrets in it) |
| Decentralized trust (OIDC) | Key rotation complexity |

> **Caveat:** JWTs are bearer tokens. Anyone who possesses a valid JWT can use it. Protect them carefully and use short lifetimes.

---

## 5. OAuth2 Framework

**OAuth2** is an authorization framework (not authentication) that lets a third-party application obtain limited access to a user's resources on another service, without sharing the user's password.

### Roles

| Role | Description |
|------|-------------|
| **Resource Owner** | The user who owns the data |
| **Client** | The application requesting access |
| **Resource Server** | The API hosting the protected resources |
| **Authorization Server** | The server that authenticates the user and issues tokens |

### OAuth2 grant flows

| Grant | Use case | Description |
|-------|----------|-------------|
| **Authorization Code** | Server-side web apps | Most secure; user authenticates on auth server, gets code, client exchanges code for tokens |
| **Implicit** | Legacy SPA (deprecated) | Token returned directly in URL fragment — insecure |
| **Client Credentials** | Machine-to-machine | Client authenticates with its own credentials (no user) |
| **Password** | Legacy trusted apps | User gives password to client — avoid |
| **Refresh Token** | Long-lived access | Client uses refresh token to get new access tokens |

### Authorization Code flow (recommended for web apps)

```
1. Client redirects user to auth server:
   GET /authorize?response_type=code&client_id=X&redirect_uri=Y&scope=read&state=Z

2. User authenticates and consents on auth server

3. Auth server redirects back with code:
   GET https://client.example.com/callback?code=ABC&state=Z

4. Client exchanges code for tokens (client authenticates):
   POST /token  grant_type=authorization_code&code=ABC&redirect_uri=Y
   → { access_token, refresh_token, expires_in }

5. Client calls resource server with access token:
   GET /api/profile  Authorization: Bearer <access_token>
```

`state` is a CSRF protection parameter — the client generates a random value and verifies it on callback.

### OAuth2 vs OIDC

- **OAuth2** = delegation/authorization ("this app can access your photos").
- **OpenID Connect** = authentication layered on OAuth2 ("this user is Alice, ID: 123") — adds an `id_token` JWT and `/userinfo` endpoint.

> **Recommendation:** Use OpenID Connect for sign-in, not raw OAuth2, when you need to know *who* the user is.

---

## 6. OpenID Connect (OIDC)

**OIDC** is an identity layer on top of OAuth2. It standardizes how clients learn the identity of the authenticated user.

### OIDC flow (Authorization Code + PKCE for public clients)

For SPAs and mobile apps (which cannot keep secrets), use the **Authorization Code flow with PKCE** (Proof Key for Code Exchange):

1. Client generates `code_verifier` (random) and `code_challenge` = base64url(SHA256(verifier)).
2. Redirect to auth server with `code_challenge` and `code_challenge_method=S256`.
3. User authenticates and consents.
4. Auth server returns `code`.
5. Client exchanges `code` + `code_verifier` for tokens.
6. Auth server verifies `SHA256(verifier)` matches `challenge`, issues `access_token`, `refresh_token`, `id_token`.

### ID Token

The `id_token` is a JWT containing user claims (`sub`, `name`, `email`, `email_verified`, `picture`). The client verifies its signature and reads user info without calling an endpoint.

```json
{
  "iss": "https://accounts.example.com",
  "sub": "1234567890",
  "aud": "my-client-id",
  "exp": 1704060800,
  "iat": 1704057200,
  "name": "Alice Smith",
  "email": "alice@example.com",
  "email_verified": true
}
```

### OIDC discovery

```
GET https://accounts.example.com/.well-known/openid-configuration
→ { authorization_endpoint, token_endpoint, jwks_uri, ... }
```

Clients use JWKS URI to fetch public keys for signature verification.

---

## 7. API Keys and Machine Auth

**API keys** are static secrets used to authenticate applications, services, or scripts (no human user involved).

### API key design

| Property | Recommendation |
|----------|----------------|
| Format | Prefix + random (`sk_live_550e8400...`) |
| Entropy | At least 128 bits of randomness |
| Storage | Hash (bcrypt/argon2) in DB — never plaintext |
| Transmission | `Authorization: Bearer <key>` or `X-API-Key: <key>` |
| Scope | Limit to specific resources/operations |
| Rotation | Rotate periodically and on compromise |

### API key vs JWT vs Session

| | Best for | Drawback |
|---|----------|----------|
| **API Key** | Server-to-server, cron jobs, integrations | Static secret; compromise lasts until rotation |
| **JWT** | APIs, mobile, SSO, federated access | No easy revocation; larger payload |
| **Session** | Browser web apps | Cookie CSRF risk; server-side store required |

> **Best practice:** Issue separate API keys per integration, with least-privilege scopes, and allow users to view/regenerate them in account settings.

---

## 8. Password Storage and Hashing

Never store plaintext passwords. Store only a salted hash.

### Recommended algorithms

| Algorithm | Recommendation | Notes |
|-----------|----------------|-------|
| **Argon2id** | ✅ Best choice (winner of PHC) | Memory-hard, resistant to GPU/ASIC attacks |
| **bcrypt** | ✅ Good | Widely supported, 72-byte input limit |
| **scrypt** | ✅ Good | Memory and CPU intensive |
| **PBKDF2** | ⚠️ Acceptable | CPU-only; easier for GPU attackers than Argon2 |
| **SHA-256 / MD5 / SHA1** | ❌ Never | Fast, trivially cracked; no built-in salt/work factor |

### Hashing example (Node.js with bcrypt)

```javascript
const bcrypt = require('bcrypt');

async function hashPassword(plain) {
  const saltRounds = 12; // cost factor
  return bcrypt.hash(plain, saltRounds);
}

async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

// Store `hash` in the database. Never store `plain`.
```

### Password policy

- Minimum length (12+ characters recommended).
- No complexity rules that frustrate users (NIST guidance: length > complexity).
- Check against known breached password lists (HaveIBeenPwned API).
- Allow password managers (no `maxlength`, allow paste).
- Hash with a server-side pepper (an additional secret stored outside the DB) for defense in depth.

---

## 9. Multi-Factor Authentication (MFA)

MFA requires two or more independent factors. Common second factors:

| Method | Description | Strength |
|--------|-------------|----------|
| **TOTP** (Time-based One-Time Password) | App generates 6-digit code every 30s (Google Authenticator, Authy) | Good |
| **SMS OTP** | Code sent via SMS | Weak (SIM swapping, SS7 attacks) |
| **Push notification** | App prompts user to approve (Duo, Okta Verify) | Good, but phishable |
| **WebAuthn / Passkeys** | Hardware key or device biometric (FIDO2) | Strongest — phishing-resistant |
| **Email magic link** | Link sent to email | Depends on email security |

### TOTP flow (simplified)

```
1. Enable MFA:
   Server generates secret key, shows QR code (otpauth:// URI)
   User scans with authenticator app

2. Login:
   User enters username + password (factor 1)
   Server asks for 6-digit code (factor 2)
   User opens app, enters code
   Server verifies: TOTP(secret, current_time_window) == code
```

> **Recommendation:** Offer WebAuthn/passkeys as the strongest option, TOTP as a solid alternative, and avoid SMS OTP for high-security accounts.

---

## 10. Single Sign-On (SSO)

SSO lets a user authenticate once and access multiple applications without re-entering credentials.

### SSO models

| Model | Description |
|-------|-------------|
| **Identity Provider (IdP)** | Central auth service (Okta, Azure AD, Google Workspace, Keycloak) |
| **Service Provider (SP)** | Application that trusts the IdP |
| **SAML** | XML-based SSO standard (enterprise legacy) |
| **OIDC** | Modern JSON/JWT-based SSO (recommended) |

### OIDC SSO flow

```
User visits App A ─────────► redirects to IdP
                                │
                                ▼
                            IdP login (if not already)
                                │
                                ▼
                            IdP redirects back with code
                                │
                                ▼
App A exchanges code for tokens ─────►
                                │
                                ▼
User visits App B ─────────► redirects to IdP
                                │
                                ▼
                            IdP has session → immediate redirect back
                                │
                                ▼
                            App B gets tokens without new login
```

> **Benefit:** One credential set, central revocation, audit logging, MFA enforcement in one place.

---

## 11. Authorization Models: RBAC, ABAC, ReBAC

### RBAC (Role-Based Access Control)

Permissions are assigned to roles; users are assigned roles.

| Concept | Example |
|---------|---------|
| Role | `admin`, `editor`, `viewer` |
| Permission | `orders:read`, `orders:write`, `users:delete` |
| User → Role | Alice is `admin` |
| Role → Permission | `admin` has `orders:delete` |

```sql
CREATE TABLE roles (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE permissions (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE role_permissions (
    role_id      BIGINT NOT NULL REFERENCES roles(id),
    permission_id BIGINT NOT NULL REFERENCES permissions(id),
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_roles (
    user_id BIGINT NOT NULL REFERENCES users(id),
    role_id BIGINT NOT NULL REFERENCES roles(id),
    PRIMARY KEY (user_id, role_id)
);
```

### ABAC (Attribute-Based Access Control)

Access decided by attributes of subject, resource, action, and environment.

```
IF user.department == resource.department
AND user.clearance >= resource.classification
AND time is business_hours
THEN allow
```

More flexible than RBAC but more complex to implement and audit.

### ReBAC (Relationship-Based Access Control)

Access based on relationships between entities (used by Google Zanzibar, document sharing).

```
Alice can edit Document X because Alice is the owner of Folder Y, and Document X is in Folder Y.
```

Good for collaborative apps, file systems, social graphs.

### Choosing

| Model | Best for |
|-------|----------|
| **RBAC** | Most business applications; simple, auditable |
| **ABAC** | Fine-grained, context-aware (finance, healthcare) |
| **ReBAC** | Collaboration, content sharing, social features |

Many systems combine: RBAC for coarse roles + ReBAC for resource ownership.

---

## 12. Token Lifecycle and Revocation

### Access tokens

- Short-lived (5 minutes to 1 hour).
- Stateless (JWT) or opaque (random string + server lookup).
- Sent on every request.

### Refresh tokens

- Long-lived (days to weeks).
- Stored securely (HttpOnly cookie, secure storage).
- Used to obtain new access tokens without re-authentication.
- Rotated on use (new refresh token issued, old revoked) to detect token theft.

### Revocation strategies

| Strategy | Mechanism | Trade-off |
|----------|-----------|-----------|
| **Short expiry** | Access tokens expire quickly | Reduced window of abuse; more refresh requests |
| **Blocklist** | Store revoked token IDs (jti) in Redis with TTL | Extra lookup per request; bounded by TTL |
| **Allowlist** | Store active session/token IDs | Lookup per request; stateful |
| **Rotation + reuse detection** | Refresh token rotation; detect reused (stolen) tokens | Good for refresh tokens; complex |

### Revocation example (Redis blocklist)

```javascript
// On logout or compromise
await redis.set(`blocklist:${jti}`, '1', 'EX', 3600); // TTL = remaining token life

// On each request (middleware)
const blocked = await redis.get(`blocklist:${tokenJti}`);
if (blocked) return res.status(401).json({ error: 'token revoked' });
```

---

## 13. Common Vulnerabilities

| Vulnerability | Cause | Defense |
|--------------|-------|---------|
| **Credential stuffing** | Attackers reuse breached passwords | Rate limit, MFA, breach-password lists, CAPTCHA |
| **Password spraying** | Few passwords against many accounts | Rate limit per IP and per account, lockout |
| **Session fixation** | Attacker sets session ID before login | Regenerate session ID on login |
| **CSRF** | Browser auto-sends cookies on cross-site requests | `SameSite` cookies, anti-CSRF tokens, `Origin` checks |
| **XSS stealing tokens** | Token accessible via JavaScript | `HttpOnly` cookies, CSP |
| **JWT alg:none** | Server accepts unsigned tokens | Explicitly reject `alg: none`; use RS256 |
| **Token replay** | Stolen JWT used before expiry | Short expiry, blocklist, bind token to device/IP where possible |
| **OAuth2 state missing** | CSRF on OAuth redirect | Always use and validate `state` parameter |
| **Open redirect** | `redirect_uri` not validated | Whitelist exact redirect URIs |

---

## 14. Secure Token Storage and Transmission

### In the browser

| Storage | Vulnerable to XSS? | Vulnerable to CSRF? | Recommendation |
|---------|-------------------|---------------------|----------------|
| `localStorage` / `sessionStorage` | ✅ Yes | ❌ No | Avoid for tokens |
| `HttpOnly` cookie | ❌ No | ✅ Yes | Use with `SameSite` + CSRF protection |
| Memory (JS variable) | ❌ No | ❌ No | Lost on refresh; good for SPAs with refresh tokens |

> **Best practice:** Store access tokens in `HttpOnly`, `Secure`, `SameSite=Lax` cookies. Use refresh tokens in the same way. Add anti-CSRF tokens for state-changing requests if not using `SameSite=Strict`.

### In mobile apps

- Use platform secure storage: iOS Keychain, Android EncryptedSharedPreferences / Keystore.
- Never store tokens in plain app preferences or shared files.

### On servers

- Store API keys and secrets in a secrets manager (HashiCorp Vault, AWS Secrets Manager, GCP Secret Manager).
- Never commit secrets to version control.
- Rotate secrets regularly.

### Transmission

- **Always HTTPS.** Never send tokens over HTTP.
- Use `Authorization: Bearer <token>` header for APIs.
- Avoid tokens in URLs (logged by proxies, browsers, servers).

---

## 15. Identity Providers and Social Login

### Social login (OIDC/OAuth2)

| Provider | Protocol | Common use |
|----------|----------|------------|
| Google | OIDC | Consumer apps |
| GitHub | OAuth2 (+OIDC optional) | Developer tools |
| Apple | OIDC | iOS/macOS apps |
| Microsoft / Azure AD | OIDC / SAML | Enterprise |
| Facebook | OAuth2 | Consumer social |

### Implementation pattern

```javascript
// OIDC login with Google
const redirect = `https://accounts.google.com/o/oauth2/v2/auth`
  + `?client_id=${GOOGLE_CLIENT_ID}`
  + `&redirect_uri=${REDIRECT_URI}`
  + `&response_type=code`
  + `&scope=openid%20email%20profile`
  + `&state=${randomState}`
  + `&code_challenge=${challenge}`
  + `&code_challenge_method=S256`;

// After callback, exchange code, verify id_token signature via Google JWKS,
// extract `sub` (Google user ID), create/link local account.
```

### Account linking

When a user signs in with Google and already has a local account with the same email:
- **Option A:** Auto-link if email is verified by Google.
- **Option B:** Require email verification or password to link (safer against account takeover if Google account is compromised).

---

## 16. Authentication in Distributed Systems

### Centralized token verification

Multiple services share a JWT signing key (symmetric) or public key (asymmetric). Each service verifies tokens independently — no central lookup needed for stateless JWTs.

### Session sharing across services

Option 1: Shared Redis store for sessions — all services look up session IDs in the same Redis.
Option 2: Central auth service issues short-lived JWTs; services verify locally.

### Service-to-service auth

- **mTLS:** Mutual TLS between services (strong, infrastructure-level).
- **JWT:** Service A signs a JWT with its service account key; Service B verifies.
- **API keys:** Simple but less auditable.

### Identity propagation

When Service A calls Service B on behalf of a user, forward the user's identity (e.g., `X-Forwarded-User` header or a downstream JWT) so Service B can enforce authZ for the original user.

---

## 17. Practical Examples

### 17.1 Session-based login (Express + redis)

```javascript
const express = require('express');
const session = require('express-session');
const RedisStore = require('connect-redis').default;
const redis = require('redis');
const bcrypt = require('bcrypt');

const app = express();
app.use(express.json());

let redisClient;
(async () => {
  redisClient = redis.createClient({ url: process.env.REDIS_URL });
  await redisClient.connect();
})();

app.use(session({
  store: new RedisStore({ client: redisClient }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
  }
}));

// Middleware: require auth
function requireAuth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'not authenticated' });
  next();
}

app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await getUserByUsername(username); // your DB lookup
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'invalid credentials' });
  }
  req.session.userId = user.id;
  req.session.regenerate((err) => { // regenerate ID to prevent fixation
    if (err) return res.status(500).json({ error: 'session error' });
    res.json({ ok: true });
  });
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ ok: true });
  });
});

app.get('/profile', requireAuth, (req, res) => {
  res.json({ userId: req.session.userId });
});

app.listen(3000);
```

### 17.2 JWT issue and verify (Node.js)

```javascript
const jwt = require('jsonwebtoken');

const ACCESS_SECRET = process.env.ACCESS_SECRET; // load from env/secrets manager
const REFRESH_SECRET = process.env.REFRESH_SECRET;

function issueTokens(user) {
  const payload = { sub: user.id, email: user.email, role: user.role };
  const accessToken = jwt.sign(payload, ACCESS_SECRET, {
    expiresIn: '15m',
    issuer: 'my-app',
    audience: 'my-api',
    jwtid: require('crypto').randomUUID()
  });
  const refreshToken = jwt.sign({ sub: user.id, jti: require('crypto').randomUUID() }, REFRESH_SECRET, {
    expiresIn: '7d'
  });
  return { accessToken, refreshToken };
}

function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET, { issuer: 'my-app', audience: 'my-api' });
}

// Usage in middleware:
// const decoded = verifyAccessToken(req.headers.authorization?.split(' ')[1]);
// req.user = decoded;
```

### 17.3 Password hash + verify

```javascript
const bcrypt = require('bcrypt');

async function register(password) {
  const hash = await bcrypt.hash(password, 12);
  await db.users.insert({ password_hash: hash });
}

async function login(password, storedHash) {
  return await bcrypt.compare(password, storedHash);
}
```

### 17.4 RBAC check middleware

```javascript
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'insufficient role' });
    }
    next();
  };
}

// app.get('/admin/users', requireAuth, requireRole('admin'), listUsers);
```

### 17.4 OAuth2 Authorization Code + PKCE (conceptual)

```
// Client generates verifier & challenge
verifier = randomBase64URL(96)
challenge = base64url(sha256(verifier))

// Redirect user
GET /authorize?response_type=code&client_id=X&redirect_uri=Y
          &scope=openid%20profile&state=S
          &code_challenge=C&code_challenge_method=S256

// After auth, callback returns code

// Exchange
POST /token
  grant_type=authorization_code
  &code=C
  &redirect_uri=Y
  &client_id=X
  &code_verifier=verifier
```

---

## 18. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is the difference between authentication and authorization?**
**A:** Authentication (AuthN) verifies identity — "Who are you?" Authorization (AuthZ) checks permissions — "What are you allowed to do?" AuthN always comes first.

---

**Q2. What is a session in web authentication?**
**A:** A session is server-side state created after login, identified by a session ID sent to the client (usually in a cookie). The server looks up the session on each request to know the user.

---

**Q3. What does `HttpOnly` do on a cookie?**
**A:** `HttpOnly` prevents JavaScript from reading the cookie, protecting session tokens from theft via XSS attacks.

---

**Q4. What does `SameSite=Lax` do on a cookie?**
**A:** `SameSite=Lax` restricts the cookie from being sent on cross-site requests (except top-level navigations), mitigating CSRF attacks while preserving normal navigation.

---

**Q5. What is a JWT?**
**A:** A JSON Web Token is a compact, URL-safe token with three parts (header, payload, signature). It carries claims about a subject and is signed so the recipient can verify integrity and authenticity.

---

**Q6. What are common JWT claims?**
**A:** `sub` (subject/user ID), `iss` (issuer), `aud` (audience), `exp` (expiration), `iat` (issued at), `jti` (unique token ID), `roles`/`scope`.

---

**Q7. What is OAuth2 used for?**
**A:** OAuth2 is an authorization framework that lets a third-party app obtain limited access to a user's resources on another service without the user sharing their password.

---

**Q8. What is OpenID Connect?**
**A:** OIDC is an authentication layer on top of OAuth2. It adds an `id_token` JWT and a `/userinfo` endpoint so clients can learn who the authenticated user is.

---

**Q9. What is a refresh token?**
**A:** A refresh token is a long-lived credential used to obtain new access tokens without requiring the user to re-authenticate. It enables short-lived access tokens.

---

**Q10. Why should you never store passwords in plaintext?**
**A:** If the database is breached, all passwords are immediately exposed. Instead, store salted hashes using a slow algorithm like Argon2id or bcrypt.

---

**Q11. What is MFA?**
**A:** Multi-factor authentication requires two or more independent factors (something you know, have, or are) to prove identity, making compromise much harder.

---

**Q12. What is an API key?**
**A:** An API key is a static secret used to authenticate an application or service (machine-to-machine), typically sent in an `Authorization` or `X-API-Key` header.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between stateful sessions and stateless JWTs?**
**A:** Sessions store state on the server (session ID → user lookup each request). JWTs carry claims in the token itself and are verified by signature — no server lookup needed, but harder to revoke.

---

**Q14. What is PKCE and why is it used?**
**A:** PKCE (Proof Key for Code Exchange) secures the OAuth2 authorization code flow for public clients (SPAs, mobile apps) that cannot keep secrets. It binds the authorization request to the token exchange using a code verifier/challenge.

---

**Q15. What is the `state` parameter in OAuth2?**
**A:** `state` is a random value the client sends in the authorization request and verifies on the callback. It prevents CSRF attacks on the OAuth redirect.

---

**Q16. What is an ID Token in OIDC?**
**A:** An ID Token is a JWT containing user claims (`sub`, `name`, `email`). It lets the client know the user's identity without calling a separate userinfo endpoint.

---

**Q17. What is token revocation and why is it hard with JWTs?**
**A:** Revocation invalidates a token before expiry. Stateless JWTs cannot be revoked by the server unless it checks a blocklist/allowlist on every request, which reduces their stateless advantage.

---

**Q18. What is a token blocklist?**
**A:** A blocklist (denylist) stores revoked token identifiers (e.g., JWT `jti`) in a fast store like Redis with a TTL matching token lifetime. The server checks it on each request.

---

**Q19. What is refresh token rotation?**
**A:** On each refresh, a new refresh token is issued and the old one revoked. If a refresh token is stolen and reused, reuse is detected and all tokens in the family are revoked.

---

**Q20. What is CSRF and how do cookies relate to it?**
**A:** CSRF (Cross-Site Request Forgery) tricks a victim's browser into sending a request with their cookies to another site. Defenses: `SameSite` cookies, anti-CSRF tokens, validating `Origin`/`Referer` headers.

---

**Q21. What is RBAC?**
**A:** RBAC (Role-Based Access Control) assigns permissions to roles and roles to users. It is simple and auditable, suitable for most business applications.

---

**Q22. What is ABAC?**
**A:** ABAC (Attribute-Based Access Control) makes decisions based on attributes of subject, resource, action, and environment (e.g., department, clearance, time of day).

---

**Q23. What is ReBAC?**
**A:** ReBAC (Relationship-Based Access Control) grants access based on relationships between entities (e.g., "Alice can edit this document because she owns the folder containing it").

---

**Q24. What is SSO?**
**A:** Single Sign-On lets users authenticate once with an identity provider and access multiple applications without logging in again.

---

**Q25. What is an Identity Provider (IdP)?**
**A:** An IdP is a central service that authenticates users and issues tokens/assertions that service providers trust (e.g., Okta, Azure AD, Google, Keycloak).

---

**Q26. What is a service provider (SP)?**
**A:** An SP is an application that relies on an IdP for authentication. It consumes tokens or SAML assertions to establish the user's identity.

---

**Q27. What is mTLS?**
**A:** mTLS (mutual TLS) requires both client and server to present certificates, providing strong authentication for service-to-service communication.

---

**Q28. What is the `aud` claim in a JWT?**
**A:** `aud` (audience) identifies the intended recipient of the token. A service should verify `aud` matches itself before accepting the token, preventing token reuse across services.

---

**Q29. What is a pepper in password hashing?**
**A:** A pepper is a secret value added to the password before hashing, stored separately from the database (e.g., in a secrets manager). It protects against offline cracking even if the DB is leaked.

---

**Q30. Why is SMS OTP considered weak for MFA?**
**A:** SMS OTP is vulnerable to SIM swapping, SS7 interception, and social engineering. App-based TOTP or WebAuthn passkeys are stronger.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you bind a JWT to a specific client or device?**
**A:** Include a device fingerprint or client ID in the JWT claims (`device_id`, `client_id`) and verify it on each request. Combine with refresh token rotation and blocklisting for stolen-token detection.

---

**Q32. What is the difference between symmetric and asymmetric JWT signing?**
**A:** Symmetric (HS256) uses one secret key to sign and verify — all verifiers must know the secret. Asymmetric (RS256/ES256) uses a private key to sign and a public key to verify — anyone with the public key can verify, only the issuer can sign.

---

**Q33. How do you handle logout with stateless JWTs?**
**A:** Stateless JWTs cannot be force-invalidated. Options: short expiry (minutes), a blocklist/allowlist checked per request, or moving to stateful opaque tokens/sessions if immediate revocation is required.

---

**Q34. What is token reuse detection and why does it matter?**
**A:** Token reuse detection flags when a refresh token is presented more than once — a sign it was stolen. On reuse, revoke the entire token family (all tokens descended from the original) and force re-authentication.

---

**Q35. How do you implement password reset securely?**
**A:** Generate a single-use, short-lived (15–60 min) reset token stored as a hash, send it via email, verify it on the reset endpoint, invalidate it after use, and require re-authentication of all sessions after password change.

---

**Q36. What is account enumeration and how do you prevent it?**
**A:** Account enumeration reveals whether an email/username exists (via different error messages or timing). Prevent by returning identical messages and timing for login and password reset regardless of whether the account exists.

---

**Q37. How do you propagate user identity across microservices?**
**A:** Forward the authenticated user's identity via a signed downstream JWT or a trusted header (`X-Forwarded-User`, `X-User-Id`) that internal services validate. Services trust the gateway, not the raw header from clients.

---

**Q38. What is a SAML assertion and how does it differ from a JWT?**
**A:** A SAML assertion is an XML-based security token used in enterprise SSO. JWTs are JSON-based, more compact, and preferred for modern web/mobile APIs; SAML is common in legacy enterprise environments.

---

**Q39. How do you secure an OAuth2 redirect URI?**
**A:** Register exact redirect URIs with the authorization server and validate them precisely (no wildcard subdomains, no open paths). Use the `state` parameter to bind requests to callbacks.

---

**Q40. What is a secrets manager and why use it?**
**A:** A secrets manager (AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault) stores API keys, database credentials, and signing keys with access control, audit logging, and rotation — better than environment variables or config files.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A user reports their account was accessed from an unknown device. How do you respond?**
**A:**
1. Immediately invalidate all sessions and refresh tokens for the user (blocklist all their token JTIs / delete session rows).
2. Force a password reset and revoke all API keys.
3. Check logs for the IP, device, and timestamp of the unknown access.
4. Enable MFA on the account and notify the user.
5. Review what data was accessed (audit logs) and assess impact.
6. Require re-authentication on all known devices.

---

**Q42. Your JWT access tokens are stolen via XSS because they were stored in localStorage. How do you fix it?**
**A:**
1. Move token storage to `HttpOnly`, `Secure`, `SameSite` cookies so JavaScript cannot read them.
2. Add a Content Security Policy to reduce XSS surface.
3. Rotate the signing key and revoke outstanding tokens (blocklist) if compromise is suspected.
4. Shorten access token lifetime (e.g., 5–15 minutes).
5. Fix the XSS vulnerability that allowed token exfiltration.

---

**Q43. You need to support both browser users and mobile users on the same API. How do you structure authentication?**
**A:**
1. **Browsers:** `HttpOnly`/`Secure`/`SameSite` cookies for session or JWT, plus CSRF protection.
2. **Mobile:** Access token in secure platform storage (Keychain/Keystore), sent via `Authorization: Bearer` header; refresh token similarly protected.
3. **Shared:** Same OIDC provider, same token format and validation, short-lived access tokens, refresh token rotation.
4. Never use cookies for mobile; never put tokens in URLs.

---

**Q44. An admin needs to impersonate a support user to debug an issue. How do you build this securely?**
**A:**
1. Require the admin to be authenticated and have an `impersonate` permission.
2. Generate a token clearly marked as impersonated (e.g., `actor: admin_id`, `sub: target_user_id`).
3. Log all impersonation events with actor, target, reason, and timestamp.
4. Limit impersonation duration (short expiry) and scope.
5. Notify the target user that impersonation occurred (where policy allows).
6. Audit regularly.

---

**Q45. Your API uses API keys for server-to-server integrations. A key is leaked on GitHub. How do you respond?**
**A:**
1. Immediately revoke the leaked key (mark inactive / delete).
2. Notify the integration owner and issue a new key.
3. Audit logs for usage of the leaked key after exposure.
4. Rotate the signing/secrets used if the key signed tokens.
5. Add pre-commit hooks and secret scanning (Gitleaks/TruffleHog) to prevent recurrence.
6. Consider requiring key names and rate limits per key.

---

## 19. Glossary

| Term | Meaning |
|------|---------|
| **AuthN** | Authentication — verifying identity ("Who are you?") |
| **AuthZ** | Authorization — checking permissions ("What can you do?") |
| **Session** | Server-side state identifying an authenticated user across requests |
| **JWT** | JSON Web Token — signed, claim-bearing token |
| **OAuth2** | Authorization framework for delegated access |
| **OIDC** | OpenID Connect — authentication layer on OAuth2 |
| **API Key** | Static secret for machine-to-machine authentication |
| **MFA** | Multi-factor authentication — two or more identity factors |
| **TOTP** | Time-based One-Time Password (6-digit, 30-second codes) |
| **SSO** | Single Sign-On — one login, multiple applications |
| **IdP** | Identity Provider — central authentication service |
| **SP** | Service Provider — application relying on an IdP |
| **RBAC** | Role-Based Access Control |
| **ABAC** | Attribute-Based Access Control |
| **ReBAC** | Relationship-Based Access Control |
| **Refresh Token** | Long-lived token used to obtain new access tokens |
| **PKCE** | Proof Key for Code Exchange — secures public OAuth clients |
| **CSRF** | Cross-Site Request Forgery attack |
| **mTLS** | Mutual TLS — both sides present certificates |

---

## 20. Further Reading

- *OAuth 2 in Action* — Justin Richer & Antonio Sanso
- *Web Application Security* — Andrew Hoffman
- *NIST SP 800-63B — Digital Identity Guidelines* (authentication & Lifecycle)
- [OAuth 2.0 Framework — RFC 6749](https://tools.ietf.org/html/rfc6749)
- [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)
- [JWT — RFC 7519](https://tools.ietf.org/html/rfc7519)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [FIDO2 / WebAuthn](https://fidoalliance.org/specs/)

---

### ✅ Summary

> **Authentication** verifies identity (passwords, sessions, JWTs, OAuth2/OIDC, MFA); **authorization** decides what that identity may do (RBAC, ABAC, ReBAC). Use sessions with `HttpOnly`/`Secure`/`SameSite` cookies for browser apps, short-lived JWTs with refresh tokens for APIs/mobile, and OIDC for SSO. Hash passwords with Argon2id/bcrypt, enforce MFA for privileged accounts, rotate and revoke tokens on compromise, and defend against CSRF, XSS, and token reuse. Machine auth uses API keys and/or mTLS with least-privilege scopes.

*End of document.*

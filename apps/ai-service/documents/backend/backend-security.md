---
title: Backend Security
topic: backend-security
role: backend
license_note: Original engineering handbook material.
---

# Backend Security — A Complete Guide

> **Author's note:** This document is a self-contained reference on backend security for backend engineers. It covers the OWASP Top 10, authentication and authorization flaws, injection attacks, broken access control, sensitive data exposure, security headers, secrets management, supply-chain security, secure SDLC, threat modeling, cryptography, API security, and incident response. It assumes familiarity with backend development (HTTP, databases, APIs) but goes deep enough to be useful for designing, building, and operating secure production services. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Backend Security](#1-introduction-to-backend-security)
2. [OWASP Top 10 (2021) Overview](#2-owasp-top-10-2021-overview)
3. [Injection Attacks](#3-injection-attacks)
4. [Broken Authentication](#4-broken-authentication)
5. [Broken Access Control](#5-broken-access-control)
6. [Sensitive Data Exposure](#6-sensitive-data-exposure)
7. [XML External Entity (XXE)](#7-xml-external-entity-xxe)
8. [Security Misconfiguration](#8-security-misconfiguration)
9. [Cross-Site Scripting (XSS) in Backend Context](#9-cross-site-scripting-xss-in-backend-context)
10. [Insecure Deserialization](#10-insecure-deserialization)
11. [Components with Known Vulnerabilities](#11-components-with-known-vulnerabilities)
12. [Insufficient Logging and Monitoring](#12-insufficient-logging-and-monitoring)
13. [Server-Side Request Forgery (SSRF)](#13-server-side-request-forgery-ssrf)
14. [Cryptography Fundamentals for Backends](#14-cryptography-fundamentals-for-backends)
15. [Secrets Management](#15-secrets-management)
16. [API Security](#16-api-security)
17. [Threat Modeling](#17-threat-modeling)
18. [Secure Software Development Lifecycle](#18-secure-sdlc)
19. [Security Headers](#19-security-headers)
20. [Practical Examples](#20-practical-examples)
21. [Questions & Answers](#21-questions--answers)
22. [Glossary](#22-glossary)
23. [Further Reading](#23-further-reading)

---

## 1. Introduction to Backend Security

**Backend security** is the practice of protecting server-side systems, data, and APIs from unauthorized access, modification, disclosure, and disruption. The backend is where sensitive data lives, so it is a primary target for attackers.

### CIA triad

| Principle | Meaning | Example control |
|-----------|---------|-----------------|
| **Confidentiality** | Data is accessible only to authorized parties | Encryption, access control, TLS |
| **Integrity** | Data is not altered improperly | Signatures, hashes, validation |
| **Availability** | Systems are operational when needed | Rate limiting, DDoS protection, backups |

### Security mindset

- **Assume breach:** design so that a single compromise doesn't cascade.
- **Least privilege:** every component and user gets only the access it needs.
- **Defense in depth:** layer controls so no single failure is catastrophic.
- **Never trust client input:** validate everything on the server.
- **Fail securely:** errors should deny access, not grant it.

> **Rule:** Security is not a feature added at the end; it is built into design, implementation, and operations.

---

## 2. OWASP Top 10 (2021) Overview

The OWASP Top 10 lists the most critical web application security risks.

| # | Risk | Backend relevance |
|---|------|-------------------|
| A01 | Broken Access Control | Users accessing others' data (IDOR), privilege escalation |
| A02 | Cryptographic Failures | Weak hashing, missing TLS, plaintext secrets |
| A03 | Injection | SQLi, NoSQLi, command injection, LDAPi |
| A04 | Insecure Design | Flawed business logic, missing threat modeling |
| A05 | Security Misconfiguration | Default passwords, verbose errors, open ports |
| A06 | Vulnerable and Outdated Components | Unpatched libraries, old frameworks |
| A07 | Identification and Authentication Failures | Weak passwords, session fixation, credential stuffing |
| A08 | Software and Data Integrity Failures | Unsigned updates, insecure deserialization |
| A09 | Security Logging and Monitoring Failures | No logs, no alerting, undetected breaches |
| A10 | Server-Side Request Forgery (SSRF) | Server tricked into calling internal services |

> Note: OWASP reordered risks in 2021; Broken Access Control moved to #1 because it is the most common and impactful.

---

## 3. Injection Attacks

Injection occurs when untrusted data is sent to an interpreter as part of a command or query, tricking it into executing unintended operations.

### SQL Injection (SQLi)

```
Vulnerable:
query = "SELECT * FROM users WHERE id = " + userId
-- userId = "1 OR 1=1" returns all rows

Safe (parameterized):
query = "SELECT * FROM users WHERE id = ?"
db.query(query, [userId])
```

| Injection type | Target | Example payload |
|----------------|--------|-----------------|
| **SQLi** | SQL database | `1; DROP TABLE users--` |
| **NoSQLi** | MongoDB/etc. | `{$gt: ""}` |
| **Command injection** | OS shell | `; rm -rf /` |
| **LDAP injection** | LDAP directory | `*)(uid=*))(|uid=*` |
| **Expression language injection** | App framework | `${7*7}` |

### Defenses

- Use **parameterized queries** / prepared statements everywhere. Never concatenate user input into queries.
- Use an ORM or query builder that parameterizes by default.
- Validate and sanitize input (allow-lists).
- Apply least privilege to database accounts (app DB user should not DROP tables).

```javascript
// Safe: parameterized query (Node.js/pg)
const res = await pool.query(
  'SELECT * FROM users WHERE id = $1',
  [userId]
)

// Unsafe: string concatenation (DO NOT DO)
const res = await pool.query(`SELECT * FROM users WHERE id = ${userId}`)
```

---

## 4. Broken Authentication

Authentication verifies identity. Broken authentication lets attackers steal credentials, session tokens, or impersonate users.

### Common failures

| Failure | Example |
|---------|---------|
| Credential stuffing | Using breached passwords from other sites |
| Weak passwords | No complexity/minimum length |
| Session fixation | Session ID not regenerated after login |
| Tokens in URLs | Tokens leaked via Referer logs |
| No MFA | Single factor only |
| Long-lived tokens | No expiration or rotation |

### Defenses

- Enforce password policy (length ≥ 12, check against breached lists).
- Use Argon2id/bcrypt/scrypt for password hashing (never plaintext or fast hashes).
- Implement rate limiting and account lockout on login failures.
- Regenerate session IDs after login and privilege changes.
- Use short-lived access tokens + refresh token rotation.
- Require MFA for privileged accounts.
- Send tokens only in `Authorization` headers or `HttpOnly` cookies — never URLs.

---

## 5. Broken Access Control

**Broken Access Control** (OWASP #1) means users can act outside their intended permissions.

### Common failures

| Failure | Example |
|---------|---------|
| **IDOR** | `GET /api/orders/123` returns another user's order |
| **Privilege escalation** | Regular user calls `POST /api/admin/users` |
| **Missing authZ on API** | Endpoint checks login but not ownership |
| **Insecure direct object references** | Predictable IDs allow enumeration |

### IDOR example

```
❌ GET /api/orders/101  → returns order belonging to user 42 (attacker is user 99)
✅ GET /api/orders/101  → check order.user_id == req.user.id or req.user.role == admin
```

### Defenses

- Enforce authorization on **every** request, not just at entry points.
- Use object-level checks (`order.owner_id == user.id`) not just role checks.
- Use indirect reference maps (opaque IDs instead of sequential DB IDs).
- Centralize authorization middleware so it cannot be forgotten.
- Test with multiple user roles (matrix testing).

```javascript
// Middleware: load resource and check ownership
app.get('/api/orders/:id', authenticate, async (req, res) => {
  const order = await db.orders.findById(req.params.id)
  if (!order) return res.status(404).json({ error: 'not found' })
  if (order.userId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'forbidden' })
  }
  res.json(order)
})
```

---

## 6. Sensitive Data Exposure

Sensitive data exposure is when data that should be protected (PII, credentials, health data, payment data) is transmitted or stored without adequate protection.

### Common failures

| Failure | Example |
|---------|---------|
| Data in transit over HTTP | No TLS |
| Passwords in plaintext | DB stores `password` column in plain |
| Secrets in code/config | API key committed to Git |
| Excessive data in response | API returns full user record including password hash |
| Logs containing PII | Email addresses in plain log files |
| Backups unencrypted | Database dump on unencrypted disk |

### Defenses

- Encrypt data in transit with TLS 1.2+ (prefer 1.3).
- Encrypt data at rest (database encryption, encrypted backups).
- Hash passwords with Argon2id/bcrypt; never store plaintext.
- Mask PII in logs (email → `***@***.com`).
- Return only needed fields in API responses (sparse fieldsets).
- Classify data (public, internal, confidential, restricted) and apply controls by class.
- Encrypt backups and test restore.

---

## 7. XML External Entity (XXE)

XXE targets XML parsers that process external entity references, allowing disclosure of local files, SSRF, or denial of service.

### Vulnerable XML

```xml
<!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>
<root>&xxe;</root>
```

### Defenses

- Disable external entities and DTD processing in XML parsers.
- Use simpler data formats (JSON) where possible.
- Keep XML libraries patched.
- Use `disable-java` / secure parser configurations per language.

```java
// Java example: disable external entities
DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
```

---

## 8. Security Misconfiguration

Security misconfiguration is the most common issue: default accounts, unnecessary features, verbose error messages, open permissions.

### Common failures

| Failure | Example |
|---------|---------|
| Default credentials | `admin/admin` left active |
| Unnecessary services | FTP, Telnet running |
| Verbose errors | Stack traces returned to clients |
| Default accounts not removed | Sample users in production |
| Open cloud storage | Public S3 bucket |
| Missing security headers | No CSP, HSTS |

### Defenses

- Remove default accounts and change default passwords.
- Disable unused features, ports, and services.
- Return generic error messages to clients; log details server-side.
- Harden configurations (CIS benchmarks).
- Use infrastructure as code with security scans (Checkov, tfsec).
- Set security headers (see Section 19).

---

## 9. Cross-Site Scripting (XSS) in Backend Context

XSS is primarily a frontend issue, but backends enable it by serving unescaped user content or reflecting input in responses.

### Backend responsibilities

- Validate and sanitize input.
- Contextually encode output (HTML, JavaScript, CSS, URL contexts).
- Set `Content-Type` correctly and `X-Content-Type-Options: nosniff`.
- Use `Content-Security-Policy` to limit script sources.

```javascript
// Safe: contextual encoding (Node.js example)
const escapeHtml = (unsafe) =>
  unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")

res.send('<div>' + escapeHtml(userInput) + '</div>')
```

> **Note:** Modern frameworks (React, Vue, Angular) auto-escape by default; avoid `dangerouslySetInnerHTML` and similar escape hatches.

---

## 10. Insecure Deserialization

Deserializing untrusted data can lead to remote code execution, replay attacks, or privilege escalation if the deserializer instantiates arbitrary classes.

### Example (Java)

```java
// Dangerous: deserializing untrusted data
ObjectInputStream ois = new ObjectInputStream(input);
Object obj = ois.readObject();  // can execute arbitrary code
```

### Defenses

- Avoid deserializing untrusted data; use JSON or protobuf with strict schemas.
- If deserialization is required, use allow-lists of permitted classes.
- Sign and verify serialized data integrity before deserializing.
- Run deserialization in a sandboxed, low-privilege process.

---

## 11. Components with Known Vulnerabilities

Using libraries, frameworks, or containers with known CVEs.

### Defenses

- Generate and review SBOMs (Software Bill of Materials).
- Scan dependencies in CI (Snyk, Dependabot, OWASP Dependency-Check, Trivy).
- Pin dependency versions; update regularly.
- Remove unused dependencies.
- Subscribe to security advisories for your stack.

```bash
# Example: npm audit
npm audit
npm audit fix

# Example: pip
pip install safety
safety check

# Example: Docker image scan
trivy image myapp:1.0
```

---

## 12. Insufficient Logging and Monitoring

Without logs and monitoring, attacks go undetected until damage is done.

### Common failures

| Failure | Example |
|---------|---------|
| No login/logout logs | Can't trace account takeover |
| Failed auth not logged | Brute force invisible |
| Logs not centralized | Can't correlate across services |
| No alerting on anomalies | Breach discovered weeks later |
| Logs containing PII | Compliance violation |

### Defenses

- Log authentication events (success/fail), authorization failures, admin actions, data exports.
- Centralize logs (ELK, Loki, Datadog).
- Alert on anomalies (spike in 401s, 403s, errors).
- Retain logs per compliance requirements.
- Do not log secrets or PII.

---

## 13. Server-Side Request Forgery (SSRF)

SSRF tricks a server into making requests to internal resources (metadata services, internal APIs, databases) that the attacker cannot reach directly.

### Vulnerable flow

```
Attacker → Backend: fetch("http://169.254.169.254/latest/meta-data/iam/security-credentials/")
Backend → Internal metadata service → returns credentials → Attacker
```

### Defenses

- Validate and allow-list URLs the server may fetch.
- Block private IP ranges (RFC 1918: 10.x, 172.16-31.x, 192.168.x) and metadata IPs (169.254.169.254).
- Disable protocols you don't need (only http/https).
- Use a dedicated, network-isolated fetcher service with no access to internal networks.
- Set IMDSv2 (AWS) with token requirement to reduce SSRF impact.

---

## 14. Cryptography Fundamentals for Backends

### Encryption types

| Type | Use | Example |
|------|-----|---------|
| **Symmetric** | Same key encrypts/decrypts | AES-256-GCM |
| **Asymmetric** | Public/private key pair | RSA-2048, ECDSA |
| **Hashing** | One-way digest | Argon2id (passwords), SHA-256 (integrity) |
| **HMAC** | Keyed hash for integrity | HMAC-SHA256 |

### Best practices

- Use established libraries (OpenSSL, libsodium, language crypto modules). Never roll your own crypto.
- Use TLS 1.2+ (1.3 preferred) for all traffic.
- Generate random keys with a CSPRNG (`crypto.randomBytes`, `secrets` module).
- Rotate keys periodically; have a key rotation plan.
- Encrypt sensitive fields at rest (field-level encryption for PII).
- Use authenticated encryption (AES-GCM, ChaCha20-Poly1305), not raw AES-CBC without MAC.

### Password hashing (not encryption!)

Passwords are hashed, not encrypted, because they should never be recoverable.

```
Argon2id > bcrypt > scrypt > PBKDF2 >> bcrypt/SHA-256 (fast hashes unsuitable)
```

---

## 15. Secrets Management

Secrets (API keys, database passwords, signing keys) must never be stored in code or configuration committed to version control.

### Where NOT to store secrets

- Git repositories (even private).
- Container image layers (`ENV` in Dockerfile).
- Plain text config files on disk.
- Environment variables committed to CI configs.

### Where TO store secrets

| Option | Description |
|--------|-------------|
| **Secrets manager** | AWS Secrets Manager, GCP Secret Manager, Azure Key Vault, HashiCorp Vault |
| **CI/CD secrets** | GitHub Secrets, GitLab CI variables, CircleKit contexts |
| **Kubernetes Secrets** | Base64-encoded (not encrypted by default) — use with encryption at rest |
| **Environment variables** | At runtime, injected from secrets manager |

### Best practices

- Rotate secrets regularly and on suspected compromise.
- Use short-lived credentials (IAM roles, OIDC tokens, database ephemeral credentials).
- Grant least privilege (a service account should only access what it needs).
- Audit secret access (who accessed which secret, when).
- Never log secrets (mask in logs).

```bash
# Example: AWS CLI retrieve secret
aws secretsmanager get-secret-value --secret-id prod/db-password

# Example: Docker run with secret from env (runtime injection)
docker run -e DB_PASSWORD="$DB_PASSWORD" myapp
```

---

## 16. API Security

APIs are the exposed surface of backends. Secure them by design.

### API security checklist

- [ ] Authenticate every request (except public endpoints).
- [ ] Authorize object-level access on every request (prevent IDOR).
- [ ] Validate all input (type, length, format).
- [ ] Rate limit per API key/user/IP.
- [ ] Use HTTPS only; HSTS.
- [ ] Return generic error messages (no stack traces).
- [ ] Set security headers.
- [ ] Log authN/authZ events.
- [ ] Version the API; deprecate old versions safely.
- [ ] Scan for vulnerabilities (DAST) before release.

### Rate limiting example

```javascript
// Token bucket / fixed window (Redis-backed)
const limit = 100; // requests per minute per API key
const key = `ratelimit:${apiKey}`
const current = await redis.incr(key)
if (current === 1) await redis.expire(key, 60)
if (current > limit) return res.status(429).json({ error: 'rate limited' })
```

---

## 17. Threat Modeling

Threat modeling identifies threats early in design so they can be mitigated before code is written.

### STRIDE model

| Threat | Property violated | Example |
|--------|-------------------|---------|
| **S**poofing | Authenticity | Attacker impersonates a user |
| **T**ampering | Integrity | Data modified in transit |
| **R**epudiation | Non-repudiation | User denies an action; no logs |
| **I**nformation disclosure | Confidentiality | PII exposed in API response |
| **D**enial of service | Availability | API overwhelmed by requests |
| **E**levation of privilege | Authorization | User gains admin access |

### Threat modeling process

1. Decompose the application (data flow diagram).
2. Identify threats (STRIDE).
3. Rate threats (likelihood × impact).
4. Mitigate high-priority threats.
5. Review and update as the system changes.

> **Tools:** OWASP Threat Dragon, Microsoft Threat Modeling Tool, icebreaker.

---

## 18. Secure Software Development Lifecycle

Security activities across the SDLC:

| Phase | Security activity |
|-------|-------------------|
| **Design** | Threat modeling, security requirements, architecture review |
| **Implementation** | Secure coding standards, SAST, code review |
| **Testing** | DAST, penetration testing, dependency scanning, contract tests |
| **Deployment** | Infrastructure as code scanning, secrets scanning, config validation |
| **Operations** | Monitoring, alerting, incident response, patching |

### Shift left

Find and fix security issues as early as possible (design > code > test > deploy). The cost of fixing a bug rises exponentially the later it is found.

---

## 19. Security Headers

| Header | Purpose | Example value |
|--------|---------|---------------|
| `Strict-Transport-Security` | Force HTTPS | `max-age=31536000; includeSubDomains` |
| `X-Content-Type-Options` | Prevent MIME sniffing | `nosniff` |
| `X-Frame-Options` | Prevent clickjacking | `DENY` or `SAMEORIGIN` |
| `Content-Security-Policy` | Restrict script sources | `default-src 'self'` |
| `Referrer-Policy` | Control referrer info | `no-referrer`, `strict-origin` |
| `Permissions-Policy` | Control browser features | `geolocation=()`, `camera=()` |

---

## 20. Practical Examples

### 20.1 Parameterized query (Python)

```python
# Vulnerable (DO NOT DO)
query = f"SELECT * FROM users WHERE username = '{username}'"
cursor.execute(query)

# Safe (parameterized)
cursor.execute("SELECT * FROM users WHERE username = %s", (username,))
```

### 20.2 Password hash and verify (Node.js/bcrypt)

```javascript
const bcrypt = require('bcrypt')

async function hashPassword(plain) {
  return bcrypt.hash(plain, 12)
}

async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash)
}
```

### 20.3 Authorization middleware (Express)

```javascript
function requireOwnerOrAdmin(resourceOwnerIdField) {
  return (req, res, next) => {
    const resource = res.locals.resource // loaded earlier
    const isOwner = resource[resourceOwnerIdField] === req.user.id
    const isAdmin = req.user.role === 'admin'
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: 'forbidden' })
    }
    next()
  }
}

app.get('/api/orders/:id', authenticate, loadOrder, requireOwnerOrAdmin('userId'), (req, res) => {
  res.json(res.locals.order)
})
```

### 20.4 Security headers (Nginx)

```nginx
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
add_header Content-Security-Policy "default-src 'self'" always;
add_header Referrer-Policy "no-referrer" always;
```

### 20.5 Secret retrieval (AWS SDK, Python)

```python
import boto3

client = boto3.client('secretsmanager', region_name='us-east-1')
response = client.get_secret_value(SecretId='prod/app/db-password')
password = response['SecretString']
```

---

## 21. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is the CIA triad in security?**
**A:** Confidentiality (authorized access only), Integrity (data not altered improperly), Availability (systems operational when needed).

---

**Q2. What is the OWASP Top 10?**
**A:** A regularly updated list of the ten most critical web application security risks, including broken access control, cryptographic failures, injection, and insecure design.

---

**Q3. What is SQL injection?**
**A:** SQL injection occurs when untrusted data is concatenated into a SQL query, allowing an attacker to read, modify, or delete data. Prevented by parameterized queries.

---

**Q4. What is broken access control?**
**A:** Broken access control is when users can access resources or perform actions outside their permissions, such as viewing another user's data (IDOR) or calling admin endpoints.

---

**Q5. What is IDOR?**
**A:** Insecure Direct Object Reference is when predictable object IDs (e.g., `/orders/123`) let a user access another user's object because ownership isn't checked.

---

**Q6. Why shouldn't you store passwords in plaintext?**
**A:** If the database is breached, every password is immediately exposed. Passwords must be hashed with a slow algorithm like Argon2id or bcrypt.

---

**Q7. What is TLS and why use it?**
**A:** TLS (Transport Layer Security) encrypts data in transit and authenticates the server, preventing eavesdropping and tampering. All backend traffic should use HTTPS (TLS 1.2+).

---

**Q8. What is an API key?**
**A:** An API key is a static secret used to authenticate an application or service to an API, typically sent in an `Authorization` or `X-API-Key` header.

---

**Q9. What is secrets management?**
**A:** Secrets management is storing and distributing credentials (API keys, database passwords, signing keys) securely, using tools like Vault, AWS Secrets Manager, or CI/CD secrets — never in Git.

---

**Q10. What is input validation?**
**A:** Input validation checks that data from users or external systems matches expected types, lengths, and formats before processing, reducing injection and other attacks.

---

**Q11. What is least privilege?**
**A:** Least privilege means granting a user, service, or process only the minimum access needed to perform its job, limiting blast radius if compromised.

---

**Q12. What is defense in depth?**
**A:** Defense in layers — multiple independent controls (firewall, authentication, encryption, logging) so no single failure compromises the system.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between authentication and authorization?**
**A:** Authentication verifies identity (who are you?). Authorization checks permissions (what can you do?). AuthN comes first; AuthZ decisions require a trusted identity.

---

**Q14. What is a parameterized query and why does it prevent SQL injection?**
**A:** A parameterized query sends the query structure and user data separately to the database, so the data is never interpreted as SQL. Attackers cannot alter the query structure.

---

**Q15. What is sensitive data exposure?**
**A:** Sensitive data exposure is when protected data (PII, credentials, payment data) is transmitted or stored without adequate protection (no TLS, plaintext passwords, secrets in logs).

---

**Q16. What is XXE and how is it prevented?**
**A:** XML External Entity (XXE) attacks exploit XML parsers that process external entities to read local files or perform SSRF. Prevent by disabling external entities and DTDs, or use JSON instead.

---

**Q17. What is security misconfiguration?**
**A:** Security misconfiguration is insecure settings such as default passwords, verbose error messages, unused services, or open cloud storage. It is one of the most common issues.

---

**Q18. What is XSS and how does the backend contribute?**
**A:** Cross-Site Scripting lets attackers execute scripts in a victim's browser. Backends contribute by reflecting unsanitized user input or serving it without contextual encoding.

---

**Q19. What is insecure deserialization?**
**A:** Deserializing untrusted data can instantiate arbitrary classes and execute code. Prevent by avoiding deserialization of untrusted data, using safe formats (JSON/protobuf), and allow-listing classes.

---

**Q20. What is SSRF?**
**A:** Server-Side Request Forgery tricks a server into making requests to internal resources (metadata services, internal APIs) that the attacker cannot reach directly. Prevent with URL allow-listing and blocking private IP ranges.

---

**Q21. What is a secrets manager and why use it?**
**A:** A secrets manager (HashiCorp Vault, AWS Secrets Manager) stores credentials securely with access control, audit logging, and rotation, keeping secrets out of code and config.

---

**Q22. What is an SBOM?**
**A:** A Software Bill of Materials is an inventory of all components and dependencies in an artifact, used to track known vulnerabilities (CVEs) and comply with supply-chain requirements.

---

**Q23. What is dependency scanning?**
**A:** Dependency scanning checks third-party libraries for known vulnerabilities (CVEs) and alerts when a used version is affected. Tools: Snyk, Dependabot, Trivy, OWASP Dependency-Check.

---

**Q24. What is rate limiting and why does it matter for security?**
**A:** Rate limiting caps requests per client per time window, preventing brute force, credential stuffing, and DDoS-style abuse. Return `429 Too Many Requests` when exceeded.

---

**Q25. What is a security header and name three?**
**A:** Security headers instruct browsers on safe behavior. Examples: `Strict-Transport-Security` (HTTPS only), `X-Content-Type-Options: nosniff` (no MIME sniffing), `Content-Security-Policy` (limit script sources).

---

**Q26. What is threat modeling?**
**A:** Threat modeling is a structured process to identify, rate, and mitigate security threats during design, using models like STRIDE (Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege).

---

**Q27. What is shift-left security?**
**A:** Shift-left security means performing security activities (threat modeling, SAST, dependency scanning) earlier in the development lifecycle, when fixes are cheaper.

---

**Q28. What is a SAST tool?**
**A:** Static Application Security Testing analyzes source code for vulnerabilities without running it (e.g., SonarQube, Semgrep, CodeQL).

---

**Q29. What is a DAST tool?**
**A:** Dynamic Application Security Testing tests a running application for vulnerabilities (e.g., OWASP ZAP, Burp Suite) by sending malicious inputs.

---

**Q30. What is secure error handling?**
**A:** Return generic error messages to clients (no stack traces, no internal paths) and log full details server-side. This prevents information disclosure that aids attackers.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you prevent IDOR at scale?**
**A:** Enforce object-level authorization on every request (`resource.owner_id == user.id` or admin), use opaque/random IDs instead of sequential ones, centralize authorization middleware, and test with a role matrix.

---

**Q32. What is the difference between encryption and hashing?**
**A:** Encryption is reversible with a key (confidentiality). Hashing is one-way (integrity, password storage). Passwords must be hashed, never encrypted, because they should never be recoverable.

---

**Q33. What is an HMAC and when is it used?**
**A:** HMAC (Hash-based Message Authentication Code) uses a secret key with a hash to verify integrity and authenticity (e.g., verifying webhook signatures from Stripe, GitHub).

---

**Q34. What is key rotation and why does it matter?**
**A:** Key rotation replaces cryptographic keys periodically to limit the impact of a compromised key. Requires a plan for decrypting data encrypted with old keys (key versioning).

---

**Q35. What is field-level encryption?**
**A:** Encrypting individual sensitive fields (PII, payment data) in the database with separate keys, so even a full DB dump doesn't reveal plaintext sensitive data.

---

**Q36. How do you secure service-to-service communication?**
**A:** Use mTLS (mutual TLS) for strong identity, JWTs signed by a trusted issuer, or API keys with least privilege. Validate identity and authorize on every inter-service call.

---

**Q37. What is OIDC and how does it improve authN?**
**A:** OpenID Connect is an authentication layer on OAuth2 that provides an `id_token` JWT with user claims, enabling single sign-on and standardized user info without custom auth.

---

**Q38. How do you handle secrets in containers?**
**A:** Mount secrets as files (Kubernetes Secrets, Docker secrets) or inject as environment variables at runtime from an external secrets manager. Never bake secrets into image layers.

---

**Q39. What is an SBOM used for?**
**A:** An SBOM lets you quickly determine whether a newly disclosed vulnerability affects your artifacts, supports supply-chain compliance, and aids incident response.

---

**Q40. How do you secure CI/CD pipelines?**
**A:** Protect pipeline credentials, scan dependencies and containers, sign artifacts, require code review, use short-lived OIDC tokens instead of long-lived keys, and audit pipeline changes.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A user reports they can see another user's order by changing the ID in the URL. How do you respond?**
**A:**
1. Immediately verify and reproduce: call `GET /api/orders/<other_id>` as a different user.
2. Add object-level authorization: check `order.userId === req.user.id` (or admin) on the endpoint.
3. Audit all endpoints that accept resource IDs for the same flaw.
4. Log and alert on 403/404 patterns that may indicate enumeration.
5. Consider replacing sequential IDs with opaque UUIDs.
6. Deploy the fix, notify affected users if data was exposed, and write a postmortem.

---

**Q42. Your dependency scan reports a critical CVE in a library you use. What do you do?**
**A:**
1. Confirm whether the vulnerable code path is actually used (reachability analysis).
2. Check for a patched version and upgrade if available.
3. If no patch, isolate or replace the component, or apply a mitigating control (WAF rule, input validation).
4. Scan all services for the same dependency.
5. Record the CVE and remediation in your SBOM/vulnerability tracking.
6. Add the dependency to your scanning pipeline to catch regressions.

---

**Q43. A developer committed an AWS secret key to a public GitHub repo. What do you do?**
**A:**
1. Immediately revoke and rotate the exposed key.
2. Check CloudTrail/logs for usage of the key after exposure.
3. Remove the secret from Git history (e.g., `git filter-repo` or BFG) — note that forks may still have it.
4. Audit all repositories for other committed secrets.
5. Add pre-commit hooks and secret scanning (Gitleaks/TruffleHog) to CI.
6. Enforce that all secrets come from a secrets manager at runtime.

---

**Q44. Your API returns stack traces in 500 errors. Why is this a problem and how do you fix it?**
**A:**
1. Stack traces leak internal paths, library versions, and sometimes logic, helping attackers craft exploits.
2. Configure the framework to return generic messages (`"Internal server error"`) to clients.
3. Log full stack traces server-side with a request ID for debugging.
4. Add a test asserting 500 responses contain no stack trace.
5. Review error handling across all endpoints.

---

**Q45. You need to allow your backend to call an internal metadata service but block SSRF. How do you reconcile this?**
**A:**
1. If the backend legitimately needs metadata (e.g., AWS IMDS), restrict access to specific URLs via an allow-list.
2. Block all private IP ranges (RFC 1918) and `169.254.169.254` by default for user-supplied URLs.
3. Use IMDSv2 (token-required) to reduce SSRF impact.
4. Run the fetcher in an isolated service with no other internal network access.
5. Log and alert on blocked SSRF attempts.

---

## 22. Glossary

| Term | Meaning |
|------|---------|
| **API** | Application Programming Interface — how services expose functionality. |
| **Authentication (AuthN)** | Verifying identity ("Who are you?"). |
| **Authorization (AuthZ)** | Checking permissions ("What can you do?"). |
| **CIA triad** | Confidentiality, Integrity, Availability. |
| **CVE** | Common Vulnerabilities and Exposures — a publicly known security flaw. |
| **DAST** | Dynamic Application Security Testing — testing a running app. |
| **IDOR** | Insecure Direct Object Reference — accessing another user's object via predictable ID. |
| **Least privilege** | Granting only the minimum access needed. |
| **MFA** | Multi-factor authentication — two or more identity factors. |
| **OWASP** | Open Web Application Security Project — publishes Top 10 and guidance. |
| **SAST** | Static Application Security Testing — analyzing source code. |
| **SBOM** | Software Bill of Materials — inventory of components in an artifact. |
| **SSRF** | Server-Side Request Forgery — tricking a server into calling internal resources. |
| **TLS** | Transport Layer Security — encryption for data in transit. |
| **XSS** | Cross-Site Scripting — executing scripts in a victim's browser. |

---

## 23. Further Reading

- *OWASP Top 10* — https://owasp.org/www-project-top-ten/
- *The Web Application Hacker's Handbook* — Dafydd Stuttard & Marcus Pinto
- *Threat Modeling: Designing for Security* — Adam Shostack
- *Secure Coding in C and C++* — Robert Seacord
- [OWASP ASVS — Application Security Verification Standard](https://owasp.org/www-project-asvs/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)
- [CIS Benchmarks](https://www.cisecurity.org/cis-benchmarks/)
- [HashiCorp Vault Documentation](https://developer.hashicorp.com/vault/docs)

---

### ✅ Summary

> **Backend security** protects confidentiality, integrity, and availability through defense in depth and least privilege. Prevent injection with parameterized queries, enforce object-level authorization on every request (stop IDOR), hash passwords with Argon2id/bcrypt, use TLS everywhere, and manage secrets in a secrets manager — never in Git. Follow the OWASP Top 10, threat model during design, scan dependencies, log security events, and integrate security into the SDLC (shift left). Security is continuous: patch, scan, monitor, and respond to incidents in a blameless way.

*End of document.*

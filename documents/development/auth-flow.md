# Authentication & Authorization Flow

**Project:** ft_transcendence — Interview Preparation & Company Labs Platform
**Prepared by:** Jamal — Technical Lead and Security Developer
**Audience:** All backend and frontend developers
**Related:** [api-conventions.md](./api-conventions.md), [database architecture](../database/DATABASE-ARCHITECTURE.md), ADR-002, ADR-004, ADR-005

This document describes how identity works end to end: registration, email verification,
sign-in, session handling, authorization, sign-out, and password recovery. It defines the
rules the backend must enforce and the guarantees the frontend may rely on.

---

## 1. Overview

- Authentication is **stateful and server-side**: every login creates a `Session` row.
- The client holds an **opaque token**; the server stores only a **hash** of it.
- Authorization is enforced in the **backend** on every protected endpoint, never by the UI alone.
- Roles are `STUDENT`, `COMPANY`, `ADMIN` (the `UserRole` enum).

```text
Client                     Server
  |  register / login  -->  |  verify -> create session (hashed token)
  |  <-- token (cookie) --- |
  |  request + token   -->  |  auth middleware -> resolve user -> authorize
  |  <-- 200 / 401 / 403 -- |
  |  logout            -->  |  revoke session (revokedAt) -> clear cookie
```

---

## 2. Roles and access rules

| Role | Can access | Cannot access |
|---|---|---|
| `STUDENT` | Own profile, own projects, own files, published opportunities | Company admin, another student's private data, admin routes |
| `COMPANY` | Own profile, own files, own organization's data and later its labs/reviews | Other companies' data, admin routes, student profiles except through its own submissions |
| `ADMIN` | Company verification, user administration, reported content | Student/company private data outside the admin purpose |

Rules:

- A user has exactly one role (`User.role`).
- Wrong role → **403 Forbidden**. Missing/invalid session → **401 Unauthenticated**.
- A resource that exists but is not visible to the caller returns **404** (not 403) where this avoids leaking existence.

---

## 3. Data model touchpoints

| Table | Purpose in auth |
|---|---|
| `users` | Account, role, `isActive`, `emailVerified`, `lastLoginAt`, `passwordHash` |
| `sessions` | Active sessions (`token` hash, `expiresAt`, `revokedAt`, device info) |
| `email_verification_tokens` | Email confirmation (hashed, expiring, single-use) |
| `password_reset_tokens` | Password recovery (hashed, expiring, single-use) |
| `oauth_accounts` | GitHub/42 identity links (scheduled) |
| `audit_logs` | Security events (register, login, logout, reset, verification, admin) |
| `student_profiles` / `company_profiles` | Profile data created at registration |

---

## 4. Registration

### 4.1 Student registration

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

Steps:

1. Validate the body (see api-conventions §7).
2. Normalize email (lowercase, trim) and check uniqueness.
3. Hash the password with bcrypt (never store or log the plain value).
4. Create `User` **and** `StudentProfile` in one Prisma nested write (atomic — no partial accounts).
5. Issue an email verification token (hashed, 24h expiry).
6. Write a `USER_REGISTERED` audit entry.
7. Queue the verification email atomically with the account.
8. Do not create a session or set an auth cookie before email verification.
9. Respond **201** with the user and `emailVerificationRequired: true` (never the password or token).

### 4.2 Company registration

```http
POST /api/v1/auth/register/company
Content-Type: application/json

{
  "companyName": "Demo Corp",
  "contactName": "Grace Hopper",
  "email": "grace@democorp.com",
  "password": "StrongPass123"
}
```

- Same steps as student registration, creating `User` + `CompanyProfile`.
- `verificationStatus` defaults to **`PENDING`**. A pending company can create drafts but
  cannot publish until an admin verifies it.

### Rules

- Duplicate email → **409 Conflict**.
- The generated `deleteAt`/`isActive` defaults keep the account active but unverified.
- No endpoint reveals whether a password is set or how it is hashed.

---

## 5. Email verification

```text
Registration ──> issue token ──> email link ──> POST /auth/verify-email ──> emailVerified = true
```

Request:

```http
POST /api/v1/auth/verify-email
Content-Type: application/json

{ "token": "<raw token from the link>" }
```

Steps:

1. Hash the incoming token and look it up by `tokenHash`.
2. Reject if not found, already `usedAt`, or past `expiresAt`.
3. In one database transaction, mark the token `usedAt` and set `User.emailVerified = true`; concurrent requests can consume it only once.
4. Respond **200** on success; malformed request bodies return **422**, while unknown, used, or expired tokens return **400**.

Rules:

- The raw token exists only in the email; the database stores a SHA-256 hash.
- Tokens are **single-use** and **expiring** (24h).
- Requesting a new token invalidates prior unused tokens for that user.
- `POST /api/v1/auth/resend-verification` always returns the same response (does not reveal account existence).

---

## 6. Sign-in (session creation)

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "ada@example.com", "password": "StrongPass123" }
```

Steps:

1. Look up the user by normalized email.
2. Verify the password with a **constant-time** comparison.
3. Reject inactive accounts.
4. Reject an unverified email with **403 `EMAIL_NOT_VERIFIED`**; wrong credentials continue to return the same **401** response.
5. Create a `Session`:
   - random opaque token, stored as a hash;
   - `expiresAt` (default 7 days);
   - `ipAddress`, `userAgent`, `lastSeenAt`.
6. Update `User.lastLoginAt`.
7. Write `USER_LOGIN` to the audit log.
8. Deliver the token:
   - browser: `Set-Cookie: sid=<token>; HttpOnly; Secure; SameSite=Lax`;
   - programmatic: the token in the response body for the client to send as a bearer token.

Rules:

- Wrong email and wrong password produce the **same** 401 response (no user enumeration).
- A correct password for an unverified account returns **403 `EMAIL_NOT_VERIFIED`** without creating a session.
- Session resolution also rejects any existing session belonging to a user whose email is unverified.
- The token is never logged and never included in profile responses.
- Rate limiting is applied per IP + per account to slow credential stuffing.

---

## 7. Authenticated requests

The authentication middleware runs on every protected route, before authorization:

```text
1. Extract token from `sid` cookie or `Authorization: Bearer`.
2. Hash and look up the Session.
3. Reject if missing, past `expiresAt`, or `revokedAt` is set.
4. Load the User; reject if `isActive` is false or `emailVerified` is false.
5. Update `lastSeenAt`.
6. Attach `req.user` (id, role, email) for downstream middleware.
```

Guarantees:

- `req.user` is derived only from the server-side session, never from client-provided fields.
- Subsequent middleware and services trust `req.user` and re-check ownership before returning data.

---

## 8. Authorization

Authorization runs after authentication and uses shared guards.

| Guard | Rule |
|---|---|
| `requireRole(...roles)` | Allow only the listed roles, else 403 |
| `requireSelf(resourceUserId)` | Allow only when `req.user.id === resourceUserId`, else 404/403 |
| `requireOrganizationMember` | Allow company actions only within the caller's organization |

Milestone checks this must satisfy:

- A student cannot reach company administration or admin routes → 403.
- A company cannot read another company's profile → 404/403.
- An unrelated user cannot read a private profile → 404/403.
- Only `ADMIN` can list pending companies and approve/reject.

```text
request ──> authentication ──> requireRole/requireSelf ──> handler
                 │                     │
             401 if no session     403 if wrong role
```

---

## 9. Sign-out and session revocation

```http
POST /api/v1/auth/logout
Authorization: Bearer <token>   (or sid cookie)
```

Steps:

1. Resolve the current session.
2. Set `revokedAt` (do not only delete — revocation is explicit and auditable).
3. Clear the `sid` cookie.
4. Write `USER_LOGOUT` to the audit log.
5. Respond **200** or **204**.

Rules:

- A revoked or expired session is rejected by the authentication middleware.
- Revocation is immediate: deleting or rotating a session takes effect on the next request.
- "Log out everywhere" (revoke all sessions for a user) is available to the account owner and to admins.

---

## 10. Password recovery

```text
forgot-password ──> issue reset token ──> email link ──> reset-password ──> new hash + revoke sessions
```

### 10.1 Request a reset

```http
POST /api/v1/auth/forgot-password
Content-Type: application/json

{ "email": "ada@example.com" }
```

- **Always** responds with the same message, whether or not the email exists (no enumeration).
- If the user exists: issue a random token, store only its SHA-256 hash with a **30 minute** expiry, and email the link.
- Write `PASSWORD_RESET_REQUESTED` to the audit log.
- Rate limited per IP and per email.

### 10.2 Complete the reset

```http
POST /api/v1/auth/reset-password
Content-Type: application/json

{ "token": "<raw token>", "newPassword": "NewStrongPass123" }
```

Steps:

1. Hash the incoming token and find it by `tokenHash`.
2. Reject if missing, used, or expired.
3. Re-hash the new password and update `User.passwordHash`.
4. Mark the token `usedAt`.
5. **Revoke all active sessions** for that user (a stolen session cannot survive a reset).
6. Write `PASSWORD_RESET_COMPLETED` to the audit log.

---

## 11. OAuth (GitHub / 42) — scheduled

OAuth is an agreed feature that can follow basic accounts. Flow:

```text
GET /auth/oauth/:provider/start
      -> redirect to provider with state (CSRF-protected)
provider consent
      -> GET /auth/oauth/:provider/callback?code&state
      -> verify state, exchange code, fetch external identity
      -> find oauth_accounts by (provider, providerAccountId)
           found      -> sign in that user
           not found  -> link to the signed-in user OR create/link a student identity
      -> create session as in §6
```

Rules:

- `@@unique([provider, providerAccountId])` prevents duplicate identities.
- `@@unique([userId, provider])` prevents one user linking the same provider twice.
- External sign-in **links to one existing student identity**; it must not create duplicate accounts.
- Provider access/refresh tokens are optional, stored only if needed, and **never returned** by any API.
- Cancellation or failure returns a safe error and never creates a partial session.

---

## 12. Token and session security rules

| Token | Storage | Lifetime | Reuse |
|---|---|---|---|
| Session | `sessions.token` (hash) | 7 days default | reusable until expiry/revocation |
| Email verification | `email_verification_tokens.tokenHash` | 24 hours | single-use |
| Password reset | `password_reset_tokens.tokenHash` | 30 minutes | single-use |

- All tokens are generated with a cryptographically secure random source (≥ 256 bits).
- All tokens are stored **hashed**; the raw value leaves the server only once.
- Cookie attributes: `HttpOnly`, `Secure` (production), `SameSite=Lax`.
- Passwords use bcrypt with a production-appropriate cost factor.
- No password, token, or secret is ever written to logs or returned in a response.

---

## 13. Audit events

The security-relevant events written to `audit_logs`:

| Action | Trigger |
|---|---|
| `USER_REGISTERED` | Student or company registration |
| `USER_LOGIN` | Successful sign-in |
| `USER_LOGOUT` | Sign-out / revocation |
| `EMAIL_VERIFIED` | Email confirmed |
| `PASSWORD_RESET_REQUESTED` | Forgot-password request |
| `PASSWORD_RESET_COMPLETED` | Successful reset |
| `ROLE_CHANGED` | Admin changes a role |
| `ACCOUNT_ACTIVATED` / `ACCOUNT_DEACTIVATED` | Admin enables/disables an account |
| `COMPANY_VERIFICATION_APPROVED` / `..._REJECTED` | Admin verification decision |

Rules:

- The audit log is append-only from services; no student or company endpoint returns it.
- `metadata` holds redacted context only: no passwords, tokens, or raw file contents.
- Deleting an actor preserves history with `actorId = null`.

---

## 14. Error cases (reference)

| Situation | Status | `code` |
|---|---|---|
| Missing/invalid/expired/revoked session | 401 | `UNAUTHENTICATED` |
| Correct credentials for unverified email | 403 | `EMAIL_NOT_VERIFIED` |
| Authenticated but wrong role | 403 | `FORBIDDEN` |
| Duplicate email on register | 409 | `CONFLICT` |
| Invalid body (e.g. weak password) | 422 | `VALIDATION_ERROR` |
| Bad/used/expired verification or reset token | 400 | `BAD_REQUEST` |
| Too many login/forgot attempts | 429 | `RATE_LIMITED` |

---

## 15. End-to-end acceptance (First Milestone)

1. Student registers → 201, account created, verification email queued, no session, `emailVerified = false`.
2. Student login before verification → 403 `EMAIL_NOT_VERIFIED`, no session.
3. Student verifies email → `emailVerified = true`.
4. Student signs in → session created, `sid` cookie set, `lastLoginAt` updated.
5. Student edits profile → only own profile changes; `isComplete` recomputed.
6. Student sees incomplete required fields until name, career path, skills, education, and one project exist.
7. Company registers → `verificationStatus = PENDING`, no session until email verification.
8. Email-verified Company signs in → reaches company dashboard.
9. Admin signs in → sees the pending company and approves it → `VERIFIED` + history row.
10. Student calling an admin route → 403.
11. Company reading another company's profile → 404/403.
12. Sign-out → session revoked; the old token now returns 401.
13. Forgot/reset password → new password works, old sessions revoked, reset token cannot be reused.

---

## 16. Test checklist

- [ ] Register student and company; assert no plain-text password stored and no session created.
- [ ] Unverified login and existing unverified sessions are rejected.
- [ ] Duplicate registration → 409.
- [ ] Login with wrong password and unknown email → identical 401.
- [ ] Revoked session and expired session → 401.
- [ ] Wrong-role access → 403.
- [ ] Student cannot read/edit another student's profile or project.
- [ ] Company cannot read another company's profile.
- [ ] Verification and reset tokens are single-use and expire.
- [ ] Password reset revokes all existing sessions.
- [ ] Cascade delete removes sessions, files, and tokens with the user.
- [ ] Audit entries written for every event in §13.

---

> Questions or a proposed change? Open a pull request updating this file and tag Jamal for the security review.

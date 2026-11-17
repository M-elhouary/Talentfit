# 🚨 EMERGENCY TEAM CONTRACT — TalentFit Sign-In and Sign-Up

> **READ FIRST — CONTRACT IS DECIDED, NOT A DISCUSSION ITEM.**  
> Adam (Frontend), Shrimech (Backend), and Jamal Ait Chdid (Database) should build against this shared contract now. Product-facing account names and new API role are **Talent** and **Company**. Do not use “Student” in the UI or new API routes. The database must align its role value to `TALENT`.
>
> This is the rebuild contract and supersedes older auth-flow/API text where it changes the role name, registration path, career-path requirement, response envelope, or email-verification policy. Keep the existing API base path, cookie/session security, and general validation/error conventions.

**Goal:** Deliver working Talent and Company registration, sign-in, persistent browser sessions, and role-based home-page redirects in three days.

**Owners**

- **Adam — Frontend**
- **Shrimech — Backend**
- **Jamal Ait Chdid — Database**

**Scope:** Talent/Company sign-up, email verification, sign-in, validation and error display, session persistence/check/logout, and redirects. Password recovery, OAuth, and admin account creation are outside this emergency milestone. Existing admin sign-in and `ADMIN` routing must keep working.

## 1. Frozen API contract — build this, do not wait for another contract meeting

All endpoints are under `/api/v1/auth`. JSON request bodies use `Content-Type: application/json`.

| Action | Endpoint | Required request | Success |
|---|---|---|---|
| Talent sign-up | `POST /api/v1/auth/register/talent` | `firstName`, `lastName`, `email`, `password` | `201`; queue verification email; no session |
| Company sign-up | `POST /api/v1/auth/register/company` | `companyName`, `contactName`, `email`, `password` | `201`; company verification is `PENDING`; queue email; no session |
| Sign-in | `POST /api/v1/auth/login` | `email`, `password` | `200`; establish session; navigate according to server-returned role |
| Verify email | `POST /api/v1/auth/verify-email` | `token` | `200`; mark email verified; then sign in |
| Check current session | `GET /api/v1/auth/session` | Session cookie | `200` with authenticated user, or `401` |
| Sign-out | `POST /api/v1/auth/logout` | Session cookie | `204`; revoke session and clear cookie |

### Request and response shapes

Talent registration:

```json
{
  "firstName": "Ada",
  "lastName": "Lovelace",
  "email": "ada@example.com",
  "password": "StrongPass123"
}
```

Company registration:

```json
{
  "companyName": "Demo Corp",
  "contactName": "Grace Hopper",
  "email": "grace@example.com",
  "password": "StrongPass123"
}
```

Sign-in:

```json
{
  "email": "ada@example.com",
  "password": "StrongPass123"
}
```

Sign-in returns the user envelope and sets the session cookie. Registration returns the user and indicates verification is required; it does not set a session cookie:

```json
{
  "user": {
    "id": "uuid",
    "email": "ada@example.com",
    "role": "TALENT"
  },
  "emailVerificationRequired": true
}
```

The session endpoint and sign-in return `{ "user": { ... } }`. Sign-out returns no body.

### Shared behavior and validation

- Product-facing roles are **Talent** and **Company**. API/database role values are `TALENT` and `COMPANY`; `ADMIN` remains reserved for existing admin access and cannot be self-registered.
- Sign-in does **not** take a role. The server finds the account by normalized email and returns its actual role. The frontend must never infer authorization from a selected tab.
- Normalize email by trimming whitespace and converting to lowercase before uniqueness checks and login lookup.
- Names are trimmed and must contain 1–100 characters. Email must be valid. Password must be at least 8 characters and contain at least one letter and one number.
- Unknown email, incorrect password, and inactive accounts return the same `401` response. A correct password for an unverified account returns `403 EMAIL_NOT_VERIFIED` without creating a session.
- Duplicate normalized email returns `409`. Invalid request bodies return `422`. Other invalid sessions return `401`.
- Errors use `{ "error": { "code": "...", "message": "...", "requestId": "..." } }`; validation errors may also include `details: [{ "field": "...", "message": "..." }]`.
- Sign-up returns `503 SERVICE_UNAVAILABLE` without creating an account when SMTP or encrypted-outbox configuration is invalid.
- Only successful sign-in sets an `HttpOnly` cookie named `sid`. It is `SameSite=Lax`, scoped to `/api/v1`, expires after 7 days, and is `Secure` in production (not required on local HTTP). Sign-up creates no session.
- Generate a cryptographically random session token; store only its SHA-256 hash in the database. Never return or log the raw token. Logout revokes the current session.
- Redirect after successful sign-in with a valid server-returned role: `TALENT` → `/talent`; `COMPANY` → `/company`; `ADMIN` → `/admin`.
- Registration atomically creates the account/profile, hashed verification token, and encrypted email-outbox entry; it does not create a session.
- New Company profiles start with `verificationStatus: "PENDING"`. Companies can sign in only after email verification; admin approval remains separate from authentication.
- Registration creates a cryptographically random email-verification token and stores only its SHA-256 hash with a 24-hour expiry. It atomically queues an encrypted verification email for SMTP delivery with retries. `POST /api/v1/auth/verify-email` consumes the token and marks the email verified; the email link targets the `/verify-email` page, which is not implemented yet. Do not return the raw token or a fabricated `emailVerified` field.
- Local development sends mail to Mailpit at `http://localhost:8025`. Configure `EMAIL_OUTBOX_ENCRYPTION_KEY` with a unique 32-byte hex key (`openssl rand -hex 32`) and keep it stable while queued emails exist; production must also configure SMTP and `APP_PUBLIC_URL`.
- Do not create an Organization as a side effect of Company registration unless product requirements explicitly add it; the current auth registration contract only promises a Company profile.
- Do not add a career path, project, skills, education, CV, or other optional profile data to Talent sign-up. The new Talent profile starts incomplete and can be completed later.

### Request lifecycle

1. The frontend submits JSON to the route above. The backend validates the body and rejects unknown registration fields.
2. The backend trims names, normalizes email, and validates the password. Database uniqueness is authoritative for duplicate-email races.
3. The backend hashes the password and atomically creates the user, role profile, verification token, and encrypted email-outbox entry; it creates no session.
4. The backend returns `{ "user": { "id", "email", "role" }, "emailVerificationRequired": true }` without setting a cookie. The UI asks the user to verify their email.
5. After `POST /api/v1/auth/verify-email` succeeds, the user signs in. Only then does the backend set `sid` and the frontend navigate according to the server-returned role.
6. On direct navigation or refresh of `/talent` or `/company`, the page calls `GET /api/v1/auth/session`; if unauthenticated, it redirects to `/sign-in`; if authenticated as the other role, it redirects to that role's home.
7. Sign-out posts to `/api/v1/auth/logout`; on success the frontend returns to `/`. If the request fails, show an error and do not claim the user has signed out.

### Exact field rules

| Field | Required at registration | Backend rule |
|---|---:|---|
| `firstName`, `lastName` | Talent: yes | Trim; 1–100 characters |
| `companyName`, `contactName` | Company: yes | Trim; 1–100 characters |
| `email` | Both: yes | Trim, lowercase, valid email; unique after normalization |
| `password` | Both: yes | At least 8 characters, at least one letter and one number; never trim or return it |
| `careerPath` | No | Omit entirely from form and request. Store database value as `NULL` at first registration. |

Unknown fields on registration are rejected with `422`; notably, legacy `careerPath` should not be required. Frontend validation mirrors these rules for usability, while backend validation remains authoritative.

### Session lifecycle and browser integration

- Session lifetime: 7 days. Generate at least 256 bits of cryptographically secure randomness and store only a SHA-256 hash in the database.
- The database session record belongs to one user and stores `expiresAt`, `createdAt`, and `revokedAt`. A session is valid only when it is unexpired, not revoked, and its user is active.
- On successful login, update `lastLoginAt`; Jamal must include this nullable timestamp field in the schema for this milestone.
- Logout sets `revokedAt` immediately and clears the browser cookie with the same path/security/sameSite attributes used when setting it. Replaying a revoked cookie must return `401`.
- Use `sid` with `HttpOnly`, `SameSite=Lax`, path `/api/v1`, 7-day `Max-Age`, and `Secure` in production. Do not expose the token in JSON, local storage, URLs, or logs.
- Frontend calls are same-origin relative `/api/v1/...` requests. If deployment uses separate origins, Adam and Shrimech must configure credentialed requests and an exact-origin CORS allowlist; never use wildcard CORS with cookies.
- Production is HTTPS. Local HTTP may omit `Secure`; all other cookie attributes remain the same.

### Rate limiting

Apply an IP-based authentication rate limit to registration and login and return `429` with code `RATE_LIMITED` when exceeded. For this rebuild, use a default of **10 auth requests per 15 minutes per client IP**, unless the deployed gateway already enforces a stricter limit; avoid logging credentials or request bodies.

## 2. Critical database work — Jamal Ait Chdid

The current Prisma schema/backend uses the role `STUDENT` and requires `talent_profiles.career_path`. The current frontend also routes `/student`, and the current backend accepts `/register/student`. All three conflict with this rebuild contract. **Database changes are a Day 1 blocker.**

- [ ] Make `TALENT` the canonical API/database role value alongside `COMPANY` and `ADMIN`. Provide a safe migration for existing `STUDENT` enum values/data; preserve user IDs, profiles, and relations.
- [ ] Keep the existing Talent profile table/model (`talent_profiles`) unless the authoritative DB owner identifies a different active table. The checked-in migration history has used `student_profiles`, while the current Prisma schema/backend use `talent_profiles`; establish the actual baseline before migrating and do not blindly replay old migrations.
- [ ] Ensure a Talent profile can be inserted with `first_name`, `last_name`, and `career_path = NULL`; keep skills empty by default and optional profile fields null/defaulted. Profile completion is not part of registration.
- [ ] Confirm `users.email` uniqueness is case-insensitive under the agreed normalization rule. The backend normalizes to lowercase; account creation must remain race-safe via the unique constraint.
- [ ] Confirm `users` has ID, email, `password_hash`, role, `is_active`, timestamps, and `last_login_at` (nullable initially, updated on successful login).
- [ ] Confirm `company_profiles` has user ID, company name, contact name, and `verification_status` defaulting to `PENDING`; Company registration must not depend on creating an Organization.
- [ ] Confirm sessions support user ID, unique hashed token, expiry, creation time, and `revoked_at`; session resolution must exclude expired/revoked sessions and inactive users.
- [ ] Confirm foreign keys and delete behavior: deleting a user cascades profile and session records according to the agreed retention policy. No files/projects are created by this flow.
- [ ] Provide the approved Prisma schema and migration, plus safe test/rollback instructions. Validate on a development/test database first; do not change shared or production data without approval.
- [ ] Tell Shrimech when the schema/client is ready and identify any blocking drift immediately. Generate the Prisma client from the approved schema before backend integration.
- Email-verification token persistence and queued SMTP delivery are implemented. The verification endpoint/page and audit-log persistence remain follow-up work.

## 3. Three-day execution checklist

### Day 1 — Unblock database and align the team

**Adam — Frontend**

- [ ] Replace product-facing “Student” wording with **Talent** in the auth flow.
- [ ] Confirm and implement the target route names `/talent` and `/company`; make any existing `/student` page an intentional redirect/compatibility alias only if needed during rebuild.
- [ ] Remove career path from the Talent sign-up form and payload.
- [ ] Build against the endpoint, field, response, error, and redirect contract in section 1.

**Shrimech — Backend**

- [ ] Implement `POST /api/v1/auth/register/talent`; do not expose `/register/student` as the new contract.
- [ ] Change auth validation/types and account persistence to accept Talent registration without career path.
- [ ] Return `{ user: ... }` plus `emailVerificationRequired: true` for registration; create no session until email verification.
- [ ] Return the shared `{ user: ... }` response shape for login; only verified accounts receive a session cookie.
- [ ] Confirm session cookie and error behavior match section 1.
- [ ] Coordinate directly with Jamal on the role migration and nullable career path; do not wait to discover DB incompatibility on Day 2.

**Jamal Ait Chdid — Database**

- [ ] Start the `STUDENT` → `TALENT` schema/data migration and make `career_path` optional.
- [ ] Deliver/test the revised schema and migration with Shrimech.
- [ ] Confirm data preservation, role/profile relations, email uniqueness, Company default, and session constraints.

**Day 1 exit:** Backend and frontend agree to this file; Jamal has confirmed the exact migration and test DB; a Talent can be persisted without career path.

### Day 2 — Implement the complete vertical flow

**Adam — Frontend**

- [ ] Complete Talent/Company sign-up and shared sign-in UI.
- [ ] Submit the exact request fields in section 1. Do not send career path.
- [ ] Show loading, field validation, duplicate email, invalid credentials, inactive account, and server/network errors.
- [ ] Use the role in the successful server response for redirects. Ensure cookie credentials are sent when required by the development setup.

**Shrimech — Backend**

- [ ] Complete Talent/Company registration, login, session check, and logout endpoints.
- [ ] Persist user + role profile + session atomically; hash passwords; set Company verification to pending.
- [ ] Ensure session lookup rejects expired sessions and inactive accounts; logout invalidates the session.
- [ ] Map duplicate email to `409`, invalid body to `422`, and invalid credentials/session to `401`.
- [ ] Ensure responses/logs contain no password, password hash, or raw session token.

**Jamal Ait Chdid — Database**

- [ ] Run the migration and registration checks in the approved development/test database.
- [ ] Verify Talent profile insert succeeds without career path; verify Company profile defaults to pending.
- [ ] Verify unique email, foreign keys, transaction behavior, hashed-token persistence, expiry, and `revokedAt` behavior on logout.

**Day 2 exit:** Both roles can register and sign in against the migrated schema; session cookie and redirects work end to end.

### Day 3 — Test, fix, and hand off

**Adam — Frontend**

- [ ] Test Talent and Company sign-up, sign-in, refresh/session persistence, logout, and correct redirects.
- [ ] Test invalid email/password, duplicate email, wrong password, and backend-unavailable states.
- [ ] Verify the UI consistently says Talent/Company and does not ask for career path.

**Shrimech — Backend**

- [ ] Add/run tests for both registrations, duplicate email, no career path, password hashing, login errors, role response, session check, logout, and inactive users.
- [ ] Verify atomic account creation and response/cookie security.
- [ ] Give Adam final request/response examples and note any non-blocking follow-up.

**Jamal Ait Chdid — Database**

- [ ] Confirm migration and schema checks pass; document environment, rollback, and any existing-account conversion.
- [ ] Confirm no unapproved shared/production data changes occurred.

**Day 3 exit:** The acceptance checklist below passes on the agreed test database and frontend environment.

## 4. Acceptance checklist

- [ ] Talent signs up with first name, last name, email, and password only.
- [ ] Company signs up with company name, contact name, email, and password.
- [ ] No sign-up screen or API request requires career path.
- [ ] API registration routes use `/register/talent` and `/register/company`; persisted public role values are `TALENT` and `COMPANY`.
- [ ] Each registration creates the account, role profile, verification token, and queued email successfully or creates none of them; no session is created.
- [ ] Login before email verification returns `403 EMAIL_NOT_VERIFIED`; login after verification succeeds.
- [ ] Existing sessions are rejected while their user's email is unverified.
- [ ] Company profile status is `PENDING` on creation.
- [ ] Login response role determines redirect: `/talent`, `/company`, or `/admin`.
- [ ] Passwords and raw session tokens are never returned or logged; the cookie is HttpOnly.
- [ ] Duplicate email, invalid input, wrong password, inactive account, session check, and logout behave as specified.
- [ ] Refresh keeps a valid session; logout makes the previous session unusable.
- [ ] Frontend copy uses Talent and Company, not Student.

## 5. File-by-file implementation ownership

These are the existing code locations found during review. Update the corresponding files during the rebuild; this list is guidance, not a request to edit application code as part of this document task.

| Owner | Existing location | Required work |
|---|---|---|
| Adam | `apps/frontend/src/app/features/auth/authFields.ts` | Keep required Talent fields to first name and last name; Company fields to contact name and company name; no career path. |
| Adam | `apps/frontend/src/app/features/auth/SignUpPage.tsx` | Use `/register/talent` and `/register/company`; send exact request bodies; use credentials as needed; handle `user` envelope; redirect from returned role, not selected tab. |
| Adam | `apps/frontend/src/app/features/auth/RoleHome.tsx` | Recognize `TALENT`/`COMPANY`/`ADMIN`; route Talent to `/talent`; use session endpoint, wrong-role redirect, and logout. |
| Adam | `apps/frontend/src/app/PublicApp.tsx` | Render `/talent` as a protected role home. Preserve `/student` only as a deliberate redirect to `/talent` during transition. |
| Shrimech | `apps/backend/src/routes/index.ts` and `apps/backend/src/modules/auth/auth.routes.ts` | Keep the `/api/v1/auth` mount; expose registration paths `/register/talent`, `/register/company`, plus login/session/logout. |
| Shrimech | `apps/backend/src/modules/auth/auth.schemas.ts` | Validate only the defined fields; remove required career path; return `TALENT` role and agreed constraints. |
| Shrimech | `apps/backend/src/modules/auth/auth.controller.ts` | Return consistent `{ user: { id, email, role } }` for both registrations and login; set/clear cookie; preserve standard error envelopes. |
| Shrimech | `apps/backend/src/modules/auth/auth.service.ts` | Atomically create account/profile/session; normalize email; hash passwords and session tokens; authenticate and resolve/revoke sessions. |
| Shrimech | `apps/backend/src/modules/auth/session-cookie.ts` | Keep safe extraction of the `sid` cookie; malformed/missing cookie must lead to unauthenticated behavior. |
| Jamal | `apps/backend/prisma/schema.prisma` and `apps/backend/prisma/migrations/` | Apply the agreed role/profile/session fields and migrations; confirm the real DB baseline first. |

### Response and error examples

Successful registration and login:

```http
HTTP/1.1 201 Created
Set-Cookie: sid=<opaque-token>; Max-Age=604800; Path=/api/v1; HttpOnly; SameSite=Lax
Content-Type: application/json
```

```json
{
  "user": {
    "id": "uuid",
    "email": "ada@example.com",
    "role": "TALENT"
  }
}
```

Login uses `200 OK`; the same body shape and cookie rules apply. Production cookie also includes `Secure`. The raw cookie value is shown above only as a placeholder and must not appear in the JSON body.

Duplicate registration (`409`):

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "An account with this email already exists.",
    "requestId": "request-id"
  }
}
```

Invalid body (`422`) uses `VALIDATION_ERROR` and may include field details. Wrong email/password or an inactive account returns the same safe `401 UNAUTHENTICATED` response. Correct credentials for an unverified email return `403 EMAIL_NOT_VERIFIED` without creating a session. Rate limiting returns `429 RATE_LIMITED`. Unexpected errors return the standard safe `500 INTERNAL_ERROR`; never return stack traces or database details.

### Test matrix and release checks

| Test | Expected result |
|---|---|
| Talent registration with no `careerPath` | `201`; role `TALENT`; profile career path is null; verification required; no session cookie |
| Talent registration with unknown field | `422`; no account/profile/session created |
| Company registration | `201`; role `COMPANY`; profile is `PENDING`; verification required; no session cookie |
| Login before email verification | `403 EMAIL_NOT_VERIFIED`; no session created |
| Login after email verification | `200`; user envelope and session cookie |
| Duplicate email with case/whitespace variation | `409`; no duplicate account |
| Password under 8 characters or missing letter/number | `422`; no account |
| Successful login | `200`; same user envelope; new cookie; `lastLoginAt` updated |
| Unknown email vs wrong password | Identical status and safe response body (`401`) |
| Inactive account login | `401`; no active session created |
| Valid session lookup | `200` with user envelope and authoritative role |
| Missing, expired, revoked session or inactive/unverified session user | `401` |
| Logout followed by replay of old cookie | Logout `204`; replay `401` |
| Login as Talent/Company/Admin | Frontend redirects respectively to `/talent`, `/company`, `/admin` |
| Email-verified Company before admin approval | Can authenticate; protected Company publishing remains denied by authorization rules |
| Auth rate limit exceeded | `429 RATE_LIMITED`; no credentials in logs |
| Failure during registration persistence | Transaction rolls back user/profile/verification token/email outbox together |

The backend package currently has typecheck/build scripts but no auth test script was found during review. Shrimech must identify the repository's available test runner and provide a repeatable command; if no runner is configured, explicitly report that limitation and complete the API/database integration matrix before marking the flow verified.

## 6. Existing project findings and deliberate deviations

This contract is grounded in the existing auth documentation, API conventions, frontend auth form/home routing, backend auth routes/controller/validation/service, and `apps/backend/prisma/schema.prisma`.

- The project already mounts auth under `/api/v1/auth` and has login, session, and logout handlers.
- Existing registration uses `/register/student` and `/register/company`; this rebuild deliberately changes the Talent route to `/register/talent`.
- Existing UI already labels the audience Talent, but submits a required `careerPath`; remove the field and request property.
- Existing backend and auth/API docs define the role as `STUDENT`; this rebuild deliberately changes the API/database role to `TALENT`, requiring coordinated migration and backend/frontend changes.
- Existing frontend role-home routing recognizes `/student` and `STUDENT`; adding `/talent` and `TALENT` is required for the frozen contract.
- Existing Prisma `talent_profiles.career_path` is non-null and backend writes it; the DB and service must both change before Talent sign-up can pass.
- The checked-in migration history has used `student_profiles`, unlike the current schema/service's `talent_profiles`; Jamal must verify the live/target database baseline before migration.
- Login creates a 7-day session cookie and returns `{ user: ... }`; registration returns the user plus `emailVerificationRequired` and creates no session until email verification.
- Existing Prisma session model lacks `revokedAt`; the auth-flow document specifies revocation. This contract requires the column and real revocation check, rather than only clearing the browser cookie.
- This milestone includes `emailVerified`, token generation/storage, queued email delivery, token verification, and a login/session gate for unverified accounts. Audit persistence remains deferred.
- Existing API conventions specify auth rate limiting, but no auth rate-limiter middleware was found in the inspected backend source; implement the limit in this milestone.
- Existing frontend auth requests use same-origin relative `/api/v1/...` paths; keep the frontend/backend origin setup compatible with cookie authentication.


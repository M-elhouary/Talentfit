# Backend

The backend is an Express/TypeScript modular monolith. Its source is organized
around the HTTP app, middleware, route registration, and feature modules.

```text
src/
├── app.ts
├── server.ts
├── config/
├── middleware/
├── routes/
└── modules/
tests/
```

Start the application with `make prod-app-up`, type-check the backend
with `npm run typecheck --workspace=apps/backend`, or build it with
`npm run build --workspace=apps/backend`.

Health endpoints are available at `/health/live`, `/health/ready`, and their
`/api/health` aliases. Liveness (`/health/live`) only verifies that Express is
responding. Readiness (`/health/ready`) checks PostgreSQL through Prisma and
Redis with bounded timeouts, returning HTTP 503 if either dependency is
unavailable. The existing `/health` and `/api/health` paths remain aliases for
readiness while existing Docker and CI checks are updated.

Talent authentication routes are registered under `/api/v1/auth`; company
registration is no longer available. The `20261204060730_remove_company_platform`
migration removes legacy company accounts and company-oriented tables, including
organizations, opportunities, labs, workspaces, submissions, and company chat.
Apply it only where deleting this legacy data is intended.

Google sign-in uses `/api/v1/auth/google` and the callback
`/api/v1/auth/google/callback`. Configure `GOOGLE_OAUTH_CLIENT_ID`,
`GOOGLE_OAUTH_CLIENT_SECRET`, and `GOOGLE_OAUTH_REDIRECT_URI` in the backend
environment. Register the exact redirect URI in Google Cloud Console. The
backend stores Google’s stable subject on the existing user and creates the
usual TalentFit session; it does not store Google access tokens. OAuth-only
accounts have a null password hash.

Talent profile media is uploaded as `multipart/form-data` using the `file` field.
Avatar uploads accept JPEG, PNG, and WebP; resumes accept PDF, with a 5 MB limit
and content-signature checks. Files are stored under `MEDIA_STORAGE_DIR` (the
Compose deployments mount this directory to persistent storage). Resume
downloads are restricted to the profile owner and admins; avatar reads require
an authenticated Talent account.

Talent-to-talent messaging endpoints are available under
`/api/v1/talent/conversations` for conversation listing/creation, message
history/sending, and read receipts. Authenticated Talent sessions can also
connect to `/api/chat/ws` to receive `message.created` events for their
conversations. Direct messaging uses separate `direct_*` tables from the
legacy company-chat migration tables.

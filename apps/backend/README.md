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

Run the API locally with `npm run dev --workspace=apps/backend`, type-check it
with `npm run typecheck --workspace=apps/backend`, or build it with
`npm run build --workspace=apps/backend`.

Health endpoints are available at `/health/live`, `/health/ready`, and their
`/api/health` aliases. Liveness (`/health/live`) only verifies that Express is
responding. Readiness (`/health/ready`) checks PostgreSQL through Prisma and
Redis with bounded timeouts, returning HTTP 503 if either dependency is
unavailable. The existing `/health` and `/api/health` paths remain aliases for
readiness while existing Docker and CI checks are updated.

Authentication routes are not currently registered. Sign-in and sign-up can
be rebuilt without changing the existing database schema or migrations.

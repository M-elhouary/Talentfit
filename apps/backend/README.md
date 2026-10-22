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

The health endpoint is available at `/health` and `/api/health`. It returns
`status`, `service`, and `redis` fields, and responds with HTTP 503 when Redis
is unavailable. The `/api` alias keeps the existing Docker health check
working. Feature modules should follow the API conventions and be added as
their work is implemented; this scaffold does not define product behavior or
database ownership.

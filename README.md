# TalentFit

TalentFit is a Talent-first interview preparation platform. The confirmed UX and API direction comes from the Stitch remix in `stitch_remix_of_talentfit_interview_platform/`; the design system is defined in `talentfit_design_system.md`.

## Product scope

- Public landing page
- Talent sign-up and sign-in
- Password recovery
- Preparation dashboard
- Talent profile and resume upload
- Role-based interview preparation
- Interview sessions, scoring, and AI feedback
- Hiring-team and Talent messaging
- Account security and appearance settings

## Application structure

```text
apps/
  frontend/       React and TypeScript UI
  backend/        Node.js, Express, TypeScript, Prisma, PostgreSQL
  ai-service/     Interview prompt and AI response service
packages/
  contracts/      Shared types and API contracts
infrastructure/   Docker, proxy, database, and monitoring configuration
documents/        Product, architecture, database, and development documentation
```

## Confirmed routes

| Route | Screen |
|---|---|
| `/` | Public home |
| `/sign-in` | Sign-in |
| `/sign-up` | Talent registration |
| `/forgot-password` | Forgot password |
| `/reset-password` | Reset password |
| `/talent/dashboard` | Preparation dashboard |
| `/talent/profile` | Talent profile |
| `/talent/interview` | Interview preparation |
| `/talent/messages` | Conversations |
| `/talent/settings` | Account settings |

## UI conventions

- Light mode uses `#F9FAFB`; dark mode uses `#0F172A`.
- Primary actions use `#2563EB`.
- AI feedback uses `#8B5CF6`.
- Success and completion use `#10B981`.
- Inter is used for interface copy; JetBrains Mono is used for technical metrics.
- Controls and cards use an 8px radius and hairline borders.
- Desktop app navigation is compact and horizontal.
- Mobile layouts collapse to a single column.

## Development

Copy the root `.env.example` to `.env` for shared Compose settings, then copy
each application service's Compose example to its local `.env`:

```bash
cp .env.example .env
cp apps/backend/.env.example apps/backend/.env
cp apps/backend/.env.dev.example apps/backend/.env.dev
cp apps/backend/.env.prod.example apps/backend/.env.prod
cp apps/frontend/.env.example apps/frontend/.env
cp apps/ai-service/.env.example apps/ai-service/.env
```

These service env files are Compose-only: containers use service DNS names
such as `db`, `redis`, `mailpit`, and `backend`. For running the backend or
frontend directly on the host, override `DATABASE_URL` to use `localhost` and
the host Postgres port, use `REDIS_URL=redis://localhost:6379`,
`SMTP_HOST=localhost`, and set `VITE_API_PROXY_TARGET=http://localhost:8081`.
The dev and prod backend override files set their different public app URLs;
replace the prod example URL with the HTTPS hostname covered by your certificate.
Service `.env` files are ignored by Git. Keep real credentials there, not in
the example files. Generate both backend keys with `openssl rand -hex 32` and
keep them stable. Development Compose routes backend email through Mailpit;
production SMTP settings must be changed from Mailpit when sending real email.

```bash
docker compose -p talentfit_dev -f compose.dev.yaml up -d --build --wait
docker compose -p talentfit_dev -f compose.dev.yaml exec backend npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma
```

Open the app at `http://localhost:8081` and use Mailpit at
`http://localhost:8025` to read local verification emails.
`npm run dev:frontend` starts Vite at `http://localhost:5173` and forwards
`/api` using `apps/frontend/.env`.

See [Stitch Remix Product Specification](documents/product/stitch-remix-spec.md) for the source-of-truth feature scope.

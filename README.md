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
documents/        Product, architecture, and database documentation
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

## Production deployment
## Production deployment

Copy the root `.env.example` to `.env` for shared Compose settings, then copy
each service's example to its `.env`:

```bash
cp .env.example .env
cp apps/backend/.env.example apps/backend/.env
cp apps/ai-gateway/.env.example apps/ai-gateway/.env
cp apps/ai-service/.env.example apps/ai-service/.env
cp apps/ai-gateway/.env.example apps/ai-gateway/.env
```

Use the root `.env` for Compose settings and [ELK credentials](docs/elk-status.md#start). Configure the ELK section before running `make prod-up`. Keep application credentials in each service's `.env`.
Replace example passwords, set `APP_PUBLIC_URL` to your HTTPS URL and configure
your production SMTP provider. Generate both backend keys with `openssl rand -hex 32`
and keep them stable. Configure the Alertmanager webhook secret described in
[the monitoring guide](infrastructure/monitoring/README.md).

```bash
make prod-up
make prod-ps
```

Open [TalentFit](https://localhost) and [Kibana](http://localhost:5601).
See [the ELK guide](docs/elk-status.md) for logging and dashboard setup.

See [Stitch Remix Product Specification](documents/product/stitch-remix-spec.md) for the source-of-truth feature scope.

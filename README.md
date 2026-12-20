# TalentFit

## Description

TalentFit is an interview preparation platform for job candidates.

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

## Instructions

Install Docker with Compose v2, GNU Make, and OpenSSL. Run these commands from the repository root on first setup. Skip any copy command if the destination already exists.

```bash
cp .env.example .env
cp apps/backend/.env.example apps/backend/.env
cp apps/ai-gateway/.env.example apps/ai-gateway/.env
cp apps/ai-service/.env.example apps/ai-service/.env
mkdir -p infrastructure/monitoring/prometheus/secrets
```

- In the root `.env`, set `GRAFANA_ADMIN_PASSWORD` and replace the example database and ELK credentials. Generate each ELK password and encryption key separately with `openssl rand -hex 32`. Preserve existing keys on upgrades.
- In the backend environment, configure `DATABASE_URL`, `APP_PUBLIC_URL` and SMTP. Generate the two backend keys separately with `openssl rand -hex 32` and keep them stable.
- In the AI service environment, use the same `DATABASE_URL` as the backend and set `OPENROUTER_API_KEY` for interview replies.
- Save the Discord webhook URL in `infrastructure/monitoring/prometheus/secrets/discord_webhook_url.txt`. Keep credentials out of Git.

Start the stack and check its status.

```bash
make
make ps
```

Open [TalentFit](https://localhost), [Grafana](http://127.0.0.1:3001), or [Kibana](http://localhost:5601). Run `make down` to stop the stack and keep its data.

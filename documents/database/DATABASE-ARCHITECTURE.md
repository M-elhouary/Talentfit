# Database Architecture & Implementation Guide

**Author:** Jamal (Technical Lead and Security Developer)
**Branch:** `feat/database`  
**ORM:** Prisma v6 with PostgreSQL  
**Last Updated:** 2026-10-09

---

## Table of Contents

1. [Overview](#1-overview)
2. [Why Prisma?](#2-why-prisma)
3. [How to Run the Database Locally](#3-how-to-run-the-database-locally)
4. [Entity-Relationship Diagram](#4-entity-relationship-diagram)
5. [Models Explained (One by One)](#5-models-explained-one-by-one)
6. [Prisma Concepts the Team Must Know](#6-prisma-concepts-the-team-must-know)
7. [Migrations History](#7-migrations-history)
8. [Commit History & Reasoning](#8-commit-history--reasoning)
9. [Key Files & Where to Find Them](#9-key-files--where-to-find-them)
10. [How to Use the Database in Your Code](#10-how-to-use-the-database-in-your-code)
11. [Troubleshooting & Lessons Learned](#11-troubleshooting--lessons-learned)
12. [Roles & Security (Postgres Init)](#12-roles--security-postgres-init)
13. [What's Next](#13-whats-next)

---

## 1. Overview

This document explains the database work owned by Jamal on the `feat/database` branch. Jamal owns the database architecture, Prisma schema, migrations, relationships, constraints, and data-integrity rules required for the First Milestone and beyond.

The database is the foundation that every other part of the project depends on:
- **Adam** (Frontend) will query Users, StudentProfiles, Workspaces, Submissions, CompanyProfiles, Organizations, Labs, and Reviews through the API.
- **Salah** (Backend) will implement and maintain the API and database access for these domains, using Jamal's approved schema and migrations.
- **Mohamed** (DevOps & AI) will use WorkspaceTemplates and AIReviewJobs for infrastructure and AI pipelines.
- **Simo** (AI Developer) will read Submissions and write AIReports through the backend services.

Everything in this branch maps directly to our [Architecture Decision Records (ADR-002)](../architecture/docs_architecture_architecture-decisions_Version2.md) and the [First Milestone requirements](../architecture/docs_product_first-milestone_Version2.md).

---

## 2. Why Prisma?

I chose Prisma as our ORM for the following reasons:

| Reason | Explanation |
|--------|-------------|
| **Type Safety** | Prisma generates TypeScript types directly from the schema. When Adam or Salah call `prisma.user.findUnique(...)`, they get full autocomplete and compile-time error checking. No raw SQL mistakes. |
| **Migration System** | Every schema change creates a versioned `.sql` migration file. We can see exactly what SQL ran against the database, roll back if needed, and keep the entire team in sync. |
| **Single Source of Truth** | The `schema.prisma` file is the one file that defines all our tables, relationships, enums, and constraints. No need to write SQL by hand or keep separate documentation. |
| **ADR Compliance** | ADR-002 mandates a `routes → controller → service → repository` flow. Prisma sits cleanly at the repository layer, generating a client that services import directly. |

### Important Version Note

We are using **Prisma v6 (stable)**. During initial setup, `npx prisma init` accidentally installed Prisma v8 (Release Candidate), which caused multiple issues:
- Renamed CLI commands (`migrate` → `migration`)
- Auto-generated unwanted AI skill folders (`.claude/`, `.cursor/`, `.agents/`, `.devin/`)
- Version mismatch between `prisma` CLI and `@prisma/client`

**All of this has been resolved.** The project is locked to Prisma v6. When running Prisma commands from your terminal, always use:
```bash
npx prisma@6 migrate dev --name <migration_name>
```

---

## 3. How to Run the Database Locally

### Prerequisites
- Docker & Docker Compose installed
- Node.js 20+
- The `.env` file at the project root (ask Jamal or Mohamed if you don't have it)

### Steps

```bash
# 1. Start the PostgreSQL database container
docker compose -f compose.dev.yaml up -d db

# 2. Navigate to the API package
cd apps/backend

# 3. Install dependencies
npm install

# 4. Make sure you have a .env file in apps/backend/ with:
#    DATABASE_URL="postgresql://postgres:<password>@localhost:5432/transcendence"
#    (Ask Jamal for the exact credentials)

# 5. Apply all migrations to your local database
npx prisma@6 migrate dev

# 6. (Optional) Open Prisma Studio to visually browse the database
npx prisma@6 studio
```

### Verifying It Works
After running `migrate dev`, you should see output like:
```
Your database is now in sync with your schema.
✔ Generated Prisma Client (v6.19.3)
```

---

## 4. Entity-Relationship Diagram

Here is how all the models relate to each other:

```
┌──────────────────────────────────────────────────────────────────────┐
│                          USER (users)                                │
│  id, email, passwordHash, role, isActive, createdAt, updatedAt      │
├─────────┬────────────┬──────────────┬──────────────┬────────────────┤
│         │            │              │              │                │
│    1:N  │       1:1  │         1:1  │         1:N  │           1:N  │
│         ▼            ▼              ▼              ▼                ▼
│   ┌─────────┐  ┌───────────┐  ┌──────────┐  ┌───────────┐  ┌───────────┐
│   │ Session │  │ Student   │  │ Company  │  │ Org       │  │ Workspace │
│   │         │  │ Profile   │  │ Profile  │  │ Member    │  │           │
│   └─────────┘  └───────────┘  └────┬─────┘  └─────┬─────┘  └─────┬─────┘
│                                    │               │              │
│                               1:1  │          N:1  │         N:1  │
│                                    ▼               ▼              ▼
│                             ┌──────────────┐ ┌───────────┐  ┌───────────┐
│                             │ Organization │ │ Organiz.  │  │ Lab       │
│                             │              │ │           │  │ Version   │
│                             └──────┬───────┘ └───────────┘  └─────┬─────┘
│                                    │                              │
│                               1:N  │                         N:1  │
│                                    ▼                              ▼
│                             ┌──────────────┐              ┌───────────┐
│                             │ Org Member   │              │ Lab       │
│                             └──────────────┘              └───────────┘
│                                                                      │
│  ┌───────────┐    ┌──────────────────┐                               │
│  │ File      │    │ WorkspaceTemplate│  (standalone, no relations)   │
│  └───────────┘    └──────────────────┘                               │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 5. Models Explained (One by One)

### 5.1 User (`users` table)

The central entity. Every person on the platform (student, company, or admin) is a User.

| Field | Type | Purpose |
|-------|------|---------|
| `id` | UUID | Primary key, auto-generated |
| `email` | String (unique) | Login identifier |
| `passwordHash` | String | bcrypt-hashed password (never store plain text — security requirement) |
| `role` | UserRole enum | `STUDENT`, `COMPANY`, or `ADMIN` — used by auth middleware for role-based access control |
| `isActive` | Boolean | Soft-delete flag. Deactivated users cannot log in |
| `createdAt` | DateTime | Auto-set on creation |
| `updatedAt` | DateTime | Auto-updated by Prisma on every write |

**Reverse relations:** `sessions`, `studentProfile`, `companyProfile`, `organizationMemberships`, `workspaces`

### 5.2 Session (`sessions` table)

Tracks active login sessions. When a user logs in, a session is created. When they log out, it's deleted.

| Field | Type | Purpose |
|-------|------|---------|
| `id` | UUID | Primary key |
| `userId` | UUID (FK → users) | Which user owns this session |
| `token` | String (unique) | The session/JWT token string |
| `expiresAt` | DateTime | When this session expires |
| `createdAt` | DateTime | When the session was created |

**Why sessions in the database?** Instead of stateless JWTs only, storing sessions allows us to:
- Instantly revoke access (delete the session row)
- Track active devices
- Enforce "single session" or "max 3 sessions" policies

**Cascade:** If a User is deleted, all their sessions are automatically deleted (`onDelete: Cascade`).

### 5.3 StudentProfile (`student_profiles` table)

Extended profile information for users with role `STUDENT`.

| Field | Type | Purpose |
|-------|------|---------|
| `userId` | UUID (unique FK → users) | One-to-one link to User |
| `firstName`, `lastName` | String | Personal name |
| `careerPath` | CareerPath enum | `FRONTEND`, `BACKEND`, or `FULLSTACK` |
| `skills` | String[] | Array of skill tags (e.g., `["TypeScript", "React"]`) |
| `education` | String? | Optional education info |
| `bio` | String? | Optional bio |
| `isComplete` | Boolean | Whether the profile has all required fields filled — used for the "profile completion" feature in Milestone 1 |

### 5.4 CompanyProfile (`company_profiles` table)

Extended profile for users with role `COMPANY`.

| Field | Type | Purpose |
|-------|------|---------|
| `userId` | UUID (unique FK → users) | One-to-one link to User |
| `companyName` | String | Official company name |
| `contactName` | String | Point-of-contact person |
| `verificationStatus` | VerificationStatus enum | `PENDING`, `VERIFIED`, or `REJECTED` — Admins verify companies before they can publish labs |

**Why verification?** Per the First Milestone demo requirement #8: "Admin can see pending company verification." Companies must be verified before they can create labs or contact students.

### 5.5 Organization (`organizations` table)

A company can create an Organization to manage team members who share access to the company's labs and candidate reviews.

| Field | Type | Purpose |
|-------|------|---------|
| `companyId` | UUID (unique FK → company_profiles) | One-to-one: each company has at most one organization |
| `name` | String | Organization display name |

### 5.6 OrganizationMember (`organization_members` table)

Join table linking Users to Organizations.

| Field | Type | Purpose |
|-------|------|---------|
| `organizationId` | UUID (FK → organizations) | Which organization |
| `userId` | UUID (FK → users) | Which user is a member |

**Composite unique constraint:** `@@unique([organizationId, userId])` — a user cannot be added to the same organization twice.

### 5.7 File (`files` table)

Tracks uploaded files (CVs, profile pictures, lab attachments).

| Field | Type | Purpose |
|-------|------|---------|
| `uploadedBy` | UUID | The user who uploaded the file (plain UUID for now, relation deferred) |
| `filename` | String | Original filename |
| `storagePath` | String | Path on disk or object storage URL |

### 5.8 Lab (`labs` table)

A Lab is a technical challenge created by a company, linked to an Opportunity.

| Field | Type | Purpose |
|-------|------|---------|
| `opportunityId` | UUID (unique) | Links to the Opportunity model (relation deferred until Opportunity model is created) |

**Has many:** `versions` (LabVersion[])

### 5.9 LabVersion (`lab_versions` table)

Each Lab can have multiple immutable versions. Once published, a version cannot be edited — a new version is created instead.

| Field | Type | Purpose |
|-------|------|---------|
| `labId` | UUID (FK → labs) | Which lab this version belongs to |
| `versionNumber` | Int | Sequential version number |
| `instructions` | String | What the student must do |
| `deliverables` | String | What the student must submit |
| `rubric` | Json | Structured grading criteria (stored as JSON for flexibility) |

**Composite unique constraint:** `@@unique([labId, versionNumber])` — no two versions of the same lab can share a version number.

### 5.10 WorkspaceTemplate (`workspace_templates` table)

Defines the available execution environments (e.g., "Node.js 20", "Python 3.12").

| Field | Type | Purpose |
|-------|------|---------|
| `name` | String (unique) | Template name (e.g., "node-20") |
| `runtime` | String | Runtime identifier |
| `isActive` | Boolean | Whether this template is available for new workspaces |

**Standalone model** — no foreign keys. Mohamed owns these templates and provisions them through DevOps infrastructure.

### 5.11 Workspace (`workspaces` table)

A student's active coding environment for a specific lab version.

| Field | Type | Purpose |
|-------|------|---------|
| `studentId` | UUID (FK → users) | Which student owns this workspace |
| `labVersionId` | UUID (FK → lab_versions) | Which lab version they're working on |
| `status` | String | Current state: `"CREATING"`, `"RUNNING"`, `"STOPPED"`, etc. |

---

## 6. Prisma Concepts the Team Must Know

### 6.1 Reverse Relations (Bidirectional)

This is the #1 thing that caused issues during development. **Prisma requires every relation to be defined on both sides.**

If model `A` has a field pointing to model `B`, then model `B` must also have a field pointing back to model `A`.

**Example:**
```prisma
// Session points to User
model Session {
  userId String @db.Uuid
  user   User   @relation(fields: [userId], references: [id])  // ← forward relation
}

// User MUST point back to Session
model User {
  sessions Session[]  // ← reverse relation (REQUIRED)
}
```

**Why?** Three reasons:
1. **Type Safety:** Prisma generates `prisma.user.findUnique({ include: { sessions: true } })` — without the reverse field, this query doesn't exist.
2. **Nested Writes:** You can create a User and their Sessions in a single atomic transaction.
3. **Cascade Evaluation:** Prisma needs both sides to correctly evaluate `onDelete: Cascade`.

### 6.2 `@map()` Convention

We use `@map("snake_case")` on every field and `@@map("table_name")` on every model. This means:
- **In TypeScript code:** You write `user.passwordHash` (camelCase) — clean and idiomatic.
- **In the database:** The actual column is `password_hash` (snake_case) — standard PostgreSQL convention.

### 6.3 Migrations

Every time the schema changes, running `npx prisma@6 migrate dev --name <name>` creates a new folder under `prisma/migrations/` with a `.sql` file showing the exact SQL that was executed. **Never edit migration files after they've been applied.**

### 6.4 The Prisma Client Singleton

Located at `apps/backend/src/database/client.ts`:
```typescript
import { PrismaClient } from '@prisma/client';
export const prisma = new PrismaClient();
```

**Always import from this file.** Never create a new `PrismaClient()` elsewhere. Multiple instances cause connection pool exhaustion.

---

## 7. Migrations History

| # | Migration Name | Date | What It Created |
|---|---------------|------|-----------------|
| 1 | `initial_schema` | 2026-10-07 | `users`, `sessions`, `student_profiles`, `company_profiles` tables + all enums (`UserRole`, `CareerPath`, `VerificationStatus`) |
| 2 | `add_organization` | 2026-10-08 | `organizations`, `organization_members` tables |
| 3 | `add_file_model` | 2026-10-09 | `files` table |
| 4 | `add_labs` | 2026-10-09 | `labs`, `lab_versions` tables |
| 5 | `add_workspace_templat` | 2026-10-09 | `workspace_templates` table |
| 6 | `add_workspace` | 2026-10-09 | `workspaces` table |



## 9. Key Files & Where to Find Them

| File | Purpose |
|------|---------|
| `apps/backend/prisma/schema.prisma` | **THE source of truth** for all database models, enums, and relations |
| `apps/backend/prisma/migrations/` | All migration SQL files (auto-generated, do not edit) |
| `apps/backend/src/database/client.ts` | Singleton PrismaClient — import this in all backend code |
| `apps/backend/src/config/index.ts` | Validated environment configuration |
| `apps/backend/package.json` | Dependencies including `@prisma/client` and `prisma` |
| `apps/backend/.env` | Local database connection string (**not committed to git**) |
| `compose.dev.yaml` | Docker Compose — database runs here with port 5432 exposed |

---

## 10. How to Use the Database in Your Code

### Querying Data (for Adam, Salah, and everyone)

```typescript
// Import the singleton client
import { prisma } from '../database/client';

// Find a user by email
const user = await prisma.user.findUnique({
  where: { email: 'student@example.com' },
});

// Find a user with their profile included
const userWithProfile = await prisma.user.findUnique({
  where: { id: userId },
  include: { studentProfile: true },
});

// Create a new user
const newUser = await prisma.user.create({
  data: {
    email: 'new@example.com',
    passwordHash: hashedPassword,
    role: 'STUDENT',
  },
});

// Create a user AND their profile in one atomic transaction
const userAndProfile = await prisma.user.create({
  data: {
    email: 'new@example.com',
    passwordHash: hashedPassword,
    role: 'STUDENT',
    studentProfile: {
      create: {
        firstName: 'John',
        lastName: 'Doe',
        careerPath: 'FULLSTACK',
      },
    },
  },
  include: { studentProfile: true },
});
```

### TypeScript Types (Auto-Generated)

Prisma generates types for every model. You can import them:
```typescript
import type { User, StudentProfile, UserRole } from '@prisma/client';
```

These types are automatically regenerated every time you run `npx prisma@6 migrate dev` or `npx prisma@6 generate`.

---

## 11. Troubleshooting & Lessons Learned

### Problem: `npx prisma migrate dev` says "No command registered for migrate"
**Cause:** Your npx cache is running Prisma v8 instead of v6.  
**Fix:** Always use `npx prisma@6 migrate dev`.

### Problem: `"Exit prior to config file resolving"`
**Cause:** Invalid JSON in `package.json` (comments or trailing commas).  
**Fix:** JSON does not allow `//` comments or trailing commas. Remove them.

### Problem: Prisma validation error about missing opposite relation field
**Cause:** Every `@relation()` in one model requires a matching reverse field in the target model.  
**Fix:** Go to the target model and add the reverse field (e.g., `sessions Session[]` on User).

### Problem: `Authentication failed against database server`
**Cause:** The `DATABASE_URL` in `.env` has incorrect credentials, or the database isn't running.  
**Fix:** Verify credentials match your Docker `.env`, and ensure `docker compose -f compose.dev.yaml up -d db` is running.

### Problem: `address already in use` on port 5432
**Cause:** A native PostgreSQL installation is running on the host and blocking Docker from binding port 5432.  
**Fix:** Either stop the native PostgreSQL service (`sudo systemctl stop postgresql`) or use the native instance directly.

---

## 12. Roles & Security (Postgres Init)

**Owner of the *logic*: Database / ORM / Security.**
**Owner of the *execution* (container, volumes): Infra.**

| File | Who owns it | What it owns |
|------|-------------|--------------|
| `infrastructure/postgres/init/00-init.sh` | DB / Security | Creates the app role, sets its password, least-privilege GRANTs. |
| `infrastructure/postgres/init/00-init.sql` | DB / Security | Extensions (`pgcrypto`), revoking `PUBLIC CREATE` on `public` schema. |
| `infrastructure/postgres/entrypoint.sh` | Infra | Starts Postgres, waits for readiness, runs `.sh` then `.sql` every boot. |
| `compose.yaml` / `compose.dev.yaml` db service | Infra | Volumes, env vars, localhost-only port bind, healthcheck. |

### Database roles

* **`POSTGRES_USER` (`postgres`)** — admin/superuser. Used **only** by init scripts
  and container healthchecks. Never used by the backend at runtime.
* **`APP_DB_USER` (`transcendence_api`)** — runtime role used by Prisma via
  `DATABASE_URL`. Created by `00-init.sh` as
  `LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION`.

### Password handling

* Passwords come from `.env` (`APP_DB_PASSWORD`, `POSTGRES_PASSWORD`).
  They are passed to SQL as psql variables (`:'var'`) and quoted with
  `format(%L)` / `%I` — never shell-interpolated into SQL strings.
* The init script runs **every container start**, so a rotated password
  takes effect without wiping the volume.
* `00-init.sh` fails fast if any required env var is missing, instead of
  creating a role with an empty password.

### Least-privilege GRANTs (from 00-init.sh)

* Database: `CONNECT, CREATE, TEMPORARY` (no `ALL PRIVILEGES`).
* Schema `public`: `USAGE, CREATE` (needed for Prisma migrations + runtime).
* `ALTER DEFAULT PRIVILEGES` for both the admin and app roles, so tables created
  in the future (including `_prisma_migrations`) are reachable by the app role.
* `00-init.sql` revokes `CREATE ON SCHEMA public FROM PUBLIC`.

### Network

* Postgres is bound to `127.0.0.1:${POSTGRES_PORT}` in both
  `compose.yaml` and `compose.dev.yaml`. It is **not** exposed on `0.0.0.0`.

### Review process

Fixes to init *contents* are reviewed by DB/Security; fixes to *how they run*
(entrypoint, compose) are reviewed by Infra. Both must approve a change that
crosses the boundary.

> **Detailed Startup & Command Guide:**  
> For the complete command-by-command explanation, line-by-line breakdown, and startup execution steps for DevOps, see **[`documents/development/database-init.md`](../development/database-init.md)**.

---

## 13. What's Next

The remaining work on this branch includes:

| Priority | Model/Feature | Description |
|----------|--------------|-------------|
| **High** | Opportunity | Company job/internship postings — will complete the Lab → Opportunity relation |
| **High** | Submission & SubmissionVersion | Student lab submissions with immutable snapshots |
| **High** | AIReviewJob & AIReport | Background AI grading jobs and their generated reports |
| **Medium** | Conversation & Message | Company-student chat system |
| **Medium** | Notification | In-app notification system |
| **Low** | Seed script | Development seed data for testing |

After the schema is complete, the next phase is building the **Express backend services** (auth, profiles, sessions) that use these models — following the `routes → controller → service → repository` pattern defined in ADR-002.

---

> **Questions?** Ask Jamal in the team chat or open an issue on the repo. If you need database credentials for local development, ask Jamal or Mohamed directly — never commit `.env` files.

# Database Initialization & Startup Guide

**Audience:** Infrastructure and backend contributors
**Last Updated:** 2026-11-09

---

## Table of Contents

1. [Overview — What Happens at Startup](#1-overview--what-happens-at-startup)
2. [Architecture Diagram](#2-architecture-diagram)
3. [Init Scripts Explained](#3-init-scripts-explained)
4. [Environment Variables Required](#4-environment-variables-required)
5. [How Docker Compose Wires It Together](#5-how-docker-compose-wires-it-together)
6. [Prisma Migrations — The Second Init Phase](#6-prisma-migrations--the-second-init-phase)
7. [Complete Startup Sequence (Step by Step)](#7-complete-startup-sequence-step-by-step)
8. [First-Time Setup (Fresh Deploy)](#8-first-time-setup-fresh-deploy)
9. [Routine Restarts](#9-routine-restarts)
10. [Resetting the Database](#10-resetting-the-database)
11. [Troubleshooting](#11-troubleshooting)
12. [File Reference](#12-file-reference)

---

## 1. Overview — What Happens at Startup

The database initialization has **two phases** that run in sequence:

| Phase | What runs | Who owns it | When it runs |
|-------|-----------|-------------|--------------|
| **Phase 1 — Postgres Init** | `entrypoint.sh` → `00-init.sh` → `00-init.sql` | Infra (entrypoint) + DB/Security (init scripts) | Every container start |
| **Phase 2 — Prisma Migrations** | `prisma migrate deploy` | Backend | After DB is healthy, before app serves traffic |

**Phase 1** creates the database role (`APP_DB_USER`), sets permissions, and installs extensions.  
**Phase 2** creates/updates all application tables using Prisma's migration system.

> [!IMPORTANT]
> Both phases must complete successfully before the backend can serve requests. The backend's `depends_on: db: condition: service_healthy` in Compose ensures Phase 1 is done, but Phase 2 (Prisma migrations) must be triggered explicitly.

---

## 2. Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CONTAINER START                              │
│                                                                     │
│  ┌──────────────────────────────┐                                   │
│  │   entrypoint.sh (Phase 1)   │                                    │
│  │   Owner: Infra              │                                    │
│  │                              │                                    │
│  │  1. Start Postgres in bg     │                                    │
│  │  2. Wait for pg_isready      │                                    │
│  │  3. Run *.sh scripts  ───────┼──▶  00-init.sh                    │
│  │     (create role, grants)    │     • Create APP_DB_USER           │
│  │                              │     • GRANT least-privilege perms  │
│  │  4. Run *.sql scripts ───────┼──▶  00-init.sql                   │
│  │     (extensions, hardening)  │     • CREATE EXTENSION pgcrypto   │
│  │                              │     • REVOKE PUBLIC CREATE         │
│  │  5. Keep Postgres running    │                                    │
│  └──────────────────────────────┘                                   │
│                                                                     │
│  ─── db container reports healthy (pg_isready passes) ───           │
│                                                                     │
│  ┌──────────────────────────────┐                                   │
│  │   Backend container (Phase 2)│                                    │
│  │   Owner: Backend             │                                    │
│  │                              │                                    │
│  │  1. prisma migrate deploy    │  ◀── creates/updates all tables   │
│  │  2. Start Express server     │                                    │
│  └──────────────────────────────┘                                   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 3. Init Scripts Explained

All files live in `infrastructure/postgres/`:

## 3. Init Scripts Explained — Command by Command

DevOps engineers and developers often ask about the specific Postgres commands inside our initialization scripts. Here is the full breakdown of why each command is used, what it does, and why it is written that way.

### 3.1 `entrypoint.sh` — Container Bootstrap

**Path:** [`infrastructure/postgres/entrypoint.sh`](../../infrastructure/postgres/entrypoint.sh)
**Owner:** Infra (DevOps)

```sh
#!/bin/sh
set -e
```
* **`set -e`**: Aborts the script immediately if any command returns a non-zero exit code, preventing silent initialization failures.

```sh
if [ -x "/usr/local/bin/docker-entrypoint.sh" ]; then
  /usr/local/bin/docker-entrypoint.sh postgres &
else
  postgres &
fi
PG_PID=$!
```
* **Background start (`&`) and PID capture (`PG_PID=$!`)**: Starts the PostgreSQL engine in the background and saves its process ID.
* **Why not use standard Docker `/docker-entrypoint-initdb.d`?** Standard Postgres Docker containers only execute init scripts on an **empty data directory** (the very first run). If passwords rotate in `.env` or permissions change, standard Docker ignores the init scripts on subsequent starts unless the volume is deleted! Our entrypoint runs init scripts on **every start**, keeping passwords and permissions synchronized automatically without losing data.

```sh
until pg_isready -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" > /dev/null 2>&1; do
  sleep 1
done
```
* **`pg_isready`**: Official PostgreSQL polling tool. Checks whether Postgres is ready to accept queries on localhost before attempting to execute SQL.

```sh
  for f in /docker-entrypoint-initdb.d/*.sh; do
    [ -e "$f" ] || continue
    echo "Processing $f..."
    sh "$f"
  done
```
* **Execute `.sh` scripts first**: Runs shell scripts (such as `00-init.sh`) so environment variables can be validated and expanded.

```sh
  for f in /docker-entrypoint-initdb.d/*.sql; do
    [ -e "$f" ] || continue
    echo "Processing $f..."
    psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
      -v app_user="$APP_DB_USER" \
      -v app_db="$POSTGRES_DB" \
      -v admin_user="$POSTGRES_USER" \
      -f "$f"
  done
```
* **Execute `.sql` scripts**:
  * `-v ON_ERROR_STOP=1`: Stops execution if any SQL statement fails.
  * `-v name="value"`: Passes environment variables as internal `psql` variables. SQL files can reference them safely as `:'var'` without shell injection risks.

```sh
wait $PG_PID
```
* **Process monitor**: Keeps the Docker container running as long as PostgreSQL runs. If Postgres terminates or crashes, the container stops and reports the failure.

---

### 3.2 `init/00-init.sh` — Database User, Roles & Least-Privilege Grants

**Path:** [`infrastructure/postgres/init/00-init.sh`](../../infrastructure/postgres/init/00-init.sh)
**Owner:** DB / Security

#### Command 1: Environment Validation
```sh
if [ -z "${APP_DB_USER:-}" ]; then echo "ERROR: APP_DB_USER is required" >&2; exit 1; fi
if [ -z "${APP_DB_PASSWORD:-}" ]; then echo "ERROR: APP_DB_PASSWORD is required" >&2; exit 1; fi
if [ -z "${POSTGRES_DB:-}" ]; then echo "ERROR: POSTGRES_DB is required" >&2; exit 1; fi
if [ -z "${POSTGRES_USER:-}" ]; then echo "ERROR: POSTGRES_USER is required" >&2; exit 1; fi
```
* **Why**: Fails fast with an informative error if someone forgot to define credentials in `.env`. Prevents creating a user with an empty username or password.

#### Command 2: Create or Update User Role Idempotently
```sh
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v app_user="$APP_DB_USER" \
  -v app_password="$APP_DB_PASSWORD" <<'SQL'
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'app_user') THEN
        EXECUTE format('ALTER USER %I WITH PASSWORD %L LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION', :'app_user', :'app_password');
    ELSE
        EXECUTE format('CREATE USER %I WITH PASSWORD %L LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION', :'app_user', :'app_password');
    END IF;
END
$$;
SQL
```
* **`DO $$ ... $$;`**: Anonymous PL/pgSQL code block. Standard SQL in Postgres does not support `IF ... ELSE` statements; PL/pgSQL is required for conditional logic.
* **`SELECT 1 FROM pg_roles WHERE rolname = :'app_user'`**: Checks PostgreSQL's system catalog `pg_roles` to determine if the user already exists.
* **`EXECUTE format(...)`**: DDL statements (like `CREATE USER` and `ALTER USER`) cannot accept SQL positional parameters (`$1`, `$2`). Dynamic SQL with `EXECUTE format(...)` is required to construct the command safely.
* **`%I` vs `%L` (Critical Security Distinction)**:
  * `%I` formats the value as an **SQL identifier** (e.g. usernames, table names) and escapes it with double quotes (`"..."`).
  * `%L` formats the value as an **SQL literal** (e.g. string values, passwords) and escapes single quotes (`'...'`), preventing SQL injection even if passwords contain `'`, `;`, or spaces.
* **Role flags explained**:
  * `LOGIN`: Allows the role to authenticate and establish connections.
  * `NOSUPERUSER`: Denies administrative superuser powers.
  * `NOCREATEDB`: Role cannot create new databases.
  * `NOCREATEROLE`: Role cannot create, modify, or delete other users.
  * `NOREPLICATION`: Role cannot initiate streaming replication.

#### Command 3: Database & Schema Grants (Least Privilege)
```sql
EXECUTE format('GRANT CONNECT, CREATE, TEMPORARY ON DATABASE %I TO %I', :'app_db', :'app_user');
EXECUTE format('GRANT USAGE, CREATE ON SCHEMA public TO %I', :'app_user');
```
* **Why not `GRANT ALL PRIVILEGES`?** Production security requires least privilege:
  * `CONNECT`: Allows establishing a connection to this database.
  * `TEMPORARY`: Allows creating temporary tables for queries and sorting.
  * `CREATE` on database: Allows creating schemas if needed.
  * `USAGE` on schema public: Allows reading and referencing tables, types, and sequences.
  * `CREATE` on schema public: Required by Prisma migrations to create and alter application tables.

#### Command 4: Default Privileges (Future Objects)
```sql
-- For objects created by the admin:
EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON TABLES TO %I', :'admin_user', :'app_user');
EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON SEQUENCES TO %I', :'admin_user', :'app_user');
EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON FUNCTIONS TO %I', :'admin_user', :'app_user');

-- For objects created by the app user:
EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON TABLES TO %I', :'app_user', :'app_user');
EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON SEQUENCES TO %I', :'app_user', :'app_user');
EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON FUNCTIONS TO %I', :'app_user', :'app_user');
```
* **Why is `ALTER DEFAULT PRIVILEGES` necessary?**
  * In PostgreSQL, standard `GRANT` only affects tables that **already exist**. When migrations run tomorrow and create new tables, normal permissions do NOT automatically apply to those new tables!
  * If a migration or script ever runs under the admin role (`postgres`), the application role would be locked out of the newly created tables without this grant.
  * `ALTER DEFAULT PRIVILEGES` ensures that any future tables, sequences, and functions created in `public` automatically grant full access to `APP_DB_USER`.

---

### 3.3 `init/00-init.sql` — Extensions & Schema Hardening

**Path:** [`infrastructure/postgres/init/00-init.sql`](../../infrastructure/postgres/init/00-init.sql)
**Owner:** DB / Security

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
```
* **`pgcrypto` extension**: Installs cryptographic hashing and UUID generation functions (e.g. `gen_random_uuid()`), which Prisma uses for UUID primary keys.

```sql
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
```
* **Schema hardening**: In older PostgreSQL versions, the pseudo-role `PUBLIC` (representing all database users) has permission to create tables in `public` by default. Revoking this ensures only explicitly authorized roles (`APP_DB_USER` and superuser) can create database objects.

```sql
DO $$
BEGIN
    IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
        NULL;
    END IF;
END
$$;
```
* **`to_regclass('public._prisma_migrations')`**: Checks if the Prisma migration history table already exists without throwing an error if it doesn't. Ensures subsequent container restarts never crash on existing migration state.

---

## 4. Environment Variables Required

Set database credentials in `apps/backend/.env`; the `db` service reads that
service file. Compose port mappings such as `POSTGRES_HOST_PORT` belong in the
root `.env`:

| Variable | Example | Used by | Purpose |
|----------|---------|---------|---------|
| `POSTGRES_DB` | `transcendence` | Postgres, init scripts | Name of the database |
| `POSTGRES_USER` | `postgres` | Postgres, init scripts | Superuser (admin only — never used at runtime) |
| `POSTGRES_PASSWORD` | `<strong random>` | Postgres | Superuser password |
| `APP_DB_USER` | `transcendence_api` | Init scripts, backend | Runtime application role |
| `APP_DB_PASSWORD` | `<strong random>` | Init scripts, backend | Runtime role password |
| `POSTGRES_PORT` | `5432` | Compose, backend | Postgres port inside the Docker network (keep at `5432`; the image listens there) |
| `POSTGRES_HOST_PORT` | `5432` | Compose, host tools | Host port mapped to the container, e.g. `5433` when the host already runs Postgres |

> [!CAUTION]
> Never use the default `change_me` passwords in any deployed environment. Generate strong passwords with: `openssl rand -hex 32`

Set `DATABASE_URL` in `apps/backend/.env` to use the **internal** Docker network:

```
DATABASE_URL=postgresql://${APP_DB_USER}:${APP_DB_PASSWORD}@db:${POSTGRES_PORT}/${POSTGRES_DB}
```

For tools running on the **host** (e.g. Prisma Studio or a local backend), change
`DATABASE_URL` in `apps/backend/.env` to use
`localhost:${POSTGRES_HOST_PORT}` while running the tool.

---

## 5. How Docker Compose Wires It Together

Both Compose configurations load database credentials from the backend service
environment file:

```yaml
db:
  image: postgres:18-alpine
  env_file:
    - ./apps/backend/.env
  ports:
    - "127.0.0.1:${POSTGRES_HOST_PORT:-5432}:${POSTGRES_PORT}"
  volumes:
    - postgres_data:/var/lib/postgresql                          # Persistent data
    - ./infrastructure/postgres/entrypoint.sh:/entrypoint.sh:ro  # Custom bootstrap
    - ./infrastructure/postgres/init:/docker-entrypoint-initdb.d:ro  # Init scripts
  entrypoint: ['/entrypoint.sh']   # Override default entrypoint
```

**What the volume mounts do:**

| Mount | Source | Target | Purpose |
|-------|--------|--------|---------|
| Named volume | `postgres_data` | `/var/lib/postgresql` | Persists database data across restarts |
| Bind mount | `./infrastructure/postgres/entrypoint.sh` | `/entrypoint.sh` | Custom entrypoint that re-runs init on every start |
| Bind mount | `./infrastructure/postgres/init/` | `/docker-entrypoint-initdb.d/` | Directory of init scripts (.sh and .sql) |

**The `backend` service depends on `db`:**

```yaml
backend:
  depends_on:
    db:
      condition: service_healthy
```

This means Docker Compose will not start the backend until the `db` healthcheck passes (`pg_isready`).

---

## 6. Prisma Migrations — The Second Init Phase

After Phase 1 (Postgres init scripts) completes and the database is healthy, the application tables must be created using Prisma migrations.

### What are Prisma migrations?

Prisma migrations are versioned SQL files stored in `apps/backend/prisma/migrations/`. Each migration creates or modifies database tables. They are the **source of truth** for the application schema.

### The key command

```bash
npx prisma migrate deploy
```

This command:
- Reads all migration files from `apps/backend/prisma/migrations/`
- Compares them against the `_prisma_migrations` table in the database
- Applies any unapplied migrations in order
- Is **safe to run multiple times** (idempotent — already-applied migrations are skipped)
- Is **production-safe** (unlike `migrate dev`, it never resets data or prompts interactively)

> [!WARNING]
> **Do NOT use `prisma migrate dev` in production or CI.** That command is interactive and can reset the database. Always use `prisma migrate deploy` for non-local environments.

### Running migrations in the Docker context

**Option A — Exec into the running backend container:**

```bash
# Development
docker compose -p talentfit_dev -f compose.dev.yaml exec backend \
  npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma

# Production
docker compose -f compose.yaml exec backend \
  npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma
```

**Option B — One-off container (recommended for CI/CD):**

```bash
docker compose -p talentfit_dev -f compose.dev.yaml run --rm backend \
  npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma
```

**Option C — Integrate into backend Dockerfile CMD (automated startup):**

To make migrations run automatically before the server starts, modify the backend startup command. See [Section 7](#7-complete-startup-sequence-step-by-step) below.

---

## 7. Complete Startup Sequence (Step by Step)

### Development Environment

```bash
# 1. Configure shared Compose settings and backend credentials
cp .env.example .env
cp apps/backend/.env.example apps/backend/.env
# Set real passwords in apps/backend/.env

# 2. Start all services (builds images on first run)
docker compose -p talentfit_dev -f compose.dev.yaml up -d --build --wait

# 3. Wait for db to be healthy (--wait handles this, but to verify manually):
docker compose -p talentfit_dev -f compose.dev.yaml ps
# Look for: data_base_dev ... healthy

# 4. Run Prisma migrations to create application tables
docker compose -p talentfit_dev -f compose.dev.yaml exec backend \
  npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma

# 5. Verify the API is working
curl -i http://localhost:8081/api/health
```

### Production Environment

```bash
# 1. Ensure .env and apps/backend/.env are configured with strong passwords
# 2. Start services
docker compose -f compose.prod.yaml up -d --build --wait

# 3. Run migrations
docker compose -f compose.yaml exec backend \
  npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma

# 4. Verify
curl -i http://localhost:8080/api/health
```

### Automated Startup (Optional — for CI/CD or deployment scripts)

Create a startup wrapper script or modify the Docker CMD to run migrations before starting the server. Example startup script:

**`infrastructure/scripts/backend-entrypoint.sh`:**

```bash
#!/bin/sh
set -e

echo "Running Prisma migrations..."
npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma

echo "Starting backend server..."
exec "$@"
```

Then in the production Dockerfile, change the CMD to:

```dockerfile
COPY --chown=node:node infrastructure/scripts/backend-entrypoint.sh /app/entrypoint.sh
ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["node", "apps/backend/dist/server.js"]
```

> [!TIP]
> For development, this automation is less important since you can just `exec` into the container. For production/staging/CI, automating migrations in the startup sequence prevents forgotten deploys.

---

## 8. First-Time Setup (Fresh Deploy)

When deploying to a new environment with no existing database:

```bash
# 1. Configure environment
cp .env.example .env
cp apps/backend/.env.example apps/backend/.env
# Edit apps/backend/.env with real passwords:
#   POSTGRES_PASSWORD=<openssl rand -hex 32>
#   APP_DB_PASSWORD=<openssl rand -hex 32>

# 2. Start the database first
docker compose -p talentfit_dev -f compose.dev.yaml up -d db
# Wait for it to be healthy
docker compose -p talentfit_dev -f compose.dev.yaml ps

# 3. Check the init scripts ran successfully
docker compose -p talentfit_dev -f compose.dev.yaml logs db
# You should see:
#   Starting PostgreSQL...
#   PostgreSQL is ready!
#   Running initialization scripts...
#   Creating database role transcendence_api if not exists...
#   Granting permissions...
#   Database initialization complete!
#   Processing /docker-entrypoint-initdb.d/00-init.sql...
#   Initialization scripts completed!

# 4. Start the rest of the services
docker compose -p talentfit_dev -f compose.dev.yaml up -d --build --wait

# 5. Run Prisma migrations
docker compose -p talentfit_dev -f compose.dev.yaml exec backend \
  npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma

# 6. Verify tables were created
docker compose -p talentfit_dev -f compose.dev.yaml exec db \
  psql -U transcendence_api -d transcendence -c '\dt'
# You should see: users, sessions, talent_profiles, company_profiles,
# organizations, organization_members, files, labs, lab_versions,
# workspace_templates, workspaces, opportunities, _prisma_migrations
```

---

## 9. Routine Restarts

On subsequent starts (database volume already exists):

```bash
# Start everything — init scripts re-run automatically (idempotent)
docker compose -p talentfit_dev -f compose.dev.yaml up -d --wait

# If there are new migrations (after a git pull), apply them:
docker compose -p talentfit_dev -f compose.dev.yaml exec backend \
  npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma
```

> [!NOTE]
> The Postgres init scripts (Phase 1) run on **every** container start thanks to the custom entrypoint. This is safe because they are idempotent. Prisma migrations (Phase 2) also skip already-applied migrations, so running `migrate deploy` multiple times is safe.

---

## 10. Resetting the Database

To completely wipe and start fresh:

```bash
# Stop everything and delete the database volume
docker compose -p talentfit_dev -f compose.dev.yaml down -v

# Start fresh
docker compose -p talentfit_dev -f compose.dev.yaml up -d --build --wait

# Re-run migrations
docker compose -p talentfit_dev -f compose.dev.yaml exec backend \
  npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma
```

> [!CAUTION]
> `down -v` deletes **all data** in the database volume. Only use this in development or when you intentionally need a clean slate.

---

## 11. Troubleshooting

### Init script errors

**Symptom:** `db` container exits or logs show errors during init.

```bash
# Check init script output
docker compose -p talentfit_dev -f compose.dev.yaml logs db
```

**Common causes:**
- Missing `apps/backend/.env` variables → logs show `ERROR: APP_DB_USER is required`
- Incorrect `POSTGRES_PASSWORD` → Postgres refuses connections during init

### Migration errors

**Symptom:** `prisma migrate deploy` fails.

```bash
# Check what migrations are pending
docker compose -p talentfit_dev -f compose.dev.yaml exec backend \
  npx prisma migrate status --schema=apps/backend/prisma/schema.prisma
```

**Common causes:**
- Database not ready yet → wait for healthcheck to pass
- `DATABASE_URL` wrong → check that `APP_DB_USER`, `APP_DB_PASSWORD`, `POSTGRES_DB` in `apps/backend/.env` match what the init scripts created
- Migration conflict → consult the backend/DB team

### Cannot connect to database

```bash
# Verify the app role can connect
docker compose -p talentfit_dev -f compose.dev.yaml exec db \
  psql -U transcendence_api -d transcendence -c 'SELECT current_user, current_database();'

# If that fails, check with the admin user
docker compose -p talentfit_dev -f compose.dev.yaml exec db \
  psql -U postgres -d transcendence -c "SELECT rolname, rolcanlogin FROM pg_roles WHERE rolname = 'transcendence_api';"
```

### Port already in use

If port 5432 is taken by a local Postgres installation, change **only** the host
side port in the root `.env` (e.g. `POSTGRES_HOST_PORT=5433`) and restart the stack.
`POSTGRES_PORT` must stay `5432` because that is the port the postgres image
listens on inside the container; changing it breaks the backend's internal
connections and the healthcheck.

```bash
# Root .env
POSTGRES_PORT=5432        # container / Docker-network port, keep as is
POSTGRES_HOST_PORT=5433   # host port, free on your machine

make dev-down && make dev-up
```

Alternatively, stop the local Postgres (`sudo systemctl stop postgresql`) and
leave `POSTGRES_HOST_PORT=5432`.

---

## 12. File Reference

| File | Owner | Purpose | Runs when |
|------|-------|---------|-----------|
| [`infrastructure/postgres/entrypoint.sh`](../../infrastructure/postgres/entrypoint.sh) | Infra | Starts Postgres, waits for ready, executes init scripts | Every `db` container start |
| [`infrastructure/postgres/init/00-init.sh`](../../infrastructure/postgres/init/00-init.sh) | DB/Security | Creates `APP_DB_USER` role with least-privilege grants | Every `db` container start (idempotent) |
| [`infrastructure/postgres/init/00-init.sql`](../../infrastructure/postgres/init/00-init.sql) | DB/Security | Installs `pgcrypto` extension, hardens schema permissions | Every `db` container start (idempotent) |
| [`apps/backend/prisma/schema.prisma`](../../apps/backend/prisma/schema.prisma) | DB/Backend | Source of truth for all application tables | Used by `prisma migrate` commands |
| [`apps/backend/prisma/migrations/`](../../apps/backend/prisma/migrations/) | DB/Backend | Versioned SQL migration files | Applied by `prisma migrate deploy` |
| [`.env.example`](../../.env.example) | Shared | Template for Compose-wide settings | Reference only |
| [`apps/backend/.env.example`](../../apps/backend/.env.example) | Backend | Template for database and backend settings | Reference only |
| [`compose.dev.yaml`](../../compose.dev.yaml) | Infra | Development Docker Compose — wires volumes and env vars | `docker compose up` |
| [`compose.prod.yaml`](../../compose.prod.yaml) | Infra | Production Docker Compose | `docker compose up` |

---

## Quick Reference Card

```bash
# ─── DEVELOPMENT ───────────────────────────────────────────────
# First time
cp .env.example .env                          # Configure shared Compose settings
cp apps/backend/.env.example apps/backend/.env # Configure database credentials
docker compose -p talentfit_dev -f compose.dev.yaml up -d --build --wait
docker compose -p talentfit_dev -f compose.dev.yaml exec backend \
  npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma

# After git pull (new migrations)
docker compose -p talentfit_dev -f compose.dev.yaml exec backend \
  npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma

# Check db logs
docker compose -p talentfit_dev -f compose.dev.yaml logs db

# Reset database
docker compose -p talentfit_dev -f compose.dev.yaml down -v
docker compose -p talentfit_dev -f compose.dev.yaml up -d --build --wait
docker compose -p talentfit_dev -f compose.dev.yaml exec backend \
  npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma

# ─── PRODUCTION ────────────────────────────────────────────────
docker compose -f compose.yaml up -d --build --wait
docker compose -f compose.yaml exec backend \
  npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma
```

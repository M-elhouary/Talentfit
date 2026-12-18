-- 00-init.sql — Extensions and schema hardening
-- Owner: Database / ORM / Security
-- Runs AFTER 00-init.sh (see ../entrypoint.sh). Idempotent: safe on every
-- container start. No user creation here (that is 00-init.sh's job) so the
-- two files never duplicate responsibilities.

-- Core extensions used by Prisma UUID defaults and token storage logic.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Provision pgvector as the database admin; the Prisma app role is not a
-- superuser and cannot create this extension during migrations.
CREATE EXTENSION IF NOT EXISTS vector;

-- Remove overly broad PUBLIC access on the public schema (Postgres <14 allowed
-- anyone to create objects here). Prisma tables are created as APP_DB_USER,
-- so PUBLIC create is not needed.
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

-- Prisma (running as the app role) needs usage on the schema to resolve
-- tables. Grant is numeric-safe here: 00-init.sh already set the role up.
-- We deliberately do NOT grant ALL on the schema itself (see 00-init.sh
-- for the minimal USAGE, CREATE pair).

-- Keep the migrations table reachable even if it already exists from a
-- previous run where it was created by the admin.
DO $$
BEGIN
    IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
        -- No-op here: ownership/default privileges are handled by 00-init.sh.
        -- This block exists so a second run never errors on a missing table.
        NULL;
    END IF;
END
$$;

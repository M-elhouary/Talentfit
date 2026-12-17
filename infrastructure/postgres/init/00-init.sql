-- 00-init.sql — Extensions and schema hardening
-- Owner: Database / ORM / Security
-- Runs on FIRST initialization only, via the official entrypoint (it sorts
-- after 00-init.sh). Later starts skip /docker-entrypoint-initdb.d entirely;
-- ../update-app-role.sh handles password/grant updates there. No user
-- creation here (that is 00-init.sh's job) so the files never overlap.

-- Core extensions used by Prisma UUID defaults and token storage logic.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- pgvector, used by the RAG migrations (rag_documents / rag_chunks).
-- Prisma migrations run as the non-superuser application role, which cannot
-- run CREATE EXTENSION, so the superuser must install it up front. Later
-- migrations' `CREATE EXTENSION IF NOT EXISTS vector` then resolves to a
-- harmless notice for the app role.
CREATE EXTENSION IF NOT EXISTS vector;

-- Remove overly broad PUBLIC access on the public schema (Postgres <14 allowed
-- anyone to create objects here). Prisma tables are created as APP_DB_USER,
-- so PUBLIC create is not needed.
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

-- Prisma (running as the app role) needs usage on the schema to resolve
-- tables. Grant is numeric-safe here: 00-init.sh already set the role up.
-- We deliberately do NOT grant ALL on the schema itself (see 00-init.sh
-- for the minimal USAGE, CREATE pair).

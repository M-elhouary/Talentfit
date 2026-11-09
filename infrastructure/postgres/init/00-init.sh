#!/bin/sh
# 00-init.sh — Database user and role setup
# Owner: Database / ORM / Security (NOT infra)
# Infra owns entrypoint.sh + compose volumes; this file owns WHAT roles are created
# and WHAT permissions they have.
#
# Runs every container start (see ../entrypoint.sh), so it must be idempotent.
set -e

# ── Required env (fail fast instead of creating a user with empty password) ──
if [ -z "${APP_DB_USER:-}" ]; then echo "ERROR: APP_DB_USER is required" >&2; exit 1; fi
if [ -z "${APP_DB_PASSWORD:-}" ]; then echo "ERROR: APP_DB_PASSWORD is required" >&2; exit 1; fi
if [ -z "${POSTGRES_DB:-}" ]; then echo "ERROR: POSTGRES_DB is required" >&2; exit 1; fi
if [ -z "${POSTGRES_USER:-}" ]; then echo "ERROR: POSTGRES_USER is required" >&2; exit 1; fi

echo "Creating database role ${APP_DB_USER} if not exists..."

# Create-or-update the app role. We use psql variables :'var' so the password is
# passed as one safely-quoted literal via format(%L), never shell-interpolated
# into SQL (an injection risk if a password contains ' or ;).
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

echo "Granting permissions..."

# Least-privilege database grants: the app user can connect, create temp objects,
# and create objects in the database, but cannot create databases or roles.
# All identifiers are quoted with %I so env values are never injected raw.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v app_user="$APP_DB_USER" \
  -v app_db="$POSTGRES_DB" \
  -v admin_user="$POSTGRES_USER" <<'SQL'
EXECUTE format('GRANT CONNECT, CREATE, TEMPORARY ON DATABASE %I TO %I', :'app_db', :'app_user');

-- Schema access: Prisma needs USAGE + CREATE on public to run migrations
-- and to create/read/write tables at runtime.
EXECUTE format('GRANT USAGE, CREATE ON SCHEMA public TO %I', :'app_user');

-- Future objects created by the admin (POSTGRES_USER) are automatically
-- accessible to the app role (covers _prisma_migrations if migrations
-- ever run as admin).
EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON TABLES TO %I', :'admin_user', :'app_user');
EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON SEQUENCES TO %I', :'admin_user', :'app_user');
EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON FUNCTIONS TO %I', :'admin_user', :'app_user');

-- Future objects created by the app role itself (Prisma runs as APP_DB_USER)
-- stay accessible to the same role.
EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON TABLES TO %I', :'app_user', :'app_user');
EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON SEQUENCES TO %I', :'app_user', :'app_user');
EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON FUNCTIONS TO %I', :'app_user', :'app_user');
SQL

echo "Database initialization complete!"

#!/bin/sh
# update-app-role.sh — password/permission updates on SUBSEQUENT starts only.
# Owner: Database / Security
#
# Mounted at /update-app-role.sh (outside /docker-entrypoint-initdb.d, so the
# official entrypoint never runs it). ../entrypoint.sh runs this only when
# PGDATA already contains a cluster, where the official entrypoint skips
# initialization — this is what propagates a rotated APP_DB_PASSWORD and
# re-applies grants without re-running the first-init scripts in ./init/.
#
# The statements mirror ./init/00-init.sh (keep them in sync); the CREATE
# branch is a fallback for volumes that predate the application role.

set -e

# Required environment validation
if [ -z "${APP_DB_USER:-}" ]; then
    echo "ERROR: APP_DB_USER is required" >&2
    exit 1
fi

if [ -z "${APP_DB_PASSWORD:-}" ]; then
    echo "ERROR: APP_DB_PASSWORD is required" >&2
    exit 1
fi

if [ -z "${POSTGRES_DB:-}" ]; then
    echo "ERROR: POSTGRES_DB is required" >&2
    exit 1
fi

if [ -z "${POSTGRES_USER:-}" ]; then
    echo "ERROR: POSTGRES_USER is required" >&2
    exit 1
fi

echo "Updating database role ${APP_DB_USER} password and permissions..."

psql -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" \
    --dbname "$POSTGRES_DB" <<EOF
DO \$\$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${APP_DB_USER}') THEN
        ALTER USER "${APP_DB_USER}" WITH PASSWORD '${APP_DB_PASSWORD}' LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
    ELSE
        CREATE USER "${APP_DB_USER}" WITH PASSWORD '${APP_DB_PASSWORD}' LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
    END IF;
END
\$\$;
EOF

echo "Granting permissions..."

psql -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" \
    --dbname "$POSTGRES_DB" <<EOF
-- pgvector for the RAG tables. Prisma migrations run as the non-superuser
-- application role, which cannot create extensions, so the superuser
-- installs it up front (no-op when already present).
CREATE EXTENSION IF NOT EXISTS vector;

GRANT CONNECT, CREATE, TEMPORARY ON DATABASE "${POSTGRES_DB}" TO "${APP_DB_USER}";
GRANT USAGE, CREATE ON SCHEMA public TO "${APP_DB_USER}";

-- Default privileges for admin-created objects
ALTER DEFAULT PRIVILEGES FOR ROLE "${POSTGRES_USER}" IN SCHEMA public GRANT ALL ON TABLES TO "${APP_DB_USER}";
ALTER DEFAULT PRIVILEGES FOR ROLE "${POSTGRES_USER}" IN SCHEMA public GRANT ALL ON SEQUENCES TO "${APP_DB_USER}";
ALTER DEFAULT PRIVILEGES FOR ROLE "${POSTGRES_USER}" IN SCHEMA public GRANT ALL ON FUNCTIONS TO "${APP_DB_USER}";

-- Default privileges for app-created objects
ALTER DEFAULT PRIVILEGES FOR ROLE "${APP_DB_USER}" IN SCHEMA public GRANT ALL ON TABLES TO "${APP_DB_USER}";
ALTER DEFAULT PRIVILEGES FOR ROLE "${APP_DB_USER}" IN SCHEMA public GRANT ALL ON SEQUENCES TO "${APP_DB_USER}";
ALTER DEFAULT PRIVILEGES FOR ROLE "${APP_DB_USER}" IN SCHEMA public GRANT ALL ON FUNCTIONS TO "${APP_DB_USER}";
EOF

echo "Database role update complete!"

#!/bin/sh
# 00-init.sh — application role creation on FIRST initialization only.
# Owner: Database / Security
#
# Executed directly by the official entrypoint against its temporary server
# when PGDATA is empty (this file must start with the shebang and stay
# executable for that). On subsequent starts the official entrypoint skips
# /docker-entrypoint-initdb.d and ../update-app-role.sh applies the same
# password/grant updates instead — keep the statements in sync.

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

echo "Creating database role ${APP_DB_USER} if not exists..."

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

echo "Database initialization complete!"


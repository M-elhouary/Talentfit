#!/bin/sh
# Initialize database user and permissions
# This script runs every time the container starts

echo "Creating database user if not exists..."

# Create or update the application user with the correct password
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -c "
DO \$\$
BEGIN
    -- Create or update the application user
    IF EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'transcendence_api') THEN
        ALTER USER transcendence_api WITH PASSWORD '${APP_DB_PASSWORD}';
    ELSE
        CREATE USER transcendence_api WITH PASSWORD '${APP_DB_PASSWORD}';
    END IF;
END
\$\$;
"

echo "Granting permissions..."

# Grant database-level permissions
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -c "GRANT ALL PRIVILEGES ON DATABASE transcendence TO transcendence_api;"

# Grant schema-level permissions
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -c "GRANT ALL ON SCHEMA public TO transcendence_api;"

# Grant default privileges for future tables
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO transcendence_api;"
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO transcendence_api;"
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO transcendence_api;"

echo "Database initialization complete!"

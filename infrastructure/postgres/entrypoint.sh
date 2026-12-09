#!/bin/sh
# entrypoint.sh — Container bootstrap
# Owner: Infra (DevOps). This file is responsible ONLY for starting Postgres
# and running the init files in order. Role / permission *definitions* live
# in ./init/ (Database + Security owner), not here.
set -e

echo "Starting PostgreSQL..."

mkdir -p /var/log/postgresql
chown postgres:postgres /var/log/postgresql

# Start PostgreSQL using the original entrypoint in background, so init
# scripts run against a live server on *every* start. Official
# /docker-entrypoint-initdb.d only runs on first init (empty data dir),
# which would leave rotated APP_DB_PASSWORD values stale.
# That is why we re-run init scripts here, idempotently.
if [ -x "/usr/local/bin/docker-entrypoint.sh" ]; then
  /usr/local/bin/docker-entrypoint.sh "$@" &
else
  postgres "$@" &
fi
PG_PID=$!

echo "Waiting for PostgreSQL to accept connections..."
until pg_isready -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" > /dev/null 2>&1; do
  sleep 1
done

echo "PostgreSQL is ready!"

# Run initialization scripts from /docker-entrypoint-initdb.d
if [ -d "/docker-entrypoint-initdb.d" ]; then
  echo "Running initialization scripts..."

  # .sh scripts first: they create roles (password needs env expansion).
  for f in /docker-entrypoint-initdb.d/*.sh; do
    [ -e "$f" ] || continue
    echo "Processing $f..."
    sh "$f"
  done

  # Then .sql scripts. Pass role/db names as psql variables so SQL files
  # can reference them safely (:'var') instead of hardcoding names.
  for f in /docker-entrypoint-initdb.d/*.sql; do
    [ -e "$f" ] || continue
    echo "Processing $f..."
    psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
      -v app_user="$APP_DB_USER" \
      -v app_db="$POSTGRES_DB" \
      -v admin_user="$POSTGRES_USER" \
      -f "$f"
  done

  echo "Initialization scripts completed!"
fi

# Keep the container alive while Postgres runs. Fail if Postgres exits.
wait $PG_PID

#!/bin/sh
# entrypoint.sh — Container bootstrap
# Owner: Infra (DevOps). This file is responsible ONLY for starting Postgres
# and handing off to the right initialization phase:
#   * First init (empty PGDATA): the official entrypoint runs
#     /docker-entrypoint-initdb.d/* itself; this wrapper runs nothing extra.
#   * Subsequent starts: the official entrypoint skips initdb.d, so this
#     wrapper runs only /update-app-role.sh (password rotation + grants).
# Role / permission *definitions* live in ./init/ and update-app-role.sh
# (Database + Security owner), not here. No script is run by both.
set -e

echo "Starting PostgreSQL..."

# Mirror the official entrypoint's existing-cluster check before it can
# initdb, so we know which phase this start is. PGDATA comes from the
# pgvector:pg18 image (/var/lib/postgresql/18/docker).
pgdata="${PGDATA:-/var/lib/postgresql/18/docker}"
first_init=1
if [ -s "$pgdata/PG_VERSION" ]; then
  first_init=0
fi

mkdir -p /var/log/postgresql
chown postgres:postgres /var/log/postgresql

# Start PostgreSQL using the original entrypoint in background. On first
# init it initializes PGDATA and processes /docker-entrypoint-initdb.d/*
# against a temporary server, then execs postgres; on later starts it
# skips initialization and execs postgres directly.
if [ -x "/usr/local/bin/docker-entrypoint.sh" ]; then
  /usr/local/bin/docker-entrypoint.sh "$@" &
else
  postgres "$@" &
fi
PG_PID=$!

# Liveness of the background entrypoint, including the zombie state it
# sits in between exiting and being waited for.
entrypoint_running() {
  kill -0 "$PG_PID" 2>/dev/null || return 1
  if [ -r "/proc/$PG_PID/stat" ]; then
    [ "$(cut -d' ' -f3 "/proc/$PG_PID/stat")" != "Z" ]
  fi
}

echo "Waiting for PostgreSQL to accept connections..."
until pg_isready -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" > /dev/null 2>&1; do
  if ! entrypoint_running; then
    echo "ERROR: PostgreSQL entrypoint exited before accepting connections (see logs above)." >&2
    wait "$PG_PID" || true
    exit 1
  fi
  sleep 1
done

echo "PostgreSQL is ready!"

if [ "$first_init" -eq 1 ]; then
  # The official entrypoint already ran /docker-entrypoint-initdb.d/*
  # during initialization; running them again here was the duplication.
  echo "First initialization handled by the official entrypoint; skipping update script."
else
  # Existing cluster: official entrypoint skipped initdb.d, so apply only
  # the updates it cannot (rotated APP_DB_PASSWORD and grants).
  echo "Existing database: applying password/permission updates..."
  sh /update-app-role.sh
  echo "Password/permission updates completed."
fi

# Keep the container alive while Postgres runs. Fail if Postgres exits.
wait $PG_PID

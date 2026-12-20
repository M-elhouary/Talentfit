#!/bin/sh
set -e

echo "Starting PostgreSQL..."

pgdata="${PGDATA:-/var/lib/postgresql/18/docker}"
first_init=1
if [ -s "$pgdata/PG_VERSION" ]; then
  first_init=0
fi

mkdir -p /var/log/postgresql
chown postgres:postgres /var/log/postgresql

if [ -x "/usr/local/bin/docker-entrypoint.sh" ]; then
  /usr/local/bin/docker-entrypoint.sh "$@" &
else
  postgres "$@" &
fi
PG_PID=$!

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
  echo "First initialization handled by the official entrypoint; skipping update script."
else
  echo "Existing database: applying password/permission updates..."
  sh /update-app-role.sh
  echo "Password/permission updates completed."
fi

wait $PG_PID

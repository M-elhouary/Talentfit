#!/bin/sh
set -e

echo "Starting PostgreSQL..."

# Start PostgreSQL using the original entrypoint in the background
/usr/local/bin/docker-entrypoint.sh postgres &
PG_PID=$!

# Wait for PostgreSQL to be ready
echo "Waiting for PostgreSQL to accept connections..."
until pg_isready -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" > /dev/null 2>&1; do
  sleep 1
done

echo "PostgreSQL is ready!"

# Run initialization shell scripts (they handle environment variable expansion)
if [ -d "/docker-entrypoint-initdb.d" ]; then
  echo "Running initialization scripts..."
  
  # Run .sh scripts first (for env var expansion)
  for f in /docker-entrypoint-initdb.d/*.sh; do
    if [ -f "$f" ]; then
      echo "Processing $f..."
      sh "$f"
    fi
  done
  
  # Then run .sql scripts (for any additional SQL)
  for f in /docker-entrypoint-initdb.d/*.sql; do
    if [ -f "$f" ]; then
      echo "Processing $f..."
      psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f "$f"
    fi
  done
  
  echo "Initialization scripts completed!"
fi

# Keep the script alive while PostgreSQL runs
wait $PG_PID

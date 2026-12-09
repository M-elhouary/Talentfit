#!/bin/sh
set -eu

mkdir -p /var/log/postgresql
chown postgres:postgres /var/log/postgresql

exec /usr/local/bin/docker-entrypoint.sh "$@"

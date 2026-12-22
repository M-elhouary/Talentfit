#!/usr/bin/env bash
set -eu

url=http://kibana:5601/api/saved_objects
dashboard=talentfit-log-overview
auth="elastic:${ELASTIC_PASSWORD:?ELASTIC_PASSWORD required}"

status=$(curl -sS --max-time 10 -u "$auth" -o /dev/null -w '%{http_code}' \
  "$url/dashboard/$dashboard")

if [ "$status" = 200 ]; then
  echo "Dashboard $dashboard already installed."
  exit 0
fi

if [ "$status" != 404 ]; then
  echo "Dashboard lookup failed (HTTP $status)" >&2
  exit 1
fi

curl -sS --fail-with-body --max-time 60 -u "$auth" \
  -H 'kbn-xsrf: true' -F "file=@/exports/$dashboard.ndjson" \
  "$url/_import?overwrite=true"

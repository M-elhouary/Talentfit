#!/usr/bin/env bash
set -euo pipefail

# This script waits for Kibana to be ready and then imports dashboards from the /exports directory.
kibana_url=http://kibana:5601

echo 'Waiting for Kibana...'


for i in $(seq 1 40); do
  if curl -fsS --max-time 10 \
    --user "elastic:${ELASTIC_PASSWORD:?ELASTIC_PASSWORD required}" \
    "$kibana_url/api/status" >/dev/null 2>&1; then
    echo "Kibana is ready."
    break
  fi
  if [ "$i" -eq 40 ]; then
    echo "Kibana not ready after 40 attempts." >&2
    exit 1
  fi
  sleep 3
done



for dashboard in talentfit-log-overview; do
  export_file=/exports/$dashboard.ndjson

  # Skip if dashboard already exists (preserves manual edits)
  status=$(curl -sS --max-time 10 -o /dev/null -w '%{http_code}' \
    --user "elastic:$ELASTIC_PASSWORD" \
    "$kibana_url/api/saved_objects/dashboard/$dashboard")

  if [ "$status" = "200" ]; then
    echo "Dashboard $dashboard already installed."
    continue
  elif [ "$status" != "404" ]; then
    echo "Dashboard lookup failed (HTTP $status)" >&2
    exit 1
  fi

  echo "Importing $dashboard..."
  
  curl --fail-with-body --silent --show-error --max-time 60 \
    --user "elastic:$ELASTIC_PASSWORD" \
    --header 'kbn-xsrf: true' \
    --form "file=@$export_file" \
    "$kibana_url/api/saved_objects/_import?overwrite=true" > /dev/null

  echo "Imported $dashboard."
done

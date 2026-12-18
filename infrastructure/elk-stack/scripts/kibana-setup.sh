#!/usr/bin/env bash
set -euo pipefail

kibana_url=http://kibana:5601
node=$(find /usr/share/kibana/node -name node -type f -executable -print -quit)
test -n "$node"

echo 'Waiting for Kibana...'
if ! error=$(curl --fail --silent --max-time 10 \
  --retry 40 --retry-delay 3 --retry-max-time 120 --retry-all-errors \
  --user "elastic:${ELASTIC_PASSWORD:?ELASTIC_PASSWORD is required}" \
  --output /dev/null --write-out '%{errormsg}' "$kibana_url/api/status"); then
  echo "Kibana readiness check failed after retries: $error" >&2
  exit 1
fi

for dashboard in talentfit-log-overview talentfit-debug; do
  dashboard_export=/exports/$dashboard.ndjson
  # Preserve dashboard edits on subsequent starts.
  status=$(curl -sS --max-time 10 --user "elastic:$ELASTIC_PASSWORD" \
    -o /dev/null -w '%{http_code}' \
    "$kibana_url/api/saved_objects/dashboard/$dashboard")
  case "$status" in
    200) echo "Dashboard $dashboard already installed."; continue ;;
    404) ;;
    *) echo "Dashboard lookup failed (HTTP $status)" >&2; exit 1 ;;
  esac

  curl --fail-with-body --silent --show-error --max-time 60 \
    --user "elastic:$ELASTIC_PASSWORD" \
    --header 'kbn-xsrf: true' \
    --form "file=@$dashboard_export" \
    "$kibana_url/api/saved_objects/_import?overwrite=true" |
    "$node" -e '
      const result = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
      if (result.success !== true) {
        console.error("Kibana import failed", result.errors ?? result.message);
        process.exit(1);
      }
      console.log(`Imported ${result.successCount} TalentFit saved objects.`);
    '
done

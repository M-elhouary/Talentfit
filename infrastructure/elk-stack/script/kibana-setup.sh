#!/usr/bin/env bash
set -euo pipefail

kibana_url=http://kibana:5601
dashboard_export=/usr/share/kibana/talentfit-log-overview.ndjson

echo 'Waiting for Kibana...'
curl --fail --silent --show-error --max-time 10 \
  --retry 40 --retry-delay 3 --retry-max-time 120 --retry-all-errors \
  --user "elastic:${ELASTIC_PASSWORD:?ELASTIC_PASSWORD is required}" \
  "$kibana_url/api/status" >/dev/null

curl --fail-with-body --silent --show-error --max-time 60 \
  --user "elastic:$ELASTIC_PASSWORD" \
  --header 'kbn-xsrf: true' \
  --form "file=@$dashboard_export" \
  "$kibana_url/api/saved_objects/_import?overwrite=true" |
  /usr/share/kibana/node/glibc-217/bin/node -e '
    const result = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
    if (result.success !== true) {
      console.error("Kibana import failed", result.errors ?? result.message);
      process.exit(1);
    }
    console.log(`Imported ${result.successCount} TalentFit saved objects.`);
  '

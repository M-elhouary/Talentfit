#!/usr/bin/env bash
set -euo pipefail

url=http://elasticsearch:9200
config=/etc/elk-setup
auth="elastic:$ELASTIC_PASSWORD"

echo 'Waiting for Elasticsearch...'
curl -fsS --max-time 10 --retry 40 --retry-delay 3 --retry-max-time 120 \
  --retry-all-errors -u "$auth" "$url" >/dev/null

request() {
  curl -fsS --max-time 60 -u "$auth" -H 'Content-Type: application/json' \
    -X "$1" "$url/$2" "${@:3}"
}

request PUT _snapshot/talentfit --data-binary "@$config/snapshot-repository.json"
request PUT _slm/policy/talentfit-daily --data-binary "@$config/slm-policy.json"
request PUT _ilm/policy/talentfit-logs --data-binary "@$config/ilm-policy.json"

# Retire the old template before installing the shared mappings.
if request HEAD _index_template/nginx-template -I >/dev/null 2>&1; then
  request DELETE _index_template/nginx-template
fi
request PUT _index_template/service-logs-template --data-binary "@$config/service-logs-template.json"
request PUT _security/role/logstash_writer --data-binary "@$config/logstash-writer-role.json"

# Read secrets from the environment and send JSON directly to curl.
jq -n '{password: env.KIBANA_PASSWORD}' |
  request POST _security/user/kibana_system/_password --data-binary @-
jq -n '{password: env.LOGSTASH_PASSWORD, roles: ["logstash_writer"]}' |
  request PUT _security/user/logstash_writer --data-binary @-

echo 'ELK setup complete'

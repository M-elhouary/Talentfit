#!/usr/bin/env bash
set -e

if [ -z "$ELASTIC_PASSWORD" ] || [ -z "$KIBANA_PASSWORD" ]; then
  echo "ELASTIC_PASSWORD and KIBANA_PASSWORD are required."
  exit 1
fi

until curl -sf -u "elastic:${ELASTIC_PASSWORD}" http://elasticsearch:9200 >/dev/null; do
  sleep 2
done

if curl -sf -u "elastic:${ELASTIC_PASSWORD}" http://elasticsearch:9200/_index_template/nginx-template >/dev/null; then
  curl -sf -X DELETE -u "elastic:${ELASTIC_PASSWORD}" http://elasticsearch:9200/_index_template/nginx-template >/dev/null
fi

curl -sf -X PUT -u "elastic:${ELASTIC_PASSWORD}" \
  -H "Content-Type: application/json" \
  http://elasticsearch:9200/_index_template/service-logs-template \
  --data-binary @/usr/share/elasticsearch/config/service-logs-template.json

curl -sf -X POST -u "elastic:${ELASTIC_PASSWORD}" \
  -H "Content-Type: application/json" \
  http://elasticsearch:9200/_security/user/kibana_system/_password \
  -d "{\"password\":\"${KIBANA_PASSWORD}\"}"

curl -sf -X POST -u "elastic:${ELASTIC_PASSWORD}" \
  -H "Content-Type: application/json" \
  http://elasticsearch:9200/_security/user/logstash_system/_password \
  -d "{\"password\":\"${ELASTIC_PASSWORD}\"}"
  
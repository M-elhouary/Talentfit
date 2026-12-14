> Historical configuration. See [current ELK operations](elk-status.md) for deployment and verification.

# Talentfit — ELK Stack & Logging Context Report

*Inspected: `infrastructure/elk-stack/`, root `.env` (secrets redacted), `compose.dev.yaml` / `compose.prod.yaml`, `infrastructure/monitoring/`, docs. All passwords/tokens redacted.*
*Purpose: full context for building Kibana Data Views and Dashboards. No files were modified during inspection.*

---

## 1. Container & Service Setup

**File:** `infrastructure/elk-stack/compose.elk.yml` — merged with `compose.dev.yaml` or `compose.prod.yaml` (plus monitoring) via Makefile into single compose projects `talentfit_dev` / `talentfit_prod`. Versions come from root `.env`: `STACK_VERSION=9.0.0`. All host ports are loopback-only.

```yaml
# infrastructure/elk-stack/compose.elk.yml (secrets redacted)
services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:${STACK_VERSION}   # 9.0.0
    container_name: elasticsearch
    environment:
      - discovery.type=single-node
      - xpack.security.enabled=true
      - xpack.security.http.ssl.enabled=false
      - ELASTIC_PASSWORD=${ELASTIC_PASSWORD}          # redacted (root .env)
      - ES_JAVA_OPTS=-Xms1g -Xmx1g
    ports:
      - "127.0.0.1:9200:9200"
    volumes:
      - es_data:/usr/share/elasticsearch/data
    networks: [elk]
    restart: unless-stopped

  logstash:
    image: docker.elastic.co/logstash/logstash:${STACK_VERSION}
    container_name: logstash
    group_add: ["0"]                                  # lets logstash user read root-owned files
    environment:
      - LS_JAVA_OPTS=-Xms512m -Xmx512m
      - ELASTICSEARCH_USERNAME=elastic
      - ELASTICSEARCH_PASSWORD=${ELASTIC_PASSWORD}    # redacted
    ports:
      - "127.0.0.1:5044:5044"                          # beats (currently unused by pipelines)
      - "127.0.0.1:5000:5000/tcp"
      - "127.0.0.1:5000:5000/udp"
    volumes:
      - ./infrastructure/elk-stack/logstash/pipeline:/usr/share/logstash/pipeline:ro
      - ./infrastructure/elk-stack/logstash/config/logstash.yml:/usr/share/logstash/config/logstash.yml:ro
      - ./infrastructure/elk-stack/logstash/config/pipelines.yml:/usr/share/logstash/config/pipelines.yml:ro
      - logstash_data:/usr/share/logstash/data
      - /var/lib/docker/containers:/var/lib/docker/containers:ro   # docker JSON logs
      - logstash_nginx_logs:/var/log/nginx:ro                      # shared with nginx service
      - postgres_logs:/var/log/postgresql:ro                       # shared with db service
      - redis_logs:/var/log/redis:ro                               # shared with redis service
    networks: [elk]
    restart: unless-stopped

  setup:   # one-shot init, profile "init", image = elasticsearch 9.0.0
    container_name: elk-setup
    command: >
      bash -c '
        set -e;
        until curl -sf -u "elastic:${ELASTIC_PASSWORD}" http://elasticsearch:9200 >/dev/null; do sleep 2; done;
        # delete legacy nginx-template if present, then install:
        curl -sf -X PUT ... http://elasticsearch:9200/_index_template/service-logs-template \
          --data-binary @/usr/share/elasticsearch/config/service-logs-template.json;
        # reset kibana_system and logstash_system passwords
        curl -sf -X POST ... _security/user/kibana_system/_password -d {"password":"${KIBANA_PASSWORD}"};
        curl -sf -X POST ... _security/user/logstash_system/_password -d {"password":"${ELASTIC_PASSWORD}"}
      '
    volumes:
      - ./infrastructure/elk-stack/elasticsearch/config/service-logs-template.json:/usr/share/elasticsearch/config/service-logs-template.json:ro
    depends_on: [elasticsearch]
    profiles: [init]
    restart: "no"

  kibana:
    image: docker.elastic.co/kibana/kibana:${STACK_VERSION}
    container_name: kibana
    environment:
      - ELASTICSEARCH_USERNAME=kibana_system
      - ELASTICSEARCH_PASSWORD=${KIBANA_PASSWORD}      # redacted
    ports:
      - "127.0.0.1:5601:5601"
    volumes:
      - kibana_data:/usr/share/kibana/data
      - ./infrastructure/elk-stack/kibana/config/kibana.yml:/usr/share/kibana/config/kibana.yml:ro
    networks: [elk]
    restart: unless-stopped

networks:
  elk: {driver: bridge}

volumes:
  es_data:
  logstash_data:
  kibana_data:
  logstash_nginx_logs:
  postgres_logs:
  redis_logs:
```

**Key architectural note:** the ELK services live only on the private `elk` network — log collection happens **out-of-band** via (a) shared named volumes for nginx/postgres/redis log files and (b) a read-only bind mount of the host's Docker JSON log directory. No Beats, no network shipping to Logstash (ports 5044/5000 are published but no pipeline currently has those inputs).

**Makefile entry points:** `make dev-up` / `make prod-up` run `elasticsearch` first, then `--profile init up --force-recreate --no-deps setup`, then the full `up --build -d --wait`. Per-layer: `make dev-elk-up|down|clean|logs|ps|net|v` and `prod-elk-*`.

> ⚠️ `container_name` is fixed for all ELK containers, so only **one** project's ELK (dev *or* prod) can actually run at a time; the currently running set belonged to `talentfit_prod` at inspection time.

---

## 2. Logstash Pipelines & Configs

### `logstash.yml` (full)

```yaml
node.name: logstash
path.data: /usr/share/logstash/data

pipeline.workers: 1

config.reload.automatic: true
config.reload.interval: 5s

log.level: info

xpack.monitoring.enabled: false
```

### `pipelines.yml` (full) — 7 independent pipelines, one per source

```yaml
- pipeline.id: nginx-logs
  path.config: "/usr/share/logstash/pipeline/nginx/*.conf"
- pipeline.id: postgres-logs
  path.config: "/usr/share/logstash/pipeline/postgres/*.conf"
- pipeline.id: redis-logs
  path.config: "/usr/share/logstash/pipeline/redis/*.conf"
- pipeline.id: ai-service-logs
  path.config: "/usr/share/logstash/pipeline/ai/*.conf"
- pipeline.id: ai-gateway-logs
  path.config: "/usr/share/logstash/pipeline/ai-gateway/*.conf"
- pipeline.id: backend-logs
  path.config: "/usr/share/logstash/pipeline/backend/*.conf"
- pipeline.id: frontend-logs
  path.config: "/usr/share/logstash/pipeline/frontend/*.conf"
```

### Exact index naming patterns (all outputs use `hosts => ["http://elasticsearch:9200"]`, `${ELASTICSEARCH_USERNAME}` / `${ELASTICSEARCH_PASSWORD}`)

| Pipeline | Index pattern |
|---|---|
| nginx | `logstash-nginx-%{+YYYY.MM.dd}` |
| postgres | `logstash-postgres-v3-%{+YYYY.MM.dd}` |
| redis | `logstash-redis-%{+YYYY.MM.dd}` |
| ai | `logstash-ai-service-%{+YYYY.MM.dd}` |
| ai-gateway | `logstash-ai-gateway-%{+YYYY.MM.dd}` |
| backend | `logstash-backend-%{+YYYY.MM.dd}` |
| frontend | `logstash-frontend-%{+YYYY.MM.dd}` |

### nginx pipeline

**`nginx/input.conf`**
```
input
{
    file
    {
        path => "/var/log/nginx/access_nginx.log"
        start_position => "beginning"
        mode => "tail"
        sincedb_path => "/usr/share/logstash/data/sincedb_access_nginx"
        tags => ["nginx-access"]
    }
    file
    {
        path => "/var/log/nginx/error_nginx.log"
        start_position => "beginning"
        mode => "tail"
        sincedb_path => "/usr/share/logstash/data/sincedb_error_nginx"
        tags => ["nginx-error"]
    }
}
```

**`nginx/filter_nginx.conf`**
```
filter {
  if "nginx-access" in [tags] {
    grok {
      match => {
        "message" => "%{IP:client_ip} - %{DATA:user} \[%{HTTPDATE:timestamp}\] \"%{WORD:method} %{DATA:path} HTTP/%{DATA:http_version}\" %{NOTSPACE:status} %{NOTSPACE:bytes} \"%{DATA:referrer}\" \"%{GREEDYDATA:user_agent}\""
      }
      tag_on_failure => ["nginx_access_grok_fail"]
    }
    date {
      match => ["timestamp", "dd/MMM/yyyy:HH:mm:ss Z"]
      target => "@timestamp"
      locale => "en"
    }
  }

  if "nginx-error" in [tags] {
    grok {
      match => {
        "message" => "%{DATA:log_date} %{DATA:log_time} \[%{WORD:log_level}\] \d+#\d+: %{GREEDYDATA:error_message}"
      }
      tag_on_failure => ["nginx_error_grok_fail"]
    }
    mutate {
      add_field => { "log_timestamp" => "%{log_date} %{log_time}" }
      remove_field => ["log_date", "log_time"]
    }
    date {
      match => ["log_timestamp", "yyyy/MM/dd HH:mm:ss"]
      target => "@timestamp"
      locale => "en"
    }
  }
}
```

**`nginx/output.conf`**
```
output {
  elasticsearch {
    hosts => ["http://elasticsearch:9200"]
    index => "logstash-nginx-%{+YYYY.MM.dd}"
    user => "${ELASTICSEARCH_USERNAME}"
    password => "${ELASTICSEARCH_PASSWORD}"
  }
}
```

### postgres pipeline

**`postgres/input.conf`**
```
input {
  file {
    path => "/var/log/postgresql/*.log"
    start_position => "beginning"
    mode => "tail"
    sincedb_path => "/usr/share/logstash/data/sincedb_postgres"
    tags => ["postgres"]
  }
}
```

**`postgres/filter.conf`**
```
filter {
  if "postgres" in [tags] {
    mutate {
      add_field => { "service" => "postgres" }
    }
    grok {
      match => {
        "message" => "^%{TIMESTAMP_ISO8601:postgres_timestamp} %{NOTSPACE:postgres_timezone} \[%{POSINT:postgres_process_id}\] (?:(?<postgres_context>.*?) )?%{WORD:postgres_level}: +%{GREEDYDATA:postgres_message}$"
      }
      tag_on_failure => ["postgres_grok_failure"]
    }
    date {
      match => [
        "postgres_timestamp",
        "yyyy-MM-dd HH:mm:ss.SSS",
        "yyyy-MM-dd HH:mm:ss.SSSSSS",
        "yyyy-MM-dd HH:mm:ss"
      ]
      target => "@timestamp"
      timezone => "UTC"
      tag_on_failure => ["postgres_date_failure"]
    }
  }
}
```

**`postgres/output.conf`**
```
output {
  if "postgres" in [tags] {
    elasticsearch {
      hosts => ["http://elasticsearch:9200"]
      index => "logstash-postgres-v3-%{+YYYY.MM.dd}"
      user => "${ELASTICSEARCH_USERNAME}"
      password => "${ELASTICSEARCH_PASSWORD}"
    }
  }
}
```

### redis pipeline

**`redis/input.conf`**
```
input {
  file {
    path => "/var/log/redis/*.log"
    start_position => "beginning"
    mode => "tail"
    sincedb_path => "/usr/share/logstash/data/sincedb_redis"
    tags => ["redis"]
  }
}
```

**`redis/filter.conf`**
```
filter {
  if "redis" in [tags] {
    mutate {
      add_field => { "service" => "redis" }
    }
    grok {
      match => {
        "message" => "^%{POSINT:redis_process_id}:%{WORD:redis_role} %{MONTHDAY:redis_monthday} %{MONTH:redis_month} %{YEAR:redis_year} %{TIME:redis_time} %{DATA:redis_level} %{GREEDYDATA:redis_message}$"
      }
      tag_on_failure => ["redis_grok_failure"]
    }
    if [redis_monthday] and [redis_month] and [redis_year] and [redis_time] {
      mutate {
        add_field => {
          "redis_timestamp" => "%{redis_monthday} %{redis_month} %{redis_year} %{redis_time}"
        }
      }
      date {
        match => ["redis_timestamp", "dd MMM yyyy HH:mm:ss.SSS", "dd MMM yyyy HH:mm:ss", "d MMM yyyy HH:mm:ss.SSS", "d MMM yyyy HH:mm:ss"]
        target => "@timestamp"
        tag_on_failure => ["redis_date_failure"]
      }
    }
  }
}
```

**`redis/output.conf`**
```
output {
  if "redis" in [tags] {
    elasticsearch {
      hosts => ["http://elasticsearch:9200"]
      index => "logstash-redis-%{+YYYY.MM.dd}"
      user => "${ELASTICSEARCH_USERNAME}"
      password => "${ELASTICSEARCH_PASSWORD}"
    }
  }
}
```

### App-service pipelines (ai, ai-gateway, backend, frontend) — identical shape, differ only in label, service name, sincedb and index

**input** (shown for `backend`; others: tag `ai-app`/`ai-gateway-app`/`frontend-app`, sincedb `sincedb_ai_service`/`sincedb_ai_gateway`/`sincedb_frontend`)
```
input {
  file {
    path => "/var/lib/docker/containers/*/*-json.log"
    codec => json
    start_position => "beginning"
    mode => "tail"
    sincedb_path => "/usr/share/logstash/data/sincedb_backend"
    tags => ["backend-app"]
  }
}
```

**filter** (shown for `backend`; others: `== "ai-service"` / `== "ai-gateway"` / `== "frontend"`, date-failure tag `<svc>_date_failure`)
```
filter {
  if [attrs][talentfit_service] == "backend" {
    mutate {
      add_field => { "service" => "backend" }
      replace => { "message" => "%{log}" }
      rename => { "stream" => "docker_stream" }
    }
    date {
      match => ["time", "ISO8601"]
      target => "@timestamp"
      tag_on_failure => ["backend_date_failure"]
    }
    json {
      source => "message"
      target => "app"
      skip_on_invalid_json => true
    }
    mutate {
      remove_field => ["attrs", "log", "time"]
    }
  } else {
    drop {}
  }
}
```

**output** (shown for `backend`; others: tag `ai-app` → `logstash-ai-service-*`, `ai-gateway-app` → `logstash-ai-gateway-*`, `frontend-app` → `logstash-frontend-*`)
```
output {
  if "backend-app" in [tags] {
    elasticsearch {
      hosts => ["http://elasticsearch:9200"]
      index => "logstash-backend-%{+YYYY.MM.dd}"
      user => "${ELASTICSEARCH_USERNAME}"
      password => "${ELASTICSEARCH_PASSWORD}"
    }
  }
}
```

---

## 3. Elasticsearch & Kibana Configs

### `elasticsearch/config/elasticsearch.yml`

```yaml
cluster.name: talentfit-elk-cluster
node.name: elasticsearch-node-1

network.host: 0.0.0.0
discovery.type: single-node

xpack.security.enabled: true
xpack.security.http.ssl.enabled: false
xpack.security.transport.ssl.enabled: false
xpack.security.transport.ssl.certificate: certs/elasticsearch.crt
xpack.security.transport.ssl.key: certs/elasticsearch.key


path.repo:
  - /mnt/snapshot
```
> ⚠️ This file is **not mounted** into the running container — the compose service instead passes equivalent settings via `environment:` (single-node, security on, HTTP SSL off, 1g heap). Also `path.repo: /mnt/snapshot` has **no corresponding volume/bind mount**, and the transport-SSL cert refs are vestigial (SSL disabled). No ILM policies exist in the repo.

### Custom index template: `elasticsearch/config/service-logs-template.json`

Installed by the `setup` service as `_index_template/service-logs-template` (also deletes a legacy standalone `nginx-template`). Full content:

```json
{
  "index_patterns": [
    "logstash-nginx-*",
    "logstash-ai-service-*",
    "logstash-ai-gateway-*",
    "logstash-backend-*",
    "logstash-frontend-*",
    "logstash-postgres-*",
    "logstash-redis-*"
  ],
  "priority": 200,
  "version": 1,
  "_meta": {
    "description": "Shared mappings for Talentfit nginx, application, PostgreSQL, and Redis logs"
  },
  "template": {
    "settings": {
      "number_of_shards": 1,
      "number_of_replicas": 0
    },
    "mappings": {
      "dynamic": true,
      "properties": {
        "@timestamp":      { "type": "date" },
        "service":         { "type": "keyword" },
        "message":         { "type": "text", "fields": { "keyword": { "type": "keyword", "ignore_above": 2048 } } },
        "docker_stream":   { "type": "keyword" },
        "tags":            { "type": "keyword" },
        "client_ip":       { "type": "ip" },
        "user":            { "type": "keyword" },
        "timestamp":       { "type": "date", "format": "dd/MMM/yyyy:HH:mm:ss Z" },
        "method":          { "type": "keyword" },
        "path":            { "type": "wildcard" },
        "http_version":    { "type": "keyword" },
        "status":          { "type": "integer" },
        "bytes":           { "type": "long" },
        "referrer":        { "type": "keyword", "ignore_above": 2048 },
        "user_agent":      { "type": "text", "fields": { "keyword": { "type": "keyword", "ignore_above": 1024 } } },
        "request_method":  { "type": "keyword" },
        "request_path":    { "type": "wildcard" },
        "response_code":   { "type": "integer" },
        "response_size":   { "type": "long" },
        "log_level":       { "type": "keyword" },
        "error_message":   { "type": "text" },
        "log_timestamp":   { "type": "date", "format": "yyyy/MM/dd HH:mm:ss" },
        "app":             { "type": "flattened" },
        "postgres_timestamp": { "type": "date", "format": "yyyy-MM-dd HH:mm:ss.SSS||yyyy-MM-dd HH:mm:ss.SSSSSS||yyyy-MM-dd HH:mm:ss" },
        "postgres_timezone":  { "type": "keyword" },
        "postgres_process_id":{ "type": "integer" },
        "postgres_context":   { "type": "text" },
        "postgres_level":     { "type": "keyword" },
        "postgres_message":   { "type": "text" },
        "redis_timestamp":   { "type": "date" },
        "redis_process_id":  { "type": "integer" },
        "redis_role":        { "type": "keyword" },
        "redis_monthday":    { "type": "short" },
        "redis_month":       { "type": "keyword" },
        "redis_year":        { "type": "short" },
        "redis_time":        { "type": "keyword" },
        "redis_level":       { "type": "keyword" },
        "redis_message":     { "type": "text" }
      }
    }
  }
}
```

### `kibana/config/kibana.yml`

```yaml
server.host: "0.0.0.0"
server.port: 5601
elasticsearch.hosts: ["http://elasticsearch:9200"]
```
Auth comes from compose env: `kibana_system` + `${KIBANA_PASSWORD}` (redacted; stored in root `.env`).

### Exported Kibana `.ndjson` files (in `infrastructure/elk-stack/kibana/`)

**`export.ndjson`** (2 lines) — Kibana saved-objects export containing exactly **one object**: the index-pattern/data view:
- `index-pattern`, id `2758b89f-d5d4-4f3b-b22f-5b41524c3611`, title **`Talentfit Logs`**, name `logstash-*`, **time field `@timestamp`**, `allowHidden: false`, all `logstash-*` indices visible.

**`talentfit-log-overview.ndjson`** (13 objects) — a fuller export for the "Talentfit Log Overview" dashboard:
- Index pattern: same `logstash-*` / `Talentfit Logs` data view (line 4).
- 3 Vega-Lite visualizations, all on `logstash-*` with `%timefield% = @timestamp`:
  1. **"Log events over time"** — area chart, `date_histogram` on `@timestamp`, `fixed_interval: 1h`.
  2. **"Events by source"** — filter aggregations by `_index` wildcard: `NGINX` → `logstash-nginx-*`, `PostgreSQL` → `logstash-postgres-*`, `Redis` → `logstash-redis-*`, `Backend` → `logstash-backend-*`, `Frontend` → `logstash-frontend-*`, `AI service` → `logstash-ai-service-*`, `AI gateway` → `logstash-ai-gateway-*`.
  3. **"HTTP responses by status"** (id `talentfit-log-overview-http-status`) — bar chart, `terms` on **`status`** (size 10, asc), data source `logstash-nginx-*`, y = `doc_count`, tooltip "HTTP status" / "Requests".
- **Dashboard** "Talentfit Log Overview" (line 6): panels on a 48-wide grid — row 0: volume (x0,w24), sources (x24,w12), http_status (x36,w12); rows 1–3: seven embedded **search** panels, one per service index, each with kuery `_index: logstash-<svc>-*`:

  | Search id | Title | Columns |
  |---|---|---|
  | `talentfit-log-postgres` | PostgreSQL logs | `_index, postgres_level, message` |
  | `talentfit-log-nginx` | NGINX logs | `_index, status, method, path, message` |
  | `talentfit-log-redis` | Redis logs | `_index, message` |
  | `talentfit-log-backend` | Backend logs | `_index, message` |
  | `talentfit-log-frontend` | Frontend logs | `_index, message` |
  | `talentfit-log-ai-service` | AI service logs | `_index, message` |
  | `talentfit-log-ai-gateway` | AI gateway logs | `_index, docker_stream, message` |

- Plus a standalone saved search `talentfit-log-overview-recent` ("Recent log entries", columns `_index, status, log_level, postgres_level, message`, sorted `@timestamp` desc).

> Note: the HTTP-status viz aggregates field `status` (the nginx grok field); the template also maps legacy `response_code` — build new data views around `status`/`method`/`path`/`client_ip` for nginx.

---

## 4. Log Sources & Formats — how each source reaches Logstash

**No Beats, no syslog to Logstash, no HTTP shipper.** Two mechanisms:

### A. Shared named volumes (nginx, PostgreSQL, Redis)

| Source | Producer config | Shared volume | File(s) Logstash tails |
|---|---|---|---|
| nginx (dev `reverse-proxy` container / prod `frontend` container) | `access_log /var/log/nginx/access_nginx.log;` + `error_log /var/log/nginx/error_nginx.log;` (default **combined** format, not JSON) | `logstash_nginx_logs` → `/var/log/nginx` (ro in logstash) | `access_nginx.log`, `error_nginx.log` |
| PostgreSQL (`db` service) | `logging_collector=on`, `log_destination=stderr`, `log_directory=/var/log/postgresql`, daily + 100MB rotation, `log_file_mode=0644`, `timezone=UTC`, connection/disconnection logging on | `postgres_logs` → `/var/log/postgresql` (ro in logstash) | `postgresql-YYYY-MM-DD_HHMMSS.log` |
| Redis | `redis-server --appendonly yes --logfile /data/logs/redis.log` | `redis_logs` → `/var/log/redis` (ro in logstash) | `redis.log` |

**Sample lines:**

nginx access (combined — exactly what the grok expects; captured live from the `frontend` container's stdout):
```
172.20.0.4 - - [11/Dec/2026:19:22:45 +0000] "GET /stub_status HTTP/1.1" 200 103 "-" "Python-urllib/3.12" "-"
```

PostgreSQL (actual indexed document from `logstash-postgres-v3-2026.12.11`):
```json
{"@timestamp":"2026-12-11T19:21:37.762Z","message":"2026-12-11 19:21:37.762 UTC [2829] LOG:  connection authenticated: user=\"postgres\" method=trust (...)",
 "postgres_timestamp":"2026-12-11 19:21:37.762","postgres_timezone":"UTC","postgres_process_id":"2829","postgres_level":"authenticated",
 "postgres_context":"LOG:  connection","postgres_message":"user=\"postgres\" method=trust (...)","service":"postgres","tags":["postgres"],
 "log":{"file":{"path":"/var/log/postgresql/postgresql-2026-12-11_184958.log"}}}
```

Redis (live from the volume; format the redis grok expects `pid:role DD Mon YYYY HH:MM:SS.SSS * message`):
```
1:M 11 Dec 2026 18:49:54.752 * Ready to accept connections tcp
```

### B. Docker JSON log files + compose `logging.labels` option (backend, frontend, ai-service, ai-gateway)

Every app service in both compose files declares:
```yaml
logging:
  driver: json-file
  options:
    max-size: "10m"
    max-file: "3"
    labels: "talentfit_service"     # → Docker injects the service's talentfit_service label into every JSON record
```
Containers are labeled `talentfit_service: backend|frontend|ai-service|ai-gateway`. Logstash mounts `/var/lib/docker/containers` read-only (and `group_add: [0]` so the `logstash` uid-1000 user can read root-owned 640 files). Each app pipeline tails **all** `*-json.log` files, decodes JSON, and keeps only records where `attrs.talentfit_service` matches, dropping the rest.

**Sample Docker JSON record** (live from `/var/lib/docker/containers/.../*-json.log`, all four confirmed present):
```json
{"log":"Backend listening on port 3000\n","stream":"stdout","attrs":{"talentfit_service":"backend"},"time":"2026-12-11T18:50:07.782500252Z"}
```
```json
{"log":"INFO:     127.0.0.1:51842 - \"GET /health HTTP/1.1\" 200 OK\n","stream":"stdout","attrs":{"talentfit_service":"ai-service"},"time":"2026-12-11T19:22:51.999672857Z"}
```
After filtering, the indexed document shape: `message` (the raw log line), `docker_stream` (stdout/stderr), `service` (label value), `@timestamp` from `time`; if the line itself is JSON, it is expanded under **`app`** (`flattened` mapping).

> Consequence: nginx's *default* access log in prod is a symlink `access.log → /dev/stdout`, so nginx access lines emitted there arrive via the **frontend** docker-json pipeline, not the nginx file pipeline. Only the explicitly configured `access_nginx.log` / `error_nginx.log` files feed the nginx pipeline.

### Prometheus-side (not ELK, but in the repo)

The prod nginx HTTPS server also logs in parallel to `syslog:server=stack-exporter:5140,nohostname prom_json` (JSON format: `method, uri, status, request_time, upstream_time, bytes, server_port`) feeding the `stack-exporter` monitoring service → Prometheus app metrics. Dev nginx has this line **commented out**.

---

## 5. Existing Setup & Documented Goals

**Setup automation**
- `setup` service (compose `profiles: [init]`) waits for ES, installs `service-logs-template`, removes legacy `nginx-template`, resets `kibana_system` and `logstash_system` passwords. Run via `make dev-up`/`prod-up` (or `make dev-elk-up`: `up -d elasticsearch` → `--profile init up --force-recreate --no-deps setup` → `up -d --wait`).
- Pre-configured index: only `logstash-postgres-v3-*` existed live at inspection (today: 1,650 docs, green, 1 shard/0 replicas — template applied). **No ILM policies, no data streams, no snapshot repo** exist.

**Docs**
- `docs/elk-status.md` (2026-12-10, branch `chore/ELK-config`) — full status snapshot: implemented/partial/not-implemented tables, gap analysis (redis/docker-json ingestion unverified, nginx text parsing "fragile", secret redaction absent), and next-step list ending with *"Create Kibana data views and dashboards for nginx and service indices, then capture end-to-end ingestion evidence."*
- `infrastructure/docs/milstone/devops-milestones.md` — target goals:
  - **DEVOPS-007**: structured JSON logging for all services (UTC ts, service/env/release, level, event, request/trace IDs, HTTP fields; never log secrets/CVs).
  - **DEVOPS-008**: Logstash as the transform layer (parse → normalize → redact → route; persistent queueing; pipeline health check).
  - **DEVOPS-009**: time-based indices, shards/replicas/watermarks, least-privilege users; searchable by timestamp/service/level/route/status/request-id.
  - **DEVOPS-010 — required Kibana dashboards:** 1) API errors by route & status, 2) slow requests & latency percentiles, 3) AI request failures & provider latency, 4) authN/Z failures, 5) nginx traffic/redirects/upstream errors, 6) container restarts & operational events. Kibana behind the reverse proxy, RBAC, read-only viewer role, TLS.
  - **DEVOPS-011**: ILM retention table (short hot window for app errors/debug, longer for access & security events), rollover size/age limits, reviewed deletion-only policies, encrypted archive.

**Current runtime state (verified live, prod ELK running at inspection time)**
- `logstash-postgres-v3-*` is the **only** populated log index (postgres pipeline healthy — its log files are world-readable `0644` by design).
- **redis pipeline is broken** — Logstash log shows repeated `Errno::EACCES ... /var/log/redis/redis.log`: the file is `0600` owned by uid 999 inside the shared volume; the logstash user (uid 1000, group root) can't read it.
- **docker-json pipelines (backend/frontend/ai-service/ai-gateway) deliver nothing** — the per-container log dirs are `drwx--x--- root:root` and files `rw-r----- root:root`; group-root has traverse but **no read on the directories**, so the glob `.../*/*-json.log` matches no files for Logstash (the JSON records themselves *do* carry `attrs.talentfit_service`, so only the filesystem permissions block ingestion).
- **nginx files exist but are 0 bytes** — the app server blocks use `access_log off` (or route to `access.log → /dev/stdout`); only the prod HTTPS server actively writes `access_nginx.log`, and no HTTPS traffic had hit it since the 18:49 recreate.
- Kibana's existing data view is `logstash-*` named "Talentfit Logs" (time field `@timestamp`) — build per-service data views on the patterns in §2 and reuse that time field.

# TalentFit ELK and Project Status

**Date:** 2026-12-08
**Branch:** `chore/ELK-config`
**Scope:** ELK stack, application services, infrastructure, and current repository state

## Executive Summary

The repository has an initial ELK foundation, but the stack is not currently
running or validated end to end.

- The Docker Compose and Makefile structure is implemented.
- Elasticsearch, Logstash, and Kibana are defined.
- Logstash has an nginx access/error pipeline.
- The setup container creates the nginx index template and ELK system passwords.
- PostgreSQL and Redis have dedicated Logstash pipelines and shared log volumes.
- The ELK containers are stopped in this environment.
- Required root environment variables are currently unset.
- Kibana configuration is empty.
- Elasticsearch configuration is partial.
- Application/container log collection is not implemented.
- No application-wide JSON logging pipeline is implemented.

## Current Runtime Status

The current Docker check reports no running ELK containers.

| Service | Repository status | Runtime status |
|---|---|---|
| Elasticsearch | Configured | Not running |
| Logstash | Configured with nginx file inputs | Not running |
| Kibana | Configured in Compose; config file empty | Not running |
| ELK setup | One-shot init profile | Not running / not yet executed |

The ELK Compose file passes `docker compose config --quiet`, but this only
validates YAML and variable substitution. It does not prove that Elasticsearch,
Logstash, or Kibana start successfully. Compose produced warnings because
`STACK_VERSION`, `ELASTIC_PASSWORD`, and `KIBANA_PASSWORD` are unset.

## ELK Configuration Status

### Implemented

#### Docker Compose

The stack is defined in
[`compose.elk.yml`](/home/l3aks/github/Talentfit/infrastructure/elk-stack/compose.elk.yml):

- Elasticsearch on `127.0.0.1:9200`
- Logstash on `127.0.0.1:5044` and `127.0.0.1:5000`
- Kibana on `127.0.0.1:5601`
- X-Pack security enabled for Elasticsearch
- Persistent volumes for Elasticsearch, Logstash, and Kibana data
- A named `elk` Docker network
- A named volume shared with nginx for nginx logs
- Loopback-only host port bindings

Elasticsearch is initialized with:

- A single-node cluster
- HTTP SSL disabled
- Transport SSL disabled
- A 1 GB JVM heap
- Environment-controlled `elastic` password

The setup service:

- Waits for Elasticsearch
- Creates the `nginx-template` index template
- Sets the `kibana_system` password
- Sets the `logstash_system` password

#### Makefile integration

The root Makefile supports development and production ELK lifecycle commands:

- `make dev-elk-up`
- `make dev-elk-down`
- `make dev-elk-logs`
- `make dev-elk-ps`
- `make dev-elk-net`
- `make dev-elk-v`
- `make dev-elk-clean`
- Matching `prod-elk-*` targets

Full-stack targets also combine application, monitoring, and ELK Compose files.

#### Logstash pipelines

The active pipelines are loaded separately from service subfolders by
[`pipelines.yml`](/home/l3aks/github/Talentfit/infrastructure/elk-stack/logstash/config/pipelines.yml):

- `nginx/*.conf` reads the shared nginx access/error files.
- `postgres/*.conf` reads PostgreSQL log files and writes daily
  `logstash-postgres-*` indices.
- `redis/*.conf` reads Redis log files and writes daily `logstash-redis-*`
  indices.

PostgreSQL writes collected server logs to a dedicated volume, rotated daily or
at 100 MB, with connection/disconnection logging enabled. Redis writes to a
separate file under its data volume. Logstash mounts both log volumes read-only.
These changes collect PostgreSQL and Redis server logs; they do not capture SQL
statement contents.

The nginx pipeline reads:

- `/var/log/nginx/access_nginx.log`
- `/var/log/nginx/error_nginx.log`

and writes nginx records to daily indices matching `logstash-nginx-YYYY.MM.dd`.

The reverse proxy writes access and error logs into the shared nginx log volume.
The access log format is currently the default nginx format, not the JSON
`prom_json` format that is present in the configuration but not active.

#### Elasticsearch template

The nginx index template is defined in
[`nginx-template.json`](/home/l3aks/github/Talentfit/infrastructure/elk-stack/elasticsearch/config/nginx-template.json).
It defines fields for timestamp, client IP, HTTP method, path, status, bytes,
referrer, user agent, log level, and error message.

### Partially Implemented

| Area | Current state | Remaining work |
|---|---|---|
| Elasticsearch config | Single-node and security values are present | Mount snapshot storage, add disk watermarks, validate SSL decision and production settings |
| Logstash config | Nginx, PostgreSQL, and Redis file pipelines are present | Validate runtime, add application-container inputs, JSON parsing, redaction, and general routing |
| Kibana config | Compose environment config is present | Populate `kibana.yml` and provision dashboards/data views |
| Nginx logging | Access/error files are mounted and tagged | Generate and parse a consistent JSON access log |
| Monitoring | X-Pack Logstash monitoring is disabled | Enable monitoring and validate pipeline health |

### Not Implemented

- Docker container log collection from `/var/lib/docker/containers`
- Collection of backend, frontend, AI service, or Mailpit logs
- Structured JSON logs for application services
- Secret redaction in Logstash
- General application log parsing
- Kibana dashboards and saved objects
- Elasticsearch snapshot repository volume
- Disk watermark configuration
- End-to-end ingestion evidence
- Logstash or Elasticsearch startup health evidence

## ELK Gaps and Risks

### Empty Kibana configuration

[`kibana.yml`](/home/l3aks/github/Talentfit/infrastructure/elk-stack/kibana/config/kibana.yml)
is 0 bytes. Kibana receives its host and credentials through Compose environment
variables, so basic startup may still work, but the file is not explicitly
configured and dashboard provisioning is absent.

### Missing server configuration

There is no active `logstash.yml`. The active pipelines file is mounted, while
Logstash server settings rely on Compose environment variables and defaults.

### Docker container logs are not collected

The Logstash container mounts only the shared nginx log volume. It does not mount
Docker container logs, so application container stdout and stderr are not sent
to Elasticsearch.

### Elasticsearch snapshot path is unresolved

[`elasticsearch.yml`](/home/l3aks/github/Talentfit/infrastructure/elk-stack/elasticsearch/config/elasticsearch.yml)
defines `/mnt/snapshot` as a repository path, but no matching volume or bind mount
is declared in Compose. Snapshot operations cannot be considered ready.

### Nginx parsing is fragile

The access pipeline depends on a specific combined-style log line and the file
is not explicitly written in that format. Nginx JSON access logging would provide
a more stable common schema.

### Disabled legacy pipeline

[`logstash.conf.disabled`](/home/l3aks/github/Talentfit/infrastructure/elk-stack/logstash/pipeline/logstash.conf.disabled)
contains a Beats-based alternative using port 5044 and the `talentfit-*` index.
It is not active, but keeping it present can cause ambiguity if it is later
re-enabled.

### No runtime validation evidence

At this point, the repository provides no evidence that:

- setup created the users and template successfully;
- Logstash loaded the pipeline;
- nginx logs reached Elasticsearch;
- Kibana connected to Elasticsearch; or
- a known log entry appears in a Kibana data view.

## Project Status

### Application implemented

The project has three application areas:

#### Frontend

- React 19 + TypeScript + Vite
- Public home, sign-in, sign-up, reset password, and verification routes
- Talent dashboard, profile, interview, messages, topic training, and settings pages
- Talent-focused product scope rather than company registration
- Existing build and typecheck scripts

#### Backend

- Node.js, Express 5, TypeScript, and Prisma modular monolith
- PostgreSQL and Redis integration
- Authentication, password reset, email outbox, health checks, and rate limiting
- Readiness checks for PostgreSQL and Redis
- Existing backend build, typecheck, and authentication test scripts
- Prisma migrations include removal of the legacy company platform model

#### AI service

- FastAPI interview-preparation service
- Gemini embeddings
- pgvector RAG storage and retrieval
- OpenRouter answer generation
- Document ingestion
- Unsupported-answer behavior when no relevant chunk passes the similarity threshold

### Infrastructure implemented

- Development and production Docker Compose files
- PostgreSQL, Redis, Mailpit, frontend, backend, and AI service definitions
- Reverse proxy configuration
- Docker health checks and log rotation
- Prometheus and Grafana monitoring layer
- ELK Docker Compose layer
- Separate application, shared, frontend, and Prometheus networks
- Makefile targets for full-stack and per-layer lifecycle management

### Documentation implemented

The repository contains product, architecture, database, development, API,
monitoring, and AI/RAG documentation. This status report is the current ELK
snapshot and should be updated after the stack is started and validated.

## Completion Estimate

| Area | Status |
|---|---|
| Application structure | Implemented |
| Frontend core pages | Implemented |
| Backend core/authentication | Implemented |
| AI RAG service | Implemented |
| Docker development/production setup | Implemented |
| Prometheus/Grafana monitoring | Implemented |
| ELK Compose foundation | Implemented |
| Nginx log pipeline | Partial |
| Application/container log pipeline | Not implemented |
| Kibana configuration/dashboards | Not implemented |
| ELK runtime validation | Not implemented |

## Immediate Next Steps

1. Add `.env` values for `STACK_VERSION`, `ELASTIC_PASSWORD`, and
   `KIBANA_PASSWORD`.
2. Start Elasticsearch with `make dev-elk-up`.
3. Verify setup, Elasticsearch, Logstash, and Kibana container health.
4. Populate the Kibana configuration.
5. Mount `/var/lib/docker/containers` into Logstash read-only.
6. Replace or supplement nginx text parsing with JSON access logs.
7. Add structured JSON logging to backend and AI services.
8. Build a general Logstash filter for container JSON logs.
9. Mount an Elasticsearch snapshot volume and enable disk watermarks.
10. Create a Kibana data view/dashboard and capture end-to-end ingestion evidence.

## Recommended Validation

```bash
# Validate Compose
docker compose -f infrastructure/elk-stack/compose.elk.yml config --quiet

# Start the ELK stack
make dev-elk-up

# Check container state
make dev-elk-ps

# Check service logs
make dev-elk-logs

# Check Elasticsearch
curl -u "elastic:${ELASTIC_PASSWORD}" http://127.0.0.1:9200

# Check indices
curl -u "elastic:${ELASTIC_PASSWORD}" \
  "http://127.0.0.1:9200/_cat/indices?v"

# Check Kibana
curl -I http://127.0.0.1:5601
```

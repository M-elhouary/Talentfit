# TalentFit ELK and Project Status

**Date:** 2026-12-10
**Branch:** `chore/ELK-config`
**Scope:** ELK stack, application services, infrastructure, and current repository state

## Executive Summary

The repository has an initial ELK foundation, but the stack is not currently
running or validated end to end.

- The Docker Compose and Makefile structure is implemented.
- Elasticsearch, Logstash, and Kibana are defined.
- Logstash has an nginx access/error pipeline.
- Logstash has Docker JSON pipelines for the AI service, backend, and frontend.
- The setup container creates nginx and shared service index templates, then
  initializes ELK system passwords.
- The setup container installs a shared service-log template for AI, backend,
  frontend, PostgreSQL, and Redis indices.
- PostgreSQL and Redis have dedicated Logstash pipelines and shared log volumes.
- The ELK containers are stopped in this environment.
- Required root environment variables are currently unset.
- Kibana server and Elasticsearch host settings are configured; dashboards are not provisioned.
- Elasticsearch configuration is partial.
- Labeled Docker container logs are collected for AI, backend, and frontend.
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
- A read-only Docker container log mount for labeled application logs
- Loopback-only host port bindings

Elasticsearch is initialized with:

- A single-node cluster
- HTTP SSL disabled
- Transport SSL disabled
- A 1 GB JVM heap
- Environment-controlled `elastic` password

The setup service:

- Waits for Elasticsearch
- Creates the nginx and shared service-log index templates
- Sets the `kibana_system` password
- Sets the `logstash_system` password

#### Makefile integration

Use `make prod-elk-up`, `make prod-elk-down`, `make prod-elk-logs` and `make prod-elk-ps` to manage ELK.

Full-stack targets also combine application, monitoring, and ELK Compose files.

#### Logstash pipelines

The active pipelines are loaded separately from service subfolders by
[`pipelines.yml`](/home/l3aks/github/Talentfit/infrastructure/elk-stack/logstash/config/pipelines.yml):

- `nginx/*.conf` reads the shared nginx access/error files.
- `postgres/*.conf` reads PostgreSQL log files and writes daily
  `logstash-postgres-*` indices.
- `redis/*.conf` reads Redis log files and writes daily `logstash-redis-*`
  indices.
- `ai/*.conf`, `backend/*.conf`, and `frontend/*.conf` read Docker JSON log
  files, keep records labeled for that service, and write to daily
  `logstash-ai-service-*`, `logstash-backend-*`, and `logstash-frontend-*`
  indices.

The shared template in
[`service-logs-template.json`](/home/l3aks/github/Talentfit/infrastructure/elk-stack/elasticsearch/config/service-logs-template.json)
matches all six service index families, including nginx. It applies explicit
common fields, nginx request/error fields, and PostgreSQL/Redis mappings. It
maps the optional application JSON object as `flattened` to limit mapping growth.
Setup removes the legacy standalone nginx template before installing the shared
template. Existing indices keep their current mappings; templates apply to new
indices only.

The application Compose services add a `talentfit_service` logging label so
Logstash can route Docker JSON records without guessing based on log message
text. Logstash reads Docker's host log directory read-only. Existing containers
must be recreated after applying the logging labels for those labels to appear
in their Docker log records.

This is a mixed collection design: nginx, PostgreSQL, and Redis use shared
named log volumes, while AI, backend, and frontend stdout/stderr are read
directly from Docker's JSON log files. It does not use a Filebeat container.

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

The shared service index template includes nginx request/error mappings and
common fields for the application, PostgreSQL, and Redis indices.

### Partially Implemented

| Area | Current state | Remaining work |
|---|---|---|
| Elasticsearch config | Single-node security and nginx/service index templates are present | Add disk watermarks, validate SSL decision and production settings |
| Logstash config | Nginx, PostgreSQL, Redis, AI, backend, and frontend pipelines are present | Validate runtime and ingestion, add redaction, and consider reducing duplicate Docker log reads |
| Kibana config | Server and Elasticsearch endpoint settings are in `kibana.yml`; credentials remain in Compose environment | Provision dashboards/data views |
| Nginx logging | Access/error files are mounted and tagged | Generate and parse a consistent JSON access log |
| Monitoring | X-Pack Logstash monitoring is disabled | Enable monitoring and validate pipeline health |

### Not Implemented

- Structured JSON logs for application services
- Secret redaction in Logstash
- General application log parsing
- Kibana dashboards and saved objects
- Disk watermark configuration
- End-to-end ingestion evidence
- Logstash or Elasticsearch startup health evidence

## ELK Gaps and Risks

### Kibana configuration and dashboards

[`kibana.yml`](/home/l3aks/github/Talentfit/infrastructure/elk-stack/kibana/config/kibana.yml)
sets the server host/port and Elasticsearch URL. Compose supplies the
`kibana_system` username and password without storing credentials in the
configuration file. Data views and dashboards are not provisioned yet.

### Logstash server configuration

[`logstash.yml`](/home/l3aks/github/Talentfit/infrastructure/elk-stack/logstash/config/logstash.yml)
sets the persistent data path, one worker per pipeline, automatic pipeline
reload, and informational logging. Compose mounts the file read-only alongside
the pipeline definitions.

### Docker log access and duplicate reads

The AI, backend, and frontend pipelines read the Docker JSON log directory and
filter events by the `talentfit_service` label. This requires Docker's default
Linux log location and readable host log files. The directory is mounted
read-only, and Logstash receives supplementary group 0 access to read
root-owned Docker log files.

Each service pipeline currently scans the shared Docker log directory
independently. This is straightforward for the current stack, but duplicates
file reads; consider consolidating the application pipelines if log volume grows.

Browser-side frontend console messages are not collected; this pipeline covers
the frontend container's stdout and stderr only.

### Log retention and snapshots

The shared template applies the `talentfit-logs` lifecycle policy to new indices.
After 30 days from index creation, Elasticsearch waits for a successful
`talentfit-daily` snapshot before deleting the index. Existing indices keep
their current lifecycle settings.

The daily policy runs at 02:00 UTC and snapshots `logstash-*` without global
cluster state. Snapshots expire after 30 days, with a minimum of seven and a
maximum of 30 successful snapshots. In Kibana, use **Stack Management →
Snapshot and Restore** to check the policy, run it manually or restore an index.

The Make targets create `.elk-snapshots/<compose-project>/` on the Docker host.
The Elasticsearch container needs write access as UID 1000. This local repository
survives Compose volume cleanup but shares the host's failure risk. Use separate
storage for protection against host loss.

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

- Production Docker Compose files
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
| Production Docker setup | Implemented |
| Prometheus/Grafana monitoring | Implemented |
| ELK Compose foundation | Implemented |
| Nginx log pipeline | Partial |
| Application/container log pipeline | Configured; runtime ingestion not verified |
| Kibana server configuration | Implemented |
| Kibana data views/dashboards | Not implemented |
| ELK runtime validation | Not implemented |

## Immediate Next Steps

1. Add `.env` values for `STACK_VERSION`, `ELASTIC_PASSWORD`, and
  `KIBANA_PASSWORD`.
2. Start Elasticsearch with `make prod-elk-up`.
3. Verify setup, Elasticsearch, Logstash, and Kibana container health.
4. Create Kibana data views and dashboards for the service indices.
5. Recreate the application containers so Docker log records include the
  `talentfit_service` labels, then verify the AI, backend, and frontend indices.
6. Replace or supplement nginx text parsing with JSON access logs.
7. Add structured JSON logging to backend and AI services, with a shared schema.
8. Add secret redaction and verify parsing for application JSON logs.
9. Enable disk watermarks.
10. Create Kibana data views and dashboards for nginx and service indices, then
  capture end-to-end ingestion evidence.

## Recommended Validation

```bash
# Validate Compose
docker compose -f infrastructure/elk-stack/compose.elk.yml config --quiet

# Start the ELK stack
make prod-elk-up

# Check container state
make prod-elk-ps

# Check service logs
make prod-elk-logs

# Check Elasticsearch
curl -u "elastic:${ELASTIC_PASSWORD}" http://127.0.0.1:9200

# Check indices
curl -u "elastic:${ELASTIC_PASSWORD}" \
  "http://127.0.0.1:9200/_cat/indices?v"

# Check Kibana
curl -I http://127.0.0.1:5601
```

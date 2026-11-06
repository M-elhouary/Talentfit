# Talentfit DevOps Milestone Roadmap

> **Scope:** DevOps and platform operations only  
> **Owner:** DevOps team  
> **Status:** Implementation roadmap and evidence tracker  
> **Location:** `infrastructure/docs/milstone/`

This document maps every DevOps responsibility for Talentfit. It records
completed foundations, work that exists but is not yet complete, and the
implementation steps required to finish the assessed DevOps modules.

The roadmap is based on:

- The subject module requirements for ELK, Prometheus/Grafana, and health,
  status, backups, and disaster recovery.
- The repository architecture and first-milestone documents.
- The Docker scaffold and local HTTPS reports.
- The current Compose files, Nginx configuration, PostgreSQL initialization,
  Prometheus rules, and CI/CD guidelines.

## Required implementation order

Implement and verify **Prometheus and Grafana before ELK**. Monitoring gives
the team visibility into service health, resource usage, deployment behavior,
and observability capacity before log ingestion is added. ELK is the second
major observability milestone and depends on the monitoring foundation.

The required order is:

1. Containerized foundation and reverse proxy.
2. Prometheus collection and alerting.
3. Grafana dashboards and secured access.
4. Health/status checks and backup/recovery foundations.
5. ELK collection, indexing, dashboards, retention, and archiving.
6. CI/CD delivery, hardening, capacity testing, and operational runbooks.

## 1. Subject modules and completion standard

The repository identifies these DevOps modules:

| Module | Weight | Required outcome | Current state |
|---|---:|---|---|
| Prometheus and Grafana | Major / 2 points | Prometheus collects application and infrastructure metrics, exporters/integrations are configured, custom Grafana dashboards and alerts exist, and Grafana access is secured. | **Partial** |
| ELK log management | Major / 2 points | Logstash collects and transforms logs, Elasticsearch stores and indexes them, Kibana visualizes them, retention and archiving are configured, and access is secured. | **Planned** |
| Health, status, backups, and recovery | Minor / 1 point | Service health checks, a status page, automated backups, and demonstrated disaster recovery exist. | **Partial** |

Installing containers alone does not complete a module. Each module needs a
working demonstration, acceptance evidence, secure configuration, and
documentation in the project README or release evidence.

### Status definitions

| Status | Meaning |
|---|---|
| **Done** | Implemented and verified against its acceptance criteria. |
| **Partial** | Some implementation exists, but the module cannot yet be claimed. |
| **Planned** | Not implemented yet. |
| **Blocked** | Waiting for a decision, credential, environment, or dependency. |

## 2. DevOps target architecture

```text
Users
  │
  ▼
Nginx reverse proxy ─── TLS, routing, WebSocket, rate/security headers
  │
  ├── Frontend container
  ├── Backend API container ───────┐
  └── AI service container         │
                                   ▼
                             PostgreSQL + Redis

Application/container stdout
  ▼
Docker logging / log shipper
  ▼
Logstash ── parse, normalize, redact, enrich
  ▼
Elasticsearch ── store and index
  ▼
Kibana ── dashboards and investigations

Services and exporters
  ▼
Prometheus ── scrape, store, evaluate rules
  ▼
Grafana ── dashboards and alert views

PostgreSQL backup job
  ▼
Encrypted backup storage ── restore test ── disaster recovery procedure
```

The root Compose files remain the operator entrypoints:

```bash
docker compose -f compose.dev.yaml up --build -d
docker compose -f compose.yaml up --build -d
```

Dockerfiles, reverse-proxy configuration, database scripts, monitoring
configuration, and operational scripts remain under `infrastructure/`.

## 3. Existing DevOps foundation

### DEVOPS-001 — Containerized application setup

**Status: Partial**  
**Priority: Foundation**

Existing implementation:

- Root `compose.yaml` and `compose.dev.yaml`.
- Dockerfiles for frontend, backend, and AI service.
- PostgreSQL and Redis containers.
- Named network and persistent volumes.
- Development bind mounts and resource limits.
- Restart policies and service dependency conditions.
- Compose health checks for core services.
- Prometheus and cAdvisor services in the current stack.

Relevant paths:

- `compose.yaml`
- `compose.dev.yaml`
- `infrastructure/docker/`
- `infrastructure/postgres/`

Remaining work:

- Keep service names, ports, networks, and environment variables consistent
  between development and production-like configurations.
- Add required-variable guards to every production-like service.
- Decide whether Elasticsearch, Logstash, Kibana, and Grafana use a separate
  observability Compose profile to avoid making local development unnecessarily
  heavy.
- Pin image versions instead of relying only on floating tags such as `latest`.
- Run containers as non-root where supported.
- Add migration execution as an explicit deployment step.
- Remove stale paths and resolve the singular/plural PostgreSQL directory
  inconsistency before adding more services.
- Add resource limits and disk protection for observability services.

Acceptance criteria:

- A clean checkout passes `docker compose config` for every supported stack.
- Images build without missing `COPY` sources.
- Core services start with documented variables.
- Volumes preserve intended state and do not contain repository secrets.
- The complete stack can be stopped and restarted without manual repair.

Verification:

```bash
docker compose -f compose.dev.yaml config
docker compose -f compose.yaml config
docker compose -f compose.dev.yaml build
docker compose -f compose.dev.yaml up -d
docker compose -f compose.dev.yaml ps
docker compose -f compose.dev.yaml down
```

### DEVOPS-002 — Reverse proxy and TLS

**Status: Partial**  
**Priority: Foundation**

Existing implementation:

- Development and production-like Nginx configurations.
- HTTP-to-HTTPS redirect in the production-like configuration.
- TLS 1.2 and TLS 1.3 configuration.
- `/api/` backend proxying.
- WebSocket proxying for `/api/chat/ws`.
- Frontend static assets and SPA fallback.
- Forwarded host, protocol, and client IP headers.
- `/health/live` liveness route.
- Idempotent local certificate generation script.

Relevant paths:

- `infrastructure/reverse-proxy/nginx.conf`
- `infrastructure/reverse-proxy/nginx.dev.conf`
- `infrastructure/reverse-proxy/reverse-proxy_params.conf`
- `infrastructure/scripts/generate-local-certs.sh`

Remaining work:

- Verify that the production-like Compose service mounts the certificates and
  actually starts the Nginx configuration it references.
- Keep local self-signed certificates separate from real deployment secrets.
- Use a trusted certificate authority and renewal process outside local
  development.
- Add security headers, request-size limits, timeouts, and rate limits.
- Configure access and error logs in a structured format.
- Rotate and retain proxy logs without filling the host disk.
- Test API, WebSocket, SPA routes, redirects, and health routes from a clean
  checkout.

Acceptance criteria:

- HTTP redirects correctly while `/health/live` remains available for probes.
- HTTPS serves the frontend and proxies API/WebSocket traffic.
- Backend receives correct forwarded headers.
- No private key is committed or copied into a public image layer.
- Nginx configuration passes `nginx -t`.

Verification:

```bash
sh -n infrastructure/scripts/generate-local-certs.sh
curl -I http://localhost:${HTTP_HOST_PORT}
curl -kfsS https://localhost:${HTTPS_HOST_PORT}/health/live
curl -kfsS https://localhost:${HTTPS_HOST_PORT}/api/health
```

### DEVOPS-003 — CI/CD foundation

**Status: Planned**  
**Priority: Foundation**

The repository guidelines define protected `dev` and `main` branches,
feature branches, pull requests, conventional commits, and GitHub Actions.
The actual workflow implementation must enforce those rules.

Pull-request checks:

- Compose syntax validation.
- Dockerfile build validation.
- Backend lint, type-check, tests, and build.
- Frontend lint, type-check, tests, and build.
- AI-service tests and syntax checks.
- Prisma schema and migration validation.
- Prometheus rule validation.
- Nginx configuration validation.
- Secret scanning and dependency vulnerability scanning.

Delivery steps:

1. Build immutable images tagged with the commit SHA.
2. Scan images before publishing them.
3. Publish to an approved registry.
4. Deploy to a staging environment.
5. Run readiness and smoke checks.
6. Require approval for production-like deployment.
7. Deploy the immutable image.
8. Observe metrics and logs.
9. Keep the previous release available for rollback.

Rules:

- Production secrets belong in environment-scoped secret storage, never Git.
- Do not use `latest` as the only deployment identifier.
- CI must fail explicitly when a required check cannot run.
- Database migrations must be observable and separately recoverable.

Acceptance criteria:

- A pull request cannot merge when required checks fail.
- A commit can be rebuilt and identified exactly.
- A failed deployment has a documented rollback command.
- A successful deployment proves health, metrics, and log collection.

## 4. Major module A — Prometheus and Grafana

> **Implementation priority:** This major module must be completed before ELK.

### DEVOPS-004 — Prometheus collection and exporters

**Status: Partial**  
**Priority: Major module**

Prometheus currently has a configuration and alert rules for itself and
cAdvisor. This is a foundation, not a completed module.

Existing paths:

- `infrastructure/monitoring/prometheus/prometheus-conf.yml`
- `infrastructure/monitoring/prometheus/alerts.yml`

Tasks:

- Add backend application metrics.
- Add AI-service metrics, including generation failures and latency.
- Validate cAdvisor labels against actual container names.
- Add PostgreSQL exporter after validating credentials and network names.
- Add Redis exporter after validating its address and security model.
- Add scrape timeouts, labels, and external environment labels.
- Add rule validation to CI.
- Persist Prometheus data with a defined retention limit.

Minimum metric groups:

- Request rate, latency, and 4xx/5xx errors.
- Service availability and readiness.
- Container CPU, memory, restarts, and filesystem usage.
- PostgreSQL connections, transactions, locks, and disk usage.
- Redis memory, evictions, commands, and connection count.
- AI generation count, error rate, token/cost indicators where safe.

Acceptance criteria:

- Every required target is `up`.
- A deliberately stopped service triggers an alert.
- Metrics identify environment, service, and release.
- Prometheus survives restart with its configured retention.

### DEVOPS-005 — Alerting rules and notification

**Status: Partial**  
**Priority: Major module**

Existing rules include unreachable targets and high container CPU, but the
expressions must be checked against actual labels and services.

Required alerts:

- Service target down.
- Backend readiness failure.
- High API 5xx rate.
- High API latency.
- AI-service failure or latency threshold.
- PostgreSQL unavailable or near connection limit.
- Redis unavailable or evicting keys.
- Container restart loop.
- Host or volume disk nearly full.
- Elasticsearch/Logstash/Kibana unavailable.
- Backup missing or restore test failed.

Tasks:

- Route alerts through Alertmanager or the selected notification system.
- Define severity and ownership.
- Add inhibition and grouping to avoid alert storms.
- Include runbook links in alert annotations.
- Test each alert intentionally.

### DEVOPS-006 — Grafana dashboards and secure access

**Status: Planned**  
**Priority: Major module**

Create custom dashboards rather than relying only on default panels:

1. Platform overview.
2. API and frontend experience.
3. AI service.
4. Database and Redis.
5. Containers and host resources.
6. ELK pipeline and index health.
7. Backups and recovery readiness.

Security:

- Put Grafana behind the reverse proxy.
- Disable anonymous access.
- Require strong operator authentication.
- Use viewer/editor/admin roles.
- Store dashboards as provisioned files or export them to version control.
- Protect the Grafana database and session secret.
- Use TLS outside local development.

Acceptance criteria:

- A reviewer can identify service availability, latency, and errors from the
  dashboards.
- Dashboards load after a clean restart.
- A non-admin user cannot edit dashboards or manage data sources.
- Grafana is not directly exposed without the intended access control.


## 5. Major module B — ELK log management

> **Dependency:** Complete and verify the Prometheus/Grafana milestone first.

### DEVOPS-007 — Structured application and proxy logging

**Status: Planned**  
**Dependency:** DEVOPS-001 and DEVOPS-002

All services should log structured JSON to stdout/stderr. Do not make
application code write directly to Elasticsearch.

Required fields:

- UTC timestamp.
- Service, environment, and release version.
- Log level and event name.
- Request ID and trace ID where available.
- HTTP method, route, status, and duration.
- Safe error type and message.
- User or organization identifier only when necessary and privacy-approved.

Never log passwords, tokens, cookies, authorization headers, full request
bodies, private messages, CV contents, or provider API keys.

Tasks:

- Standardize backend and AI-service log format.
- Configure Nginx access and error logs.
- Add request IDs at the reverse proxy or backend boundary.
- Add redaction tests for secrets and private data.
- Configure Docker log rotation and bounded local storage.

### DEVOPS-008 — Logstash collection and transformation

**Status: Planned**  
**Priority: Major module**

Logstash is responsible for collecting, parsing, transforming, redacting, and
enriching logs before indexing.

Pipeline stages:

```text
Input → parse JSON/access logs → normalize fields → redact secrets
      → add service/environment/release fields → route by event type → output
```

Tasks:

- Choose the collection input: Filebeat/Fluent Bit, Docker logging driver, or
  another supported shipper.
- Configure persistent Logstash queueing so a temporary Elasticsearch outage
  does not immediately lose logs.
- Parse backend, AI, Nginx, and infrastructure events.
- Normalize timestamps, levels, service names, request IDs, and status codes.
- Drop or redact sensitive fields before they leave the application host.
- Add retry, dead-letter, and pipeline error handling.
- Add a health check for Logstash pipeline readiness.

Acceptance criteria:

- A generated request appears in Logstash with a request ID.
- A failed API or AI request is transformed into the agreed schema.
- Secrets are absent from the transformed event.
- Elasticsearch downtime does not crash application containers.
- Pipeline failures are visible to operators.

### DEVOPS-009 — Elasticsearch storage and indexing

**Status: Planned**  
**Priority: Major module**

Elasticsearch stores and indexes the transformed logs.

Tasks:

- Run Elasticsearch with a pinned compatible version.
- Persist data on a protected volume.
- Define index templates and mappings.
- Use data streams or time-based indices for logs.
- Define shard, replica, refresh, and disk-watermark settings for the target
  environment.
- Restrict the network so Elasticsearch is not publicly exposed.
- Configure authentication, TLS, and least-privilege users.
- Monitor cluster health, indexing failures, disk usage, and rejected writes.

Acceptance criteria:

- Logs can be searched by timestamp, service, level, route, status, and
  request ID.
- A failed submission or AI request can be investigated end to end.
- Elasticsearch data survives a container restart.
- The service refuses unsafe unauthenticated external access.

### DEVOPS-010 — Kibana dashboards and secure access

**Status: Planned**  
**Priority: Major module**

Kibana provides operator visualization and investigation views.

Required dashboards:

1. API errors by route and status.
2. Slow requests and latency percentiles.
3. AI request failures and provider latency.
4. Authentication and authorization failures.
5. Nginx traffic, redirects, and upstream errors.
6. Container restarts and operational events.

Security requirements:

- Put Kibana behind the reverse proxy.
- Require authentication and role-based access.
- Do not expose Elasticsearch directly to users.
- Use read-only viewer roles for normal team members.
- Protect saved searches from containing private payloads.
- Use TLS outside local development.

### DEVOPS-011 — Log retention and archiving

**Status: Planned**  
**Priority: Major module**

Define policy before enabling production-like ingestion:

| Data | Hot/searchable retention | Archive policy |
|---|---|---|
| Application errors | Short operational window | Keep only approved incident evidence |
| Access logs | Team-defined window | Compress and encrypt if required |
| Security events | Longer audit window | Restricted encrypted archive |
| Debug logs | Shortest window | Do not archive by default |

Tasks:

- Configure Index Lifecycle Management.
- Set rollover size and age limits.
- Configure deletion only through a reviewed policy.
- Archive selected logs to encrypted object storage when required.
- Test restore of an archived index.
- Alert on retention failures, disk watermarks, and ingestion lag.

## 6. Minor module — health, status, backups, and recovery

### DEVOPS-012 — Standard health checks and readiness

**Status: Partial**  
**Priority: Minor module**

Existing Compose health checks cover core containers, and Nginx provides a
liveness endpoint. Standardize the service contract:

| Endpoint | Meaning |
|---|---|
| `/health/live` | The process is running and can answer. |
| `/health/ready` | Required dependencies are available and traffic is safe. |
| `/health` | Compatibility endpoint for existing callers during migration. |

Rules:

- Liveness must not depend on optional services.
- Readiness must use bounded dependency timeouts.
- Health responses must not expose credentials, stack traces, or connection
  strings.
- Include service name and release version.
- Test healthy, degraded, timeout, and dependency-failure states.

### DEVOPS-013 — Internal status page

**Status: Planned**  
**Priority: Minor module**

Create an internal operational status page showing:

- Overall operational, degraded, or unavailable state.
- Frontend, backend, AI service, PostgreSQL, Redis, reverse proxy, Prometheus,
  Grafana, and ELK component status.
- Last successful check.
- Response latency.
- Current release.
- Active incident or maintenance notice.

The status page must not become a dependency for health checks. Detailed
diagnostics must be restricted to authorized operators.

Acceptance criteria:

- Simulated database, Redis, API, and monitoring failures appear clearly.
- The page distinguishes process liveness from traffic readiness.
- No secrets or raw stack traces are shown.

### DEVOPS-014 — Automated PostgreSQL backups

**Status: Planned**  
**Priority: Minor module**

Backup requirements:

- Automated daily logical backup with `pg_dump`.
- Additional physical or volume backup where supported.
- Encryption before leaving the host.
- Storage outside the database host.
- Separate least-privilege backup credentials.
- Daily, weekly, and monthly retention tiers.
- Backup age, size, completion, and failure metrics.
- Alert when the expected backup is missing.

Do not store backups in the Git repository or an unprotected Docker volume.

### DEVOPS-015 — Disaster recovery and restore demonstration

**Status: Planned**  
**Priority: Minor module**

Recovery procedure:

1. Declare the incident and protect the remaining evidence.
2. Select a verified restore point.
3. Provision a clean database instance or volume.
4. Restore the encrypted backup.
5. Apply the approved migrations.
6. Run data-integrity and application smoke checks.
7. Switch traffic gradually.
8. Verify metrics, logs, health, and critical product flows.
9. Record RPO, RTO, data loss, and follow-up actions.

Required evidence:

- A restore into an isolated environment.
- Verification of users, profiles, relationships, and critical records.
- A documented recovery command sequence.
- A successful application connection after restore.
- A restore-test date and commit/release identifier.

A backup that has never been restored is not evidence of recoverability.

## 7. Supporting DevOps milestones

### DEVOPS-016 — Secrets and infrastructure security

**Status: Planned**

- Keep `.env` and runtime data out of Git.
- Maintain `.env.example` with names and safe placeholder values only.
- Use environment-scoped secret storage in CI/CD.
- Rotate database, Redis, registry, Grafana, Kibana, and provider credentials.
- Avoid public database, Redis, Prometheus, Elasticsearch, and Grafana ports.
- Use least-privilege service accounts.
- Scan images and dependencies.
- Pin base images and review updates.
- Restrict host mounts and Docker socket access.
- Configure TLS, security headers, CORS, request limits, and WebSocket limits.

### DEVOPS-017 — Deployment and rollback

**Status: Planned**

Document deployment for each environment:

1. Review code, image, migration, and infrastructure changes.
2. Build and scan immutable images.
3. Deploy to staging.
4. Run health, smoke, metrics, and log checks.
5. Approve production-like deployment.
6. Deploy the release.
7. Observe the platform.
8. Announce success or execute rollback.

Rollback rules:

- Application rollback must not blindly reverse database migrations.
- Destructive schema changes require expand/migrate/contract sequencing.
- Keep the previous image and configuration available.
- Validate rollback with readiness and data-integrity checks.

### DEVOPS-018 — Reliability, capacity, and operational runbooks

**Status: Planned**

Define and measure:

- Expected concurrent users.
- API latency and error-rate targets.
- Database connection limits.
- Redis memory policy.
- Elasticsearch disk and retention limits.
- Prometheus/Grafana storage limits.
- Log volume and ingestion lag.
- CPU, memory, and restart behavior.

Create runbooks for:

- Service startup failure.
- Nginx 502/503.
- Database outage.
- Redis outage.
- Full disk.
- ELK ingestion failure.
- Prometheus target down.
- Grafana access failure.
- Missing backup.
- Database restore.
- Credential rotation.
- Deployment rollback.

Each runbook must include symptoms, safe checks, commands, expected output,
owner, recovery, data-loss warnings, and post-recovery verification.

## 8. Recommended implementation sequence

### Phase 1 — Stabilize the foundation

1. Validate both Compose files and remove stale paths.
2. Pin core image versions and add required-variable guards.
3. Finish reverse-proxy certificate mounting and route verification.
4. Standardize liveness/readiness endpoints.
5. Add CI syntax, build, test, and security checks.

### Phase 2 — Complete Prometheus and Grafana

1. Add application metrics.
2. Validate cAdvisor labels.
3. Add PostgreSQL and Redis exporters.
4. Correct and expand alert rules.
5. Add Alertmanager or the selected notification integration.
6. Add Grafana with persistent storage, custom dashboards, and secured access.
7. Test alerts and dashboard recovery.

### Phase 3 — Implement ELK

1. Standardize and redact structured logs.
2. Add a log shipper and Logstash pipeline.
3. Add Elasticsearch with authentication, persistence, mappings, and disk
   watermarks.
4. Add Kibana behind the reverse proxy with role-based access.
5. Add dashboards for errors, latency, security, AI, and proxy traffic.
6. Configure retention, rollover, archive, and restore policies.
7. Demonstrate investigation of a failed API or AI request by request ID.

### Phase 4 — Complete health, backup, and recovery

1. Build the internal status page.
2. Automate encrypted PostgreSQL backups.
3. Add backup freshness and failure alerts.
4. Restore backups in an isolated environment.
5. Document and rehearse disaster recovery.

### Phase 5 — Release operations

1. Build immutable image delivery.
2. Add staging deployment and smoke checks.
3. Add production-like deployment approval.
4. Document rollback and migration safety.
5. Complete capacity testing, security hardening, and runbooks.

## 9. Definition of DevOps done

Talentfit can claim the DevOps work only when:

- The containerized stack starts from a clean checkout.
- Nginx securely routes frontend, API, WebSocket, and health traffic.
- CI validates code, images, Compose, migrations, monitoring, and security.
- Prometheus collects meaningful application and infrastructure metrics.
- Grafana has custom, persistent, secured dashboards.
- Alerts are tested and delivered to an operator.
- Logstash collects and transforms structured logs.
- Elasticsearch stores searchable logs with retention and archive policies.
- Kibana supports secured investigation and dashboards.
- Health checks and the status page show liveness and readiness accurately.
- Automated backups exist and a restore has been demonstrated.
- Disaster recovery and rollback runbooks are usable by another team member.
- Secrets and private runtime data are absent from source control.

## 10. Evidence checklist

For every milestone, record:

- Owner and reviewer.
- Pull request and commit SHA.
- Environment and configuration used.
- Exact verification command.
- Expected and actual result.
- Dashboard, alert, log query, screenshot, or restore evidence.
- Known limitations and follow-up work.
- Latest verification date.

This roadmap is a plan and evidence map. A configuration file by itself is not
proof that a DevOps module is complete.

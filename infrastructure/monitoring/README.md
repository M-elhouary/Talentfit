# TalentFit monitoring

Prometheus scrapes the backend and infrastructure exporters. The React SPA
cannot be scraped, so its telemetry is pushed to the backend and re-exposed as
`frontend_*` metrics on the backend's `/metrics` endpoint. The AI service
exposes a metrics endpoint, but it does not currently have a scrape job in the
Prometheus configuration.

Start the whole stack with `make dev-up` or `make prod-up` (see the root
`Makefile`). Prometheus is on port `9090`, Alertmanager on `9093`, Grafana on
`http://127.0.0.1:3001`.

## Metrics

### Backend (`backend:3000/metrics`)

| Metric | Type | Labels | Purpose |
| --- | --- | --- | --- |
| `http_requests_total` | counter | `method`, `route`, `status` | Request rate and error breakdown |
| `http_request_duration_seconds` | histogram | `method`, `route`, `status` | Request latency (p95/p99) |
| `backend_ready` | gauge | – | Overall dependency readiness |
| `backend_dependency_ready` | gauge | `dependency` | PostgreSQL / Redis readiness |
| `frontend_events_total` | counter | `event`, `route` | Frontend page views, JS errors, API errors |
| `frontend_web_vital_seconds` | histogram | `metric`, `route` | LCP, INP, FCP, TTFB |
| `frontend_web_vital_score` | histogram | `metric`, `route` | CLS |
| `frontend_last_event_timestamp_seconds` | gauge | `event` | Freshness of frontend telemetry |
| `backend_*` / `process_*` | – | – | Node.js runtime metrics from `prom-client` |

Readiness is refreshed every 30 seconds and whenever `/health/ready` is
requested. `route` labels come from the matched Express route, so IDs and
query strings never enter the label set.

### AI service (`ai-service:8000/metrics`)

| Metric | Type | Labels | Purpose |
| --- | --- | --- | --- |
| `ai_requests_total` | counter | `method`, `path`, `status` | HTTP request rate and 5xx rate |
| `ai_request_duration_seconds` | histogram | `path` | Overall request latency |
| `ai_generations_total` | counter | `model` | Generation count |
| `ai_generation_duration_seconds` | histogram | `status` | Generation latency |
| `ai_generation_failures_total` | counter | `reason` | `configuration` / `provider` failures |
| `ai_openrouter_configured` | gauge | – | Whether an API key is configured |
| `process_*`, `python_*` | – | – | Python runtime metrics |

### Frontend

`src/services/monitoring.ts` records page views, JavaScript errors, failed
`/api` calls, and Web Vitals (LCP, INP, FCP, TTFB, CLS). Events are batched and
sent to `POST /api/v1/metrics/frontend`, which validates and rate-limits them
before updating the Prometheus metrics above. Unknown routes are collapsed to
`other` to keep cardinality bounded.

## Grafana dashboards

Dashboards are provisioned from `grafana/dashboards/` into the **TalentFit**
folder and use the provisioned Prometheus datasource (`uid: prometheus`).

| Dashboard | File | Content |
| --- | --- | --- |
| TalentFit - Backend | `backend.json` | Request rate, 5xx rate, p95 latency, readiness, Node.js runtime |
| TalentFit - AI Service | `ai-service.json` | HTTP/generation rate, failures, generation latency, provider config |
| TalentFit - Frontend Experience | `frontend.json` | Page views, JS/API errors, LCP, CLS, telemetry freshness |
| TalentFit - Containers | `containers.json` | CPU, memory, restarts, network errors from cAdvisor |
| TalentFit - PostgreSQL | `postgress.json` | Exporter health, connections, transactions, database size |
| TalentFit - Redis | `redis.json` | Exporter health, clients, memory, keyspace, evictions |
| TalentFit - Host Monitoring | `host-monitoring.json` | CPU, load, memory, disk, network from node-exporter |

## Alert rules

Rules live in `infrastructure/monitoring/prometheus/rules/` and are mounted as
a directory, so adding a new `*.yml` file automatically loads on reload.
Alerts are routed to Discord by Alertmanager and carry `severity`, `layer`,
and `service` labels.

| File | Alerts |
| --- | --- |
| `backend-alerts.yml` | BackendDown, BackendNotReady, BackendDependencyNotReady, BackendHighErrorRate, BackendCriticalErrorRate, BackendHighLatencyP95, BackendHighLatencyP99 |
| `ai-alerts.yml` | AIServiceDown, AIProviderMisconfigured, AIHighGenerationFailureRate, AICriticalGenerationFailureRate, AIHighHTTPErrorRate, AIHighGenerationLatencyP95 |
| `frontend-alerts.yml` | FrontendHighJavaScriptErrorRate, FrontendHighApiErrorRate, FrontendSlowPageLoads, FrontendHighLayoutShift, FrontendTelemetryStale |
| `host-alerts.yml` | HostHighCpuUsage, HostOutOfMemory, HostLowDiskSpace |
| `cadvisor-alerts.yml` | ContainerDown, ContainerOOMKilled, ContainerCrashLoop, ContainerHighCPUThrottling, ContainerCPUUsageHigh, ContainerHighMemoryUsage, ContainerMemoryCritical, ContainerNetworkErrors, ContainerFilesystemInodeExhaustion |

### BackendDown

Prometheus cannot scrape `backend:3000/metrics`. Check the container status,
`docker compose logs backend`, and the health endpoints `/health/live` and
`/health/ready`.

### BackendNotReady

`backend_ready` has been `0` for two minutes. Inspect
`backend_dependency_ready` to see whether PostgreSQL or Redis is the cause,
then check the corresponding exporter alerts.

### BackendDependencyNotReady

The backend's periodic readiness check cannot reach the dependency named in
`{{ $labels.dependency }}`. Verify connectivity, credentials, and the
database/Redis containers.

### BackendHighErrorRate

The share of 5xx responses exceeded 5% for five minutes. Use
`http_requests_total{status=~"5.."}` grouped by `route` to find the failing
endpoint, and correlate with `backend_dependency_ready` and recent deploys.

### BackendCriticalErrorRate

The share of 5xx responses exceeded 20% for two minutes. Use the same queries
as `BackendHighErrorRate` and escalate immediately.

### BackendHighLatencyP95

p95 latency exceeded 1s for five minutes. Compare
`http_request_duration_seconds_bucket` per route with host and container
CPU/memory panels before scaling or investigating slow queries.

### BackendHighLatencyP99

p99 latency exceeded 2.5s for five minutes. This usually indicates a small
number of very slow requests; check slow queries and upstream calls.

### AIServiceDown

Prometheus cannot scrape `ai-service:8000/metrics`. Check the container and
its `/health` endpoint.

### AIProviderMisconfigured

A generation failed because `OPENROUTER_API_KEY` is missing or invalid. Check
the AI service environment and restart it after correcting the secret.

### AIHighGenerationFailureRate

More than 10% of generations failed for five minutes. Group
`ai_generation_failures_total` by `reason` to distinguish configuration from
provider errors.

### AICriticalGenerationFailureRate

More than 50% of generations failed for two minutes. Check OpenRouter status
and the AI service configuration.

### AIHighHTTPErrorRate

More than 10% of AI service HTTP requests returned 5xx. Check the generation
failure alerts and upstream OpenRouter availability.

### AIHighGenerationLatencyP95

Successful generations are taking longer than 10s at p95. Check the upstream
provider and reduce prompt size or concurrency if needed.

### FrontendHighJavaScriptErrorRate

`js_error` events exceed 5% of page views for a route. Check the browser
console and recent frontend deploys.

### FrontendHighApiErrorRate

`api_error` events exceed 10% of page views for a route. Correlate with the
backend 5xx alerts.

### FrontendSlowPageLoads

p75 Largest Contentful Paint exceeds 2.5s for ten minutes. Check bundle size,
network latency, and backend response times.

### FrontendHighLayoutShift

p75 Cumulative Layout Shift exceeds 0.25 for ten minutes. Check images, fonts,
and dynamic content sizing on the affected route.

### FrontendTelemetryStale

No page-view telemetry has reached the backend for four hours. This can mean
the frontend is down **or** that there was simply no user traffic; check the
frontend container before escalating.

## Validation

```bash
promtool check config infrastructure/monitoring/prometheus/prometheus-conf.yml
promtool check rules infrastructure/monitoring/prometheus/rules/*.yml
docker compose --env-file .env -f infrastructure/monitoring/compose.monitoring.yml config
```

After changing rules or scrape configuration, reload Prometheus with
`curl -X POST http://localhost:9090/-/reload` (or restart the container).

## Current configuration inventory

This section describes the monitoring files in the repository. It is not a
live container-health report; use `make dev-ps` or `make prod-ps` to check the
running stack.

### Stack and Prometheus

| File | Purpose and current status |
| --- | --- |
| `compose.monitoring.yml` | Defines Prometheus, Grafana, cAdvisor, Node Exporter, PostgreSQL and Redis exporters, and Alertmanager, along with their ports, networks, volumes, and secret mount. |
| `prometheus/prometheus-conf.yml` | Scrapes Prometheus, cAdvisor, Node Exporter, PostgreSQL exporter, Redis exporter, and the backend every 15 seconds. There is currently no AI-service scrape target. |
| `prometheus/alertmanager.yml` | Routes notifications to Discord and sends resolved notifications. |
| `prometheus/secrets/discord_webhook_url.txt` | Secret file mounted into Alertmanager for Discord notifications. Do not put its contents in documentation or logs. |

### Alert rules

| File | Purpose and current status |
| --- | --- |
| `prometheus/rules/host-alerts.yml` | Populated with host CPU, memory, and disk-space alerts. |
| `prometheus/rules/cadvisor-alerts.yml` | Populated with container availability, OOM, restart, CPU, memory, network, and inode alerts. |
| `prometheus/rules/backend-alerts.yml` | Currently empty; the backend alerts listed earlier in this README are intended rules, not active rules from this file. |
| `prometheus/rules/ai-alerts.yml` | Currently empty; no AI alert rules are configured in this file. |
| `prometheus/rules/frontend-alerts.yml` | Currently empty; no frontend alert rules are configured in this file. |
| `prometheus/rules/db-alerts.yml` | Currently empty; no database alert rules are configured in this file. |
| `prometheus/rules/redis-alerts.yml` | Currently empty; no Redis alert rules are configured in this file. |

### Grafana

| File | Purpose and current status |
| --- | --- |
| `grafana/grafana.ini` | Grafana server, security, logging, and analytics settings. The `[user]` section should be `[users]` for `allow_sign_up` and `auto_assign_org_role`; `disable_gravatr` also appears to be a misspelling. |
| `grafana/provisioning/datasources/prometheus.yml` | Provisions Prometheus as Grafana's default datasource at `http://prometheus:9090`. |
| `grafana/provisioning/dashboards/dashboards.yml` | Configures Grafana to load dashboard files from `/var/lib/grafana/dashboards` into the TalentFit folder. |
| `grafana/dashboards/backend.json` | Dashboard file currently empty. |
| `grafana/dashboards/ai-service.json` | Dashboard file currently empty. |
| `grafana/dashboards/frontend.json` | Dashboard file currently empty. |
| `grafana/dashboards/containers.json` | Dashboard file currently empty. |
| `grafana/dashboards/postgress.json` | Dashboard file currently empty. |
| `grafana/dashboards/redis.json` | Dashboard file currently empty. |
| `grafana/dashboards/host-monitoring.json` | Dashboard file currently empty. |

The dashboard table above describes the intended dashboards. The JSON files
listed here currently contain no dashboard definitions, so they need to be
populated before those dashboards can appear in Grafana.

# TalentFit monitoring

Run `make prod-up` from the repository root with the application environment files,
`GRAFANA_ADMIN_PASSWORD` in the root .env and the Discord webhook URL in
`infrastructure/monitoring/prometheus/secrets/discord_webhook_url.txt`.
Keep credentials out of version control.

Open [Grafana](http://127.0.0.1:3001) to see the dashboards.
The dashboards in the TalentFit folder show the last hour and refresh every 30 seconds.

| Dashboard | Purpose |
| --- | --- |
| TalentFit Overview | Home dashboard (opens by default): every service UP/DOWN, currently firing alerts, request/5xx/error-%/p95 by layer, top error routes, homepage uptime. Consolidates the former Infrastructure + Website dashboards, which duplicated each other |
| Frontend | Nginx health, active connections, requests, 5xx/4xx responses, p95 latency, 404 rate |
| Backend | Liveness, readiness, requests, 5xx/4xx error rates, p95 upstream latency |
| AI / LLM | AI service, gateway and Ollama health, request/error rates, p95 response time, probe latency, upstream duration heatmap |
| Database Performance | DB up, connection usage %, cache hit ratio, active connections, transactions, rollbacks, blocks hit/read, dead tuples, idle-in-transaction sessions, XID wraparound age |
| Redis | Availability, clients, keys, commands, memory, cache hit ratio, evicted keys |
| Containers | cAdvisor availability, recent container count, total/per-container CPU cores, working memory and memory % of limit by container |
| Host | Exporter availability, uptime, root disk, CPU and memory usage |

## What to monitor on each service

### Frontend (nginx + React)
- **Up / down** — nginx stub_status and `/health/live` probe
- **Homepage** — `/health/page` checks the React root is present
- **Requests & errors** — 4xx/5xx from nginx access logs (missing assets, broken builds)
- **Latency** — p95 total request time for static file delivery

### Backend (Node.js / Express + Postgres + Redis + WebSocket)
- **Up / down** — `/health/live` probe
- **Ready** — `/health/ready` probes Postgres and Redis (503 means a dependency is down)
- **Requests & errors** — 5xx and 4xx rates by route, p95 upstream time (excludes nginx overhead)
- **Probe latency** — how slow the health checks themselves are
- **Dependencies** — Postgres and Redis readiness

### AI service (Python / FastAPI + Ollama + OpenRouter)
- **Up / down** — `/health` probe
- **Errors** — 5xx on `/v1/ask` (OpenRouter provider issues, embedding failures)
- **Latency** — p95 upstream time (model inference is slow by design; alert above 15s)
- **Gateway** — ai-gateway health and 5xx on `/v1/*`

### Ollama (local LLM)
- **Up / down** — Prometheus scrape of `ollama:11434` (and `/api/tags` probe)
- **Model availability** — `/api/tags` returns 200 when responsive

### PostgreSQL
- **Up** — `pg_up` and exporter reachability
- **Connections** — active connections vs `max_connections` (pool exhaustion risk)
- **Cache hit ratio** — below 90% means queries hit disk
- **Dead tuples** — autovacuum may not be keeping up
- **Idle-in-transaction sessions** — can block vacuum and cause bloat
- **Transaction ID wraparound** — long-running transactions block autovacuum

### Redis
- **Up** — exporter and Redis reachability
- **Memory** — used vs `maxmemory` (eviction risk above 90%)
- **Evictions** — keys being dropped under memory pressure
- **Hit ratio** — below 80% means the cache is ineffective
- **Blocked clients** — stuck connections from slow Lua/blocking commands

### Containers (cAdvisor)
- **Down** — container stopped reporting
- **OOM killed** — container exceeded memory limit
- **Crash loop** — more than 5 restarts in 15 minutes
- **CPU throttling** — CFS throttling above 25%
- **Memory** — working set above 85% (warning) / 95% (critical)
- **Network errors** — real transmission failures (drops are benign)
- **Inode exhaustion** — too many small files

### Host (node-exporter)
- **CPU** — above 85% for 5 minutes
- **Memory** — above 90% for 2 minutes
- **Disk** — root filesystem below 15% available
- **Inodes** — below 10% available
- **Network errors** — receive/transmit errors on non-loopback interfaces

## Alerts

Alerts fire through Alertmanager and are routed to Discord. Severity labels:
- **critical** — service or dependency is down, immediate action needed
- **warning** — degraded performance, investigate soon

Key alerts: `BackendDown`, `BackendNotReady`, `BackendHighErrorRate`, `BackendHighLatency`,
`AiServiceDown`, `AiGatewayDown`, `OllamaDown`, `AiHighErrorRate`, `AiHighLatency`,
`FrontendDown`, `HomepageUnavailable`, `PostgresDown`, `PostgresHighConnectionUsage`,
`PostgresLowCacheHitRatio`, `PostgresHighXidAge`, `PostgresHighDeadTuples`,
`PostgresLongRunningTransactions`, `RedisDown`, `RedisHighMemoryUsage`, `RedisHighEviction`,
`ContainerDown`, `ContainerOOMKilled`, `ContainerCrashLoop`, `ContainerHighMemoryUsage`,
`HostOutOfMemory`, `HostLowDiskSpace`, `MonitoringTargetDown`, `DiscordDeliveryFailed`.

Every panel has a self-explaining title and a description (hover the ⓘ on the panel)
stating what it measures, its unit, and the alert threshold it relates to. Dashboards
use raw PromQL against exporter metrics — no recording rules are required.
Start with **TalentFit Overview** (the Grafana home page) to see the health of every service at once.
If a service is down, open its dedicated dashboard. For API failures, check PostgreSQL
and Redis first, then open Backend. For rising 5xx errors, use the routes panel to
narrow the search. A p95 of 1 second means about 95% of requests finished within 1 second.

Prometheus scrapes every 15 seconds and retains 15 days of data. Check
[targets](http://127.0.0.1:9090/targets) and [rules](http://127.0.0.1:9090/alerts).
Verify that `pg_up` and `redis_up` both equal 1. The PostgreSQL exporter uses
the database container's POSTGRES_DB, POSTGRES_USER and POSTGRES_PASSWORD
from apps/backend/.env on the shared Docker network.

The stack exporter probes services and receives Nginx JSON access logs over
UDP 5140. AI traffic includes requests through the internal Nginx listener
on port 8082. Direct gateway calls bypass that listener. Idle services can
show zero requests and no p95 value. Reload Nginx after replacing the stack
exporter so it resolves the current container address.

[Alertmanager](http://127.0.0.1:9093) routes alerts to Discord. If outbound
HTTPS requires a proxy, set ALERTMANAGER_HTTPS_PROXY in the root .env and
recreate Alertmanager. DiscordDeliveryFailed stays local to avoid recursively
sending notifications about Discord failures. Inspect the Alertmanager
metrics endpoint for alertmanager_notifications_failed_total.

From this directory validate changes with the following commands.

```sh
promtool check config prometheus/prometheus-conf.yml
promtool test rules prometheus/tests/alerts.yml
amtool check-config prometheus/alertmanager.yml
```

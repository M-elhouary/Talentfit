# TalentFit monitoring

Run `make prod-up` from the repository root with the application environment files,
`GRAFANA_ADMIN_PASSWORD` in the root .env and the Discord webhook URL in
`infrastructure/monitoring/prometheus/secrets/discord_webhook_url.txt`.
Keep credentials out of version control.

Open [Grafana](http://127.0.0.1:3001) to see **Website overview**.
The eight dashboards in the TalentFit folder show the last hour and refresh every 30 seconds.

| Dashboard | Signals |
| --- | --- |
| Website overview | Homepage uptime, API readiness, dependencies, traffic, slow responses, errors by route and firing alerts |
| Frontend | Nginx health, active connections, requests, 5xx responses and p95 latency |
| Backend | Health, readiness, requests, 5xx responses and p95 latency |
| AI service | Service and gateway health, requests, 5xx responses and p95 latency |
| PostgreSQL | Database availability, connections, limit, transactions and rollbacks |
| Redis | Availability, clients, keys, commands and memory |
| Containers | cAdvisor availability, recent container count, CPU cores and working memory by container |
| Host | Exporter availability, uptime, root disk, CPU and memory usage |

Start with **App metrics**. If it is down, check the stack exporter before
interpreting traffic. For API failures, check PostgreSQL and Redis, then open
Backend. For rising 5xx errors, use the routes panel to narrow the search.
A p95 of 1 second means about 95% of requests finished within 1 second.

The homepage probe checks the deployed index.html for the React root over
internal HTTP. Uptime covers available samples over 24 hours. Public DNS,
TLS and browser rendering are outside this check. If Nginx stays live but
the entry page fails for a minute, HomepageUnavailable fires.
When upgrading, rebuild frontend and stack-exporter together with `make prod-up`
and restart Grafana and Prometheus to load the home setting and alert rules.

Prometheus scrapes every 15 seconds and retains 15 days of data. Check
[targets](http://127.0.0.1:9090/targets) and [rules](http://127.0.0.1:9090/alerts).
Verify that pg_up and redis_up both equal 1. The PostgreSQL exporter uses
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

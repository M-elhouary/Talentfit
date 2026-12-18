---
title: Monitoring & Observability
topic: monitoring-observability
role: devops
license_note: Original engineering handbook material.
---

# Monitoring & Observability — A Complete Guide

> **Author's note:** This document is a self-contained reference on monitoring and observability for DevOps engineers, SREs, and platform engineers. It covers the three pillars (metrics, logs, traces), SLIs/SLOs/error budgets, alerting, dashboards, distributed tracing, OpenTelemetry, black-box vs white-box monitoring, alert fatigue, incident response, SRE practices, and production observability. It assumes familiarity with backend services, Linux, and cloud concepts but goes deep enough to be useful for designing, instrumenting, and operating observable production systems. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Observability](#1-introduction-to-observability)
2. [Monitoring vs Observability](#2-monitoring-vs-observability)
3. [The Three Pillars: Metrics, Logs, Traces](#3-the-three-pillars-metrics-logs-traces)
4. [Service Level Indicators (SLIs)](#4-service-level-indicators-slis)
5. [Service Level Objectives (SLOs)](#5-service-level-objectives-slos)
6. [Error Budgets](#6-error-budgets)
7. [Alerting](#7-alerting)
8. [Dashboards](#8-dashboards)
9. [Distributed Tracing](#9-distributed-tracing)
10. [OpenTelemetry](#10-opentelemetry)
11. [Black-box vs White-box Monitoring](#11-black-box-vs-white-box-monitoring)
12. [Infrastructure Monitoring](#12-infrastructure-monitoring)
13. [Application Performance Monitoring (APM)](#13-application-performance-monitoring-apm)
14. [Log Management](#14-log-management)
15. [Incident Response and On-Call](#15-incident-response-and-on-call)
16. [Alert Fatigue and Tuning](#16-alert-fatigue-and-tuning)
17. [Observability Anti-Patterns](#17-observability-anti-patterns)
18. [SRE Practices](#18-sre-practices)
19. [Practical Examples](#19-practical-examples)
20. [Questions & Answers](#20-questions--answers)
21. [Glossary](#21-glossary)
22. [Further Reading](#22-further-reading)

---

## 1. Introduction to Observability

**Observability** is the ability to understand the internal state of a system from the data it produces externally. A system is observable if you can answer "Why is this happening?" without deploying new code.

```
User request → API Gateway → Service A → Service B → Database
                              │              │
                              ▼              ▼
                         (logs)        (traces, metrics)
```

### Why observability matters

Modern systems are distributed (microservices, queues, managed services). Failures are complex and cascading. You cannot predict every failure mode, so you must instrument systems to explore unknown unknowns at runtime.

### The output of observability

- **Logs:** discrete events (what happened, when).
- **Metrics:** numeric aggregates over time (how often, how long).
- **Traces:** causal paths through services (which service, how long each step).

---

## 2. Monitoring vs Observability

| Aspect | Monitoring | Observability |
|--------|-----------|---------------|
| Question | "Is the system up?" | "Why is it behaving this way?" |
| Data | Predefined dashboards, alerts | Arbitrary queries over telemetry |
| Approach | Know what can break | Explore what did break |
| Output | Alerts (threshold breached) | Insights (trace, log, metric correlation) |
| Example | CPU > 90% → page | Trace shows Service B slow → DB lock |

> Monitoring is a subset of observability. Observability includes monitoring plus the ability to investigate novel issues through rich telemetry.

### Black-box vs white-box monitoring

| | Black-box | White-box |
|---|-----------|-----------|
| Perspective | External user (uptime, response time) | Internal (CPU, queue length, GC) |
| Tool | Synthetic probes, ping | Instrumentation, exporters |
| Use | SLA measurement, uptime | Root cause, capacity planning |

---

## 3. The Three Pillars: Metrics, Logs, Traces

### Metrics

Numeric values aggregated over time, identified by name and labels.

```
http_requests_total{method="POST", path="/v1/orders", status="201"} 142
http_request_duration_seconds_bucket{le="0.5"} 120
```

### Logs

Immutable, timestamped records of discrete events.

```json
{"timestamp":"2024-01-15T10:30:01Z","level":"info","service":"order","request_id":"abc-123","user_id":42,"order_id":101,"event":"order_created"}
{"timestamp":"2024-01-15T10:30:02Z","level":"error","service":"payment","request_id":"abc-123","card_last4":"1234","decline_code":"insufficient_funds","event":"payment_declined"}
```

### Traces

A directed acyclic graph of spans representing the lifecycle of a request across services.

```
Trace: req-abc-123
├── Span: API Gateway (50ms)
│   └── Span: Service A (120ms)
│       └── Span: Service B (300ms) ← slow
│           └── Span: DB query (280ms)
└── Span: Response (3ms)
```

| Pillar | Best answers | Weaknesses |
|--------|--------------|------------|
| **Logs** | What happened? (events, errors, audit) | High volume, hard to query at scale |
| **Metrics** | How often? How fast? Trends? Alerts | Loses individual context; pre-aggregated |
| **Traces** | Where did time go? Which service caused latency? | Instrumentation overhead; sampling needed |

> **Rule:** Use all three. Logs for events, metrics for alerting and trends, traces for distributed request flows.

---

## 4. Service Level Indicators (SLIs)

An **SLI** is a quantitative measure of some aspect of service level.

```
SLI = (good events) / (valid events) × 100%
```

### Common SLIs

| SLI | Example | Good target |
|-----|---------|-------------|
| **Availability** | Successful requests / total requests | 99.9% |
| **Latency** | % of requests under 200ms | 95% |
| **Freshness** | Data no older than N minutes | 99% |
| **Correctness** | Requests returning correct results | 99.99% |
| **Throughput** | Requests per second | Based on capacity |
| **Durability** | Data not lost over time | 99.999999999% |

### SLI examples

```
Availability SLI:
  Good events = HTTP 2xx responses
  Valid events = All HTTP requests
  SLI = (2xx count) / (total count) × 100%

Latency SLI:
  Good events = requests with duration < 200ms
  Valid events = all requests
  SLI = (fast requests) / (total requests) × 100%
```

### Characteristics of good SLIs

- **Meaningful:** Correlates with user happiness.
- **Measurable:** Can be computed from available telemetry.
- **Actionable:** Team can do something about it.
- **Simple:** Easy to understand and explain.

---

## 5. Service Level Objectives (SLOs)

An **SLO** is a target value for an SLI over a time window.

| SLI | SLO example | Window |
|-----|-------------|--------|
| Availability | 99.9% of requests succeed | 30 days |
| Latency | 95% of requests < 200ms | 30 days |
| Freshness | 99% of dashboard data < 5 min old | 7 days |

### Choosing SLO targets

| Factor | Consideration |
|--------|-------------|
| User expectations | What do users actually need? |
| Competitive benchmarks | What do competitors offer? |
| Cost | Higher SLOs cost more to achieve |
| Current performance | Where are you today? |
| Team capacity | Can you operationally support it? |

> **Rule:** Set SLOs based on user happiness, not on what you can easily achieve. An SLO of 100% is usually wrong because it leaves no room for innovation and change.

### SLO documentation

```markdown
# Order Service SLOs

| SLI | SLO | Window | Measurement |
|-----|-----|--------|-------------|
| Availability | 99.9% | 30 days | % of requests returning 2xx |
| Latency (p95) | < 200ms | 30 days | % of requests under 200ms |
| Freshness | 99% < 5 min | 7 days | % of dashboard data < 5 min old |

Owner: platform-team
On-call: platform-oncall@company.com
Dashboard: https://grafana.company.com/d/order-service
Alerts: https://alertmanager.company.com/#/alerts?filter=order-service
```

---

## 6. Error Budgets

**Error budget** = 100% − SLO.

| SLO | Error budget | Meaning |
|-----|-------------|---------|
| 99.9% | 0.1% | ~43 minutes of downtime per 30 days |
| 99.99% | 0.01% | ~4.3 minutes per 30 days |
| 99.999% | 0.001% | ~26 seconds per 30 days |

### Error budget policy

| State | Action |
|-------|--------|
| Budget remaining | Ship features freely |
| Budget exhausted | Freeze features; focus on reliability |
| Budget approaching threshold | Slow rollouts, extra testing, canary deployments |

### Error budget burn rate

| Burn rate | Time to exhaust budget | Action |
|-----------|----------------------|--------|
| 14.4× | 1 hour | Page immediately |
| 1.44× | 1 day | Page during business hours |
| 0.144× | 10 days | Ticket |

### Example (30-day window, 99.9% SLO)

- Budget = 0.1% bad events = 43.2 minutes.
- 14.4× burn = 43.2 min / 1 hr → page immediately.
- Alert on burn rate, not just raw error rate. A 5% error rate for 1 minute may be fine; 0.5% for 10 hours may exhaust the budget.

---

## 7. Alerting

### Alert types

| Type | Trigger | Example |
|------|---------|---------|
| **Threshold** | Metric crosses static value | CPU > 90% for 5 min |
| **Anomaly** | Deviation from baseline | Error rate 3× normal |
| **SLO burn rate** | Error budget consumed too fast | 14.4x burn in 1 hour |
| **Absence** | Expected metric missing | No heartbeats for 10 min |

### Alert severity

| Severity | Response |
|----------|----------|
| **Critical** | Page immediately (service down, data loss) |
| **Warning** | Ticket during business hours |
| **Info** | Dashboard only, no action |

### Alert best practices

- Alert on **symptoms**, not causes (high latency, not "CPU high" — CPU may be a symptom, not the user-facing problem).
- Include **runbooks**: what to check, who to contact, common fixes.
- Avoid **alert fatigue**: too many alerts → ignored alerts.
- **Test alerts** (fire a test alert, verify it pages).
- Use **alert grouping** to avoid storms.

### Example alert (Prometheus/Alertruler)

```yaml
groups:
  - name: api
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) / rate(http_requests_total[5m]) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High API error rate"
          runbook: "https://wiki.company.com/runbooks/high-error-rate"
          dashboard: "https://grafana.company.com/d/api"
```

### Alert severity routing

| Severity | Channel | Response time |
|----------|---------|---------------|
| Critical | PagerDuty / phone | < 15 min |
| Warning | Slack / email | < 4 business hours |
| Info | Dashboard only | N/A |

---

## 8. Dashboards

### Dashboard types

| Type | Audience | Content |
|------|----------|---------|
| **Executive** | Leadership | Uptime, SLO compliance, incident count |
| **Service** | Service team | Latency, error rate, throughput, saturation (USE method) |
| **Incident** | On-call | Current alerts, recent deploys, dependent services |
| **Database** | DBA/SRE | Query latency, connections, replication lag |

### USE method (for infrastructure)

| Metric | Meaning |
|--------|---------|
| **Utilization** | % of resource used (CPU, memory) |
| **Saturation** | Degree resources have extra work queued |
| **Errors** | Count of errors (timeouts, retries, OOM) |

### RED method (for services)

| Metric | Meaning |
|--------|---------|
| **Rate** | Requests per second |
| **Errors** | Failed requests per second |
| **Duration** | Request latency percentiles |

### Dashboard design

- Fewest panels that answer the question.
- Consistent time ranges and time zones.
- Annotate deploys and config changes.
- Link to runbooks from panels.

### Example dashboard panels

```
Row 1: RED metrics (Rate, Errors, Duration)
Row 2: USE metrics for infrastructure (CPU, memory, disk, network)
Row 3: Business metrics (orders per minute, checkout conversion)
Row 4: Dependent services (database latency, cache hit rate)
Row 5: Recent deploys and config changes (annotations)
```

---

## 9. Distributed Tracing

Distributed tracing follows a request as it crosses service boundaries.

### Concepts

| Concept | Meaning |
|---------|---------|
| **Trace** | End-to-end journey of a request (identified by trace ID) |
| **Span** | Named operation within a service (start time, duration, attributes) |
| **Span context** | Trace ID + span ID propagated across services |
| **Parent-child** | Spans form a tree; root span is the entry point |

### Context propagation

```
Service A: trace_id=abc, span_id=span-1
  → HTTP header: traceparent: 00-abc-123-01
Service B: reads traceparent → trace_id=abc, parent_span_id=span-1, span_id=span-2
```

### W3C trace context

```
traceparent: 00-<trace-id>-<parent-span-id>-<trace-flags>
tracestate: vendor-specific
```

### Trace example

```
Trace ID: 4bf92f3577b34da6a3ce929d0e0e4736
Span: api-gateway  →  service-a  →  service-b  →  database
  50ms          120ms          300ms          280ms ← bottleneck
```

### When tracing helps

- Finding which service is slow in a fan-out.
- Identifying retry storms.
- Visualizing service dependencies.
- Debugging errors across service boundaries.

---

## 10. OpenTelemetry

**OpenTelemetry (OTel)** is the open-source standard for instrumentation (APIs, SDKs, collectors) for traces, metrics, and logs.

### Architecture

```
Application ──► OTel SDK ──► OTel Collector ──► Backend (Prometheus, Jaeger, Tempo, Honeycomb)
         (auto or manual instrumentation)   (processing, export, sampling)
```

### Auto vs. manual instrumentation

| | Auto | Manual |
|---|------|--------|
| Effort | Low (agent/library) | Higher (code changes) |
| Coverage | Broad (frameworks, DB clients) | Targeted (business logic) |
| Custom attributes | Limited | Full control |

### Example: manual tracing (Python)

```python
from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor

provider = TracerProvider()
processor = BatchSpanProcessor(OTLPSpanExporter(endpoint="http://collector:4317"))
provider.add_span_processor(processor)
trace.set_tracer_provider(provider)

tracer = trace.get_tracer(__name__)

with tracer.start_as_current_span("process_order") as span:
    span.set_attribute("order_id", 101)
    span.set_attribute("user_id", 42)
    # do work...
    with tracer.start_as_current_span("call_payment_service") as child:
        # ...
        pass
```

> **Best practice:** Auto-instrument frameworks and libraries; add manual spans for business logic and external calls.

---

## 11. Black-box vs White-box Monitoring

| Aspect | Black-box | White-box |
|--------|-----------|-----------|
| Perspective | External user (uptime, response time) | Internal (CPU, queue length, GC) |
| Tool | Synthetic probes, ping | Instrumentation, exporters |
| Use | SLA measurement, uptime | Root cause, capacity planning |

### Synthetic monitoring example

```bash
# Synthetic probe every 5 minutes
curl -s -o /dev/null -w "%{http_code} %{time_total}\n" https://api.example.com/health
```

### Black-box probing with Prometheus blackbox exporter

```yaml
# prometheus.yml
scrape_configs:
  - job_name: blackbox
    metrics_path: /probe
    params:
      module: [http_2xx]
    static_configs:
      - targets:
          - https://api.example.com/health
    relabel_configs:
      - source_labels: [__address__]
        target_label: __param_target
      - source_labels: [__param_target]
        target_label: instance
      - target_label: __address__
        replacement: blackbox-exporter:9115
```

---

## 12. Infrastructure Monitoring

### Infrastructure metrics

| Metric | Why it matters |
|--------|----------------|
| CPU utilization | CPU pressure |
| Memory usage | Memory pressure, OOM risk |
| Disk utilization | Disk full risk |
| Disk I/O | I/O bottleneck |
| Network throughput | Network saturation |
| Network errors | Network issues |
| Connections | Connection pool exhaustion |

### Node exporter (Prometheus)

```yaml
# prometheus.yml
scrape_configs:
  - job_name: node
    static_configs:
      - targets: ['node1:9100', 'node2:9100']
```

### Key infrastructure alerts

| Alert | Condition | Severity |
|-------|-----------|----------|
| High CPU | CPU > 90% for 10 min | Warning |
| High memory | Memory > 90% for 10 min | Warning |
| Disk full | Disk > 85% for 5 min | Critical |
| OOMKilled | Container OOM killed | Critical |
| Replication lag | Replica lag > 5 min | Critical |

---

## 13. Application Performance Monitoring (APM)

### APM capabilities

| Capability | Description |
|------------|-------------|
| **Automatic instrumentation** | Instrument code without code changes |
| **Distributed tracing** | Trace requests across services |
| **Error tracking** | Capture and group exceptions |
| **Database query profiling** | Identify slow queries |
| **Code-level profiling** | Identify hot methods |

### APM tools

| Tool | Type |
|------|------|
| **Datadog APM** | Commercial SaaS |
| **New Relic APM** | Commercial SaaS |
| **Dynatrace** | Commercial SaaS |
| **Elastic APM** | Open source / SaaS |
| **OpenTelemetry + Jaeger/Tempo** | Open source |

### Example: tracing a slow request

```
Trace ID: abc-123
Span: api-gateway → auth-service → order-service → database
  50ms          80ms          300ms           280ms ← bottleneck
  cache hit       DB query      business logic   slow query
```

Fix: Add index to database, add application-level caching.

---

## 14. Log Management

### Structured logging

Logs should be machine-parseable, usually JSON.

```json
{"timestamp":"2024-01-15T10:30:01Z","level":"error","service":"payment","request_id":"abc-123","user_id":42,"event":"payment_declined","card_last4":"1234","decline_code":"insufficient_funds"}
```

### Log levels

| Level | Use |
|-------|-----|
| `debug` | Diagnostic detail |
| `info` | Normal operational events |
| `warn` | Unexpected but handled |
| `error` | Request failed; needs attention |
| `fatal` | Process is exiting |

### Log collection pipeline

```
Application → Agent (Fluentbit/Fluentd) → Storage (Loki/ELK) → Query (Grafana/Kibana)
```

### Log best practices

- Use structured JSON.
- Include `trace_id`, `span_id`, `service`, `request_id` for correlation.
- Never log secrets, passwords, or PII.
- Set appropriate retention.
- Alert on error rate spikes.

### Log query example (Loki)

```logql
{service="payment", level="error"} | json | decline_code =~ "insufficient_funds" | count by (service)
```

---

## 15. Incident Response and On-Call

### Incident flow

```
Alert fires → Open incident → Investigate (logs/metrics/traces) → Mitigate (rollback, scale, circuit breaker) → Resolve → Postmortem
```

### Incident severity

| Severity | Definition | Response |
|----------|-----------|----------|
| **SEV-1** | Customer-facing outage, data loss | Page immediately, all hands |
| **SEV-2** | Degraded service, partial outage | Page on-call, fix within hours |
| **SEV-3** | Minor issue, workaround available | Ticket, fix during business hours |

### Incident roles

| Role | Responsibility |
|------|----------------|
| **Incident Commander** | Overall coordination, decision-making |
| **Scribe** | Documents timeline, decisions, actions |
| **Communications** | Updates stakeholders, customers |
| **Investigator** | Debugs root cause |
| **Mitigator** | Implements fixes, rollbacks |

### Postmortem

- **Blameless:** Focus on process, not people.
- **Timeline:** What happened, when, who did what.
- **Root cause:** Why did it happen?
- **Impact:** How many users, how long.
- **Action items:** Fix, improve monitoring, add tests.

### Postmortem example

```
# Incident: Checkout outage on 2024-01-15

## Summary
Checkout was unavailable for 45 minutes due to a database connection pool exhaustion.

## Timeline
- 10:00 - Deploy of new checkout service
- 10:03 - Error rate spikes to 40%
- 10:05 - PagerDuty alert fires
- 10:08 - Incident declared, on-call paged
- 10:20 - Root cause identified: connection pool too small
- 10:25 - Rollback deployed, service recovers
- 10:45 - Incident resolved

## Root Cause
New checkout service opened a new DB connection per request without connection pooling, exhausting available connections.

## Action Items
- [ ] Add connection pooling to checkout service (owner: backend team, due: 2024-01-20)
- [ ] Add alert for DB connection pool usage > 80% (owner: platform team, due: 2024-01-18)
- [ ] Add pre-deploy checklist for connection pool sizing (owner: platform team, due: 2024-01-25)
```

---

## 16. Alert Fatigue and Tuning

### Alert fatigue symptoms

- Engineers ignore alerts.
- Alerts are silenced permanently.
- "Cry wolf" effect.

### Reducing alert fatigue

| Technique | Description |
|-----------|-------------|
| **Alert on symptoms** | Alert on user-facing symptoms, not internal metrics |
| **Appropriate thresholds** | Don't alert on transient spikes |
| **`for` duration** | Require sustained breach before alerting |
| **Alert grouping** | Group related alerts together |
| **Retire noisy alerts** | Remove alerts that don't lead to action |
| **On-call rotation** | Rotate on-call to prevent burnout |

### Example: good vs bad alert

```yaml
# BAD - alerts on CPU, not user impact
- alert: HighCPU
  expr: node_cpu_seconds_total{mode="system"} > 0.9
  for: 5m

# GOOD - alerts on user-facing symptom
- alert: HighAPILatency
  expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 0.5
  for: 10m
```

---

## 17. Observability Anti-Patterns

| Anti-pattern | Problem | Fix |
|--------------|---------|-----|
| **Logging everything** | Log volume explodes; cost high | Sample debug logs; log errors and key events |
| **Metrics with unbounded labels** | Cardinality explosion | Keep labels bounded; put IDs in traces/logs |
| **No alert runbooks** | On-call doesn't know what to do | Write runbooks for every alert |
| **Alerting on CPU instead of latency** | False positives/negatives | Alert on user-facing symptoms |
| **No tracing in distributed system** | Can't find where time went | Instrument service boundaries |
| **Dashboards no one looks at** | Wasted effort | Build dashboards for specific questions |
| **PII in logs** | Compliance breach, security risk | Mask/omit sensitive data |
| **Logs only, no metrics/traces** | Can't alert or trace | Implement all three pillars |
| **Alert on every error** | Alert storm | Aggregate errors; alert on rate, not count |

---

## 18. SRE Practices

### SRE fundamentals

| Practice | Description |
|----------|-------------|
| **Error budgets** | Balance reliability and feature velocity |
| **Toil reduction** | Automate repetitive operational work |
| **Monitoring** | Instrument services and alert on symptoms |
| **Incident response** | Blameless postmortems, runbooks |
| **Capacity planning** | Forecast capacity needs |
| **Launch readiness** | Checklist before launching service |

### Toil vs engineering work

| Toil (reduce) | Engineering work (invest in) |
|---------------|------------------------------|
| Manual restarts | Auto-healing systems |
| Manual deployments | CI/CD pipelines |
| Manual ticket handling | Self-service tools |
| Repetitive manual checks | Automated monitoring |
| Manual data entry | Automation |

> **Rule:** If a task is repetitive, manual, and doesn't add new value, it's toil. Automate it or eliminate it.

### SLO-driven development

1. Define SLIs and SLOs.
2. Instrument to measure SLIs.
3. Alert on error budget burn rate.
4. Use error budget to decide: ship features or fix reliability.

---

## 19. Practical Examples

### 19.1 Prometheus configuration

```yaml
# prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  - job_name: 'prometheus'
    static_configs:
      - targets: ['localhost:9090']
  - job_name: 'node'
    static_configs:
      - targets: ['node1:9100', 'node2:9100']
  - job_name: 'api'
    static_configs:
      - targets: ['api-1:8080', 'api-2:8080']
    metrics_path: /metrics
  - job_name: 'blackbox'
    metrics_path: /probe
    params:
      module: [http_2xx]
    static_configs:
      - targets:
          - https://api.example.com/health
    relabel_configs:
      - source_labels: [__address__]
        target_label: __param_target
      - source_labels: [__param_target]
        target_label: instance
      - target_label: __address__
        replacement: blackbox-exporter:9115
```

### 19.2 Alerting rules

```yaml
groups:
  - name: api
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) / rate(http_requests_total[5m]) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High API error rate"
          runbook: "https://wiki.company.com/runbooks/high-error-rate"
      
      - alert: HighLatency
        expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 0.5
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: "High API latency"
          
      - alert: ServiceDown
        expr: up == 0
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "Service {{ $labels.job }} is down"
```

### 19.3 Grafana dashboard JSON (simplified)

```json
{
  "dashboard": {
    "title": "API Service",
    "panels": [
      {
        "title": "Request Rate",
        "type": "stat",
        "targets": [
          {
            "expr": "sum(rate(http_requests_total[5m]))",
            "refId": "A"
          }
        ]
      },
      {
        "title": "Error Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "sum(rate(http_requests_total{status=~\"5..\"}[5m])) / sum(rate(http_requests_total[5m]))",
            "refId": "A"
          }
        ]
      },
      {
        "title": "Latency p95",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))",
            "refId": "A"
          }
        ]
      }
    ]
  }
}
```

### 19.4 OpenTelemetry collector config

```yaml
# otel-collector-config.yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

processors:
  batch:
    timeout: 5s
    send_batch_max_size: 1000

exporters:
  prometheus:
    endpoint: "0.0.0.0:9464"
  otlp:
    endpoint: tempo:4317

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [batch]
      exporters: [otlp]
    metrics:
      receivers: [otlp]
      processors: [batch]
      exporters: [prometheus]
```

### 19.5 SLI calculation (PromQL)

```promql
# Availability SLI over last 30 days
sum(
  rate(http_requests_total{status=~"2.."}[30d])
) / sum(
  rate(http_requests_total[30d])
) * 100

# Latency SLI: % under 200ms
sum(
  rate(http_request_duration_seconds_bucket{le="0.2"}[30d])
) / sum(
  rate(http_request_duration_seconds_count[30d])
) * 100
```

### 19.6 Incident runbook template

```
# Incident: [Service Name] Outage

## Detection
- Alert: [Alert name]
- Detected by: [Monitoring tool]
- Time detected: [Timestamp]

## Impact
- Users affected: [Number]
- Duration: [Start] to [End]
- Severity: [SEV-1/2/3]

## Timeline
- [Time] - Alert fired
- [Time] - Incident declared
- [Time] - Root cause identified
- [Time] - Mitigation applied
- [Time] - Service restored

## Root Cause
[Description]

## Resolution
[Steps taken]

## Action Items
- [ ] [Action] - Owner - Due date
- [ ] [Action] - Owner - Due date

## Lessons Learned
- What went well
- What didn't go well
- What we learned
```

---

## 20. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is observability?**
**A:** Observability is the ability to understand a system's internal state from the data it produces externally (logs, metrics, traces), without deploying new code.

---

**Q2. What is the difference between monitoring and observability?**
**A:** Monitoring answers "Is the system up?" with predefined dashboards and alerts. Observability answers "Why is it behaving this way?" by allowing arbitrary queries over telemetry to investigate unknown issues.

---

**Q3. What are the three pillars of observability?**
**A:** Logs (discrete events), metrics (numeric aggregates over time), and traces (causal request paths across services).

---

**Q4. What is an SLI?**
**A:** A Service Level Indicator is a quantitative measure of service level, such as availability (% successful requests) or latency (% under 200ms).

---

**Q5. What is an SLO?**
**A:** A Service Level Objective is a target for an SLI over a time window (e.g., 99.9% availability over 30 days).

---

**Q6. What is an error budget?**
**A:** The allowable amount of failure (100% − SLO). If SLO is 99.9%, the error budget is 0.1% bad events over the window.

---

**Q7. What is a trace ID?**
**A:** A unique identifier propagated across services so all spans and logs belonging to one request can be correlated.

---

**Q8. What is a span in distributed tracing?**
**A:** A span represents a single operation within a service (start time, duration, name, attributes) and is part of a trace.

---

**Q9. What is OpenTelemetry?**
**A:** OpenTelemetry is an open-source standard for instrumenting applications to produce traces, metrics, and logs, with SDKs, auto-instrumentation, and a collector.

---

**Q10. What is black-box monitoring?**
**A:** Monitoring from the outside (synthetic requests, uptime, response time) without access to internals.

---

**Q11. What is white-box monitoring?**
**A:** Monitoring using internal telemetry (instrumentation, exporters) such as CPU, memory, queue length, GC pauses.

---

**Q12. What is alert fatigue?**
**A:** Alert fatigue occurs when too many alerts cause engineers to ignore them, increasing the risk of missing real issues.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between a histogram and a summary?**
**A:** A histogram pre-aggregates values into buckets and is aggregatable across instances (Prometheus). A summary computes quantiles client-side and cannot be aggregated across instances.

---

**Q14. What is cardinality and why does it matter?**
**A:** Cardinality is the number of unique metric+label combinations. High cardinality (e.g., user IDs in labels) can overwhelm monitoring backends; keep labels bounded.

---

**Q15. What is sampling in tracing?**
**A:** Sampling collects only a fraction of traces (e.g., 10%) to control storage and cost. Head-based decides at trace start; tail-based decides at trace end (can keep errors).

---

**Q16. What is the USE method?**
**A:** A framework for infrastructure metrics: Utilization (% used), Saturation (queueing), Errors (error count). Applied per resource (CPU, memory, disk, network).

---

**Q17. What is the RED method?**
**A:** A framework for service metrics: Rate (requests/sec), Errors (failed req/sec), Duration (latency percentiles).

---

**Q18. What is context propagation?**
**A:** Passing trace context (trace ID, span ID) from one service to another via headers (e.g., `traceparent`) so spans belong to the same trace.

---

**Q19. What is a burn rate alert?**
**A:** An alert based on how fast the error budget is being consumed (e.g., 14.4× normal burn = page immediately).

---

**Q20. What is a runbook?**
**A:** A documented procedure for responding to an alert or incident: what to check, likely causes, and steps to fix.

---

**Q21. What is black-box monitoring?**
**A:** Monitoring from the outside (synthetic requests, uptime, response time) without access to internals.

---

**Q22. What is white-box monitoring?**
**A:** Monitoring using internal telemetry (instrumentation, exporters) such as CPU, memory, queue length, GC pauses.

---

**Q23. What is an alert storm?**
**A:** A flood of alerts from a single root cause, overwhelming on-call engineers. Mitigated with alert grouping, dependencies, and symptom-based alerts.

---

**Q24. What is a gauge metric?**
**A:** A gauge is a metric that can go up or down (e.g., current memory usage, queue length), unlike a counter which only increases.

---

**Q25. What is log masking?**
**A:** Removing or obscuring sensitive data (passwords, tokens, PII) from logs before they are stored or transmitted.

---

**Q26. What is a histogram bucket?**
**A:** A predefined range in a histogram (e.g., requests taking <0.1s, <0.5s, <1s) used to compute latency percentiles.

---

**Q27. What is tail-based sampling?**
**A:** Deciding whether to keep a trace after it completes, allowing retention of interesting traces (errors, slow requests) while discarding healthy ones.

---

**Q28. What is a service level agreement (SLA)?**
**A:** A contractual commitment to a customer about service level (e.g., 99.95% uptime), often with penalties. SLOs are internal targets; SLAs are external promises.

---

**Q29. What is observability-driven development?**
**A:** Adding instrumentation (logs, metrics, traces) as part of feature development, not as an afterthought, so new code is observable from day one.

---

**Q30. What is the difference between logs and events?**
**A:** In observability, logs are the records; events are the occurrences they record. Structured logs make events queryable.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you reduce metric cardinality?**
**A:** Remove high-cardinality labels (user IDs, request IDs), use histogram buckets instead of summaries, use recording rules to pre-aggregate, and move high-cardinality dimensions to logs/traces.

---

**Q32. How do you calculate percentile latency from histograms?**
**A:** Use `histogram_quantile(0.95, sum(rate(metric_bucket[5m])) by (le))` in Prometheus, which interpolates within the bucket containing the 95th percentile.

---

**Q33. What is the difference between push and pull metric collection?**
**A:** Pull (Prometheus) scrapes targets at intervals; the target must be reachable. Push (StatsD, CloudWatch agent) sends metrics to a backend; simpler behind firewalls but harder to discover targets.

---

**Q34. How do you handle secrets in logs?**
**A:** Never log secrets. Use structured logging with field allow-lists, mask values (e.g., `token=***`), and use secret scanning in CI to catch accidental leaks.

---

**Q35. What is a recording rule in Prometheus?**
**A:** A precomputed query saved as a new metric (e.g., aggregate error rate by service), reducing query cost at dashboard time.

---

**Q36. How do you debug a slow request using traces?**
**A:** Find the trace by `trace_id`, examine span durations to find the slowest span, inspect span attributes and events, correlate with logs for that `trace_id`, and check the downstream service's metrics.

---

**Q37. What is a sampling decision and where is it made?**
**A:** Whether to collect a trace. Head-based sampling decides at trace start; tail-based decides after completion based on outcome (e.g., keep all errors).

---

**Q38. How do you alert on SLO burn rate?**
**A:** Compute `error_budget_remaining / time_remaining_in_window` as burn rate. Alert at thresholds (e.g., 14.4× = critical page; 1.44× = warning ticket).

---

**Q39. What is a distributed context and what does it contain?**
**A:** The propagated state (trace ID, span ID, trace flags, baggage) that lets services join the same trace and share request-scoped attributes.

---

**Q40. How do you avoid alert fatigue?**
**A:** Alert on user-facing symptoms, not internal metrics; set appropriate thresholds and `for` durations; group related alerts; tune or retire noisy alerts; page only for actionable issues.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. Your p99 latency spiked from 200ms to 3 seconds after a deploy. How do you investigate?**
**A:**
1. Confirm the spike on the service dashboard (RED metrics: rate, errors, duration).
2. Identify the slow endpoint/path from dimensions.
3. Pull recent traces for that endpoint and find the slowest span.
4. Correlate the trace's `trace_id` with logs to see errors or external calls.
5. Check dependent services (database, cache, third-party) for latency or errors.
6. Check recent deploys; if a deploy coincides, roll back or roll forward a fix.
7. Mitigate (circuit breaker, scale, rollback), then write a postmortem and add a regression alert.

---

**Q42. An alert fires for high error rate, but on-call can't tell which endpoint is failing. How do you fix it?**
**A:**
1. Add the `endpoint` label to the `http_requests_total` and `http_request_duration_seconds` metrics.
2. Break down the alert rule by endpoint or create per-endpoint alerts.
3. Add a dashboard panel showing error rate by endpoint.
4. Include `route` or `path` in structured logs for log correlation.
5. Update the runbook with the dashboard link and investigation steps.

---

**Q43. Your logs are growing too fast and storage costs are high. What do you do?**
**A:**
1. Identify the highest-volume services and log levels (debug often dominates).
2. Reduce log level in production (info/warn only; debug on demand).
3. Drop noisy, low-value logs (health checks, successful routine events).
4. Implement log sampling for high-frequency events.
5. Set retention policies (e.g., 7 days hot, 30 days cold, then delete).
6. Mask and drop sensitive fields to reduce size and risk.

---

**Q44. You need to know if a database migration caused a latency regression. How do you correlate?**
**A:**
1. Annotate the deploy/migration time on dashboards.
2. Compare `db_query_duration_seconds` before and after (histogram quantiles).
3. Identify slow queries via `log_min_duration_statement` and `EXPLAIN ANALYZE`.
4. Check for missing indexes, lock contention, or replication lag.
5. Correlate traces containing DB spans to see end-to-end impact.

---

**Q45. A trace shows one service calling another 50 times in a loop (N+1 problem). How do you find and fix it?**
**A:**
1. Use the trace to see repeated child spans to the same service with similar parameters.
2. Inspect the calling service's code for a loop making individual calls.
3. Batch the requests (one call with multiple IDs) or use a JOIN/eager load.
4. Add a test/assertion on max span count per trace to prevent regression.
5. Deploy and verify trace span count drops and latency improves.

---

## 21. Glossary

| Term | Meaning |
|------|---------|
| **Observability** | Understanding system state from externally produced data (logs, metrics, traces). |
| **Logging** | Recording discrete timestamped events. |
| **Metrics** | Numeric values aggregated over time (counters, gauges, histograms). |
| **Traces** | Causal request paths across services (trace ID, spans). |
| **SLI** | Service Level Indicator — a quantitative measure of service level. |
| **SLO** | Service Level Objective — a target for an SLI. |
| **Error budget** | Allowable failures (100% − SLO). |
| **Span** | A timed operation within a trace. |
| **Context propagation** | Passing trace context between services via headers. |
| **Cardinality** | Number of unique metric+label combinations. |
| **Sampling** | Collecting a fraction of traces/logs to control cost. |
| **Burn rate** | Speed of error budget consumption. |
| **USE method** | Utilization, Saturation, Errors (infrastructure metrics). |
| **RED method** | Rate, Errors, Duration (service metrics). |
| **OpenTelemetry** | Open-source standard for observability instrumentation. |
| **Runbook** | Documented incident response procedure. |
| **SLA** | Service Level Agreement — external contractual commitment. |
| **Postmortem** | Blameless review of an incident. |
| **Toil** | Repetitive, manual operational work. |

---

## 23. Further Reading

- *Site Reliability Engineering* — Betsy Beyer et al. (Google)
- *The Site Reliability Workbook* — Betsy Beyer et al.
- *Designing Data-Intensive Applications* — Martin Kleppmann
- [OpenTelemetry Documentation](https://opentelemetry.io/docs/)
- [Prometheus Documentation](https://prometheus.io/docs/)
- [SLOs and SLIs — Google SRE Workbook](https://sre.google/sre-book/service-level-objectives/)
- [W3C Trace Context](https://www.w3.org/TR/trace-context/)
- [Jaeger — Distributed Tracing](https://www.jaegertracing.io/)
- [Grafana — Visualization](https://grafana.com/)
- [Honeycomb — Observability](https://www.honeycomb.io/)

---

### ✅ Summary

> **Observability** lets you understand and debug distributed backend systems through logs, metrics, and traces. Instrument all services with structured logs (JSON, no PII), Prometheus-style metrics (bounded labels), and OpenTelemetry traces (context propagation). Define SLIs/SLOs and error budgets to align reliability with feature velocity. Alert on symptoms and burn rates, not just raw metrics. Use the RED/USE methods for dashboards, correlate telemetry by `trace_id`, and run blameless postmortems after incidents. Observability is built into code from day one — not bolted on after an outage.

*End of document.*

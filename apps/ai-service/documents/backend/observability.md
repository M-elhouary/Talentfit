---
title: Observability for Backend
topic: observability
role: backend
license_note: Original engineering handbook material.
---

# Observability for Backend — A Complete Guide

> **Author's note:** This document is a self-contained reference on backend observability for backend engineers, SREs, and platform engineers. It covers the three pillars (logs, metrics, traces), distributed tracing, OpenTelemetry, SLIs/SLOs/error budgets, alerting, dashboards, logging structured events, metric types, sampling, cardinality, dashboards, incident response, and observability-driven development. It assumes familiarity with backend services and APIs but goes deep enough to be useful for instrumenting, monitoring, and debugging production systems. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Observability](#1-introduction-to-observability)
2. [Observability vs. Monitoring](#2-observability-vs-monitoring)
3. [The Three Pillars: Logs, Metrics, Traces](#3-the-three-pillars-logs-metrics-traces)
4. [Structured Logging](#4-structured-logging)
5. [Metrics: Types and Collection](#5-metrics-types-and-collection)
6. [SLIs, SLOs, and Error Budgets](#6-slis-slos-and-error-budgets)
7. [Distributed Tracing](#7-distributed-tracing)
8. [OpenTelemetry](#8-opentelemetry)
9. [Sampling and Cardinality](#9-sampling-and-cardinality)
10. [Alerting](#10-alerting)
11. [Dashboards](#11-dashboards)
12. [Correlating Logs, Metrics, and Traces](#12-correlating-logs-metrics-and-traces)
13. [Instrumenting Application Code](#13-instrumenting-application-code)
14. [Observability for Databases and Queues](#14-observability-for-databases-and-queues)
15. [Incident Response and Debugging](#15-incident-response-and-debugging)
16. [SLO-Based Alerting and Error Budgets](#16-slo-based-alerting-and-error-budgets)
17. [Observability Anti-Patterns](#17-observability-anti-patterns)
18. [Practical Examples](#18-practical-examples)
19. [Questions & Answers](#19-questions--answers)
20. [Glossary](#20-glossary)
21. [Further Reading](#21-further-reading)

---

## 1. Introduction to Observability

**Observability** is the ability to understand the internal state of a system from the data it produces externally. A system is observable if you can answer "Why is this happening?" without deploying new code.

### Why observability matters

Modern backend systems are distributed (microservices, queues, managed services). Failures are complex and cascading. You cannot predict every failure mode, so you must instrument systems to explore unknown unknowns at runtime.

```
User → API Gateway → Service A → Service B → Database
                            │              │
                            ▼              ▼
                      (logs)           (traces, metrics)
```

### The output of observability

- **Logs:** discrete events (what happened, when).
- **Metrics:** numeric aggregates over time (how often, how long).
- **Traces:** causal paths through services (which service, how long each step).

---

## 2. Observability vs. Monitoring

| Aspect | Monitoring | Observability |
|--------|-----------|---------------|
| Question | "Is the system up?" | "Why is it behaving this way?" |
| Data | Predefined dashboards, alerts | Arbitrary queries over telemetry |
| Approach | Know what can break | Explore what did break |
| Output | Alerts (threshold breached) | Insights (trace, log, metric correlation) |
| Example | CPU > 90% → page | Trace shows Service B slow → DB lock |

> Monitoring is a subset of observability. Observability includes monitoring plus the ability to investigate novel issues through rich telemetry.

### Black-box vs. white-box monitoring

| | Black-box | White-box |
|---|-----------|-----------|
| Perspective | External user (uptime, response time) | Internal (CPU, queue length, GC) |
| Tool | Synthetic probes, ping | Instrumentation, exporters |
| Use | SLA measurement, uptime | Root cause, capacity planning |

---

## 3. The Three Pillars: Logs, Metrics, Traces

### Logs

Immutable, timestamped records of discrete events.

```
2024-01-15T10:30:01Z INFO order.service [req=abc-123] Order created order_id=101 user_id=42
2024-01-15T10:30:02Z ERROR payment.service [req=abc-123] Payment declined card=****1234 code=insufficient_funds
```

### Metrics

Numeric values aggregated over time, identified by name and labels.

```
http_requests_total{method="POST", path="/v1/orders", status="201"} 142
http_request_duration_seconds_bucket{le="0.5"} 120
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

## 4. Structured Logging

Logs should be machine-parseable, not free text. Use JSON.

### Unstructured (bad)

```
User 42 placed order 101 at 10:30:01
Payment failed for card ending 1234: insufficient funds
```

### Structured (good)

```json
{"timestamp":"2024-01-15T10:30:01Z","level":"info","service":"order","request_id":"abc-123","user_id":42,"order_id":101,"event":"order_created"}
{"timestamp":"2024-01-15T10:30:02Z","level":"error","service":"payment","request_id":"abc-123","card_last4":"1234","decline_code":"insufficient_funds","event":"payment_declined"}
```

### Recommended fields

| Field | Purpose |
|-------|---------|
| `timestamp` | ISO 8601 UTC |
| `level` | debug, info, warn, error, fatal |
| `service` | Service name |
| `request_id` / `trace_id` | Correlate across services |
| `span_id` | Identify operation within a trace |
| `user_id` | Whose request |
| `event` | What happened |
| `duration_ms` | How long (for request logs) |

### Logging example (Go)

```go
import (
    "encoding/json"
    "log"
    "os"
    "time"
)

type LogEntry struct {
    Timestamp string `json:"timestamp"`
    Level     string `json:"level"`
    Service   string `json:"service"`
    RequestID string `json:"request_id,omitempty"`
    Message   string `json:"message"`
    Fields    map[string]interface{} `json:"fields,omitempty"`
}

func logInfo(service, requestID, message string, fields map[string]interface{}) {
    entry := LogEntry{
        Timestamp: time.Now().UTC().Format(time.RFC3339),
        Level:     "info",
        Service:   service,
        RequestID: requestID,
        Message:   message,
        Fields:    fields,
    }
    b, _ := json.Marshal(entry)
    log.Println(string(b))
}
```

> Never log passwords, tokens, credit card numbers, or PII. Mask or omit sensitive fields.

### Log levels

| Level | Use |
|-------|-----|
| `debug` | Diagnostic detail (dev/troubleshooting) |
| `info` | Normal operational events (request received, job started) |
| `warn` | Unexpected but handled (retry, fallback used) |
| `error` | Request failed; needs attention |
| `fatal` | Process is exiting |

---

## 5. Metrics: Types and Collection

### Metric types

| Type | Description | Example |
|------|-------------|---------|
| **Counter** | Monotonically increasing; resets on restart | `http_requests_total` |
| **Gauge** | Up or down (current value) | `memory_usage_bytes`, `queue_length` |
| **Histogram** | Distribution of values in buckets | `http_request_duration_seconds` |
| **Summary** | Quantiles over a sliding window | `response_time:quantile(0.95)` |

### Histogram vs. Summary

- **Histogram:** pre-aggregated buckets, aggregatable across instances (Prometheus-friendly). Use for SLIs and percentiles across services.
- **Summary:** computes quantiles client-side; not aggregatable across instances. Avoid if you need cross-instance percentiles.

### Naming conventions

```
<component>_<metric>_<unit>
http_requests_total
http_request_duration_seconds
db_query_duration_seconds
queue_length
cache_hits_total
```

Labels add dimensions:
```
http_requests_total{handler="/v1/orders", method="POST", status="201"}
```

### Collection models

| Model | How it works | Examples |
|-------|--------------|----------|
| **Pull** | Monitoring server scrapes targets | Prometheus |
| **Push** | Agent pushes to backend | StatsD, CloudWatch agent |
| **Scrape + remote write** | Scrape locally, forward remotely | Prometheus + remote write |

### Exposing metrics

```go
// Go with prometheus client
http.Handle("/metrics", promhttp.Handler())
// app registers counters, histograms; Prometheus scrapes /metrics
```

```python
# Python with prometheus_client
from prometheus_client import Counter, Histogram, start_http_server

REQUESTS = Counter('http_requests_total', 'Total HTTP requests', ['method', 'endpoint', 'status'])
DURATION = Histogram('http_request_duration_seconds', 'Request duration')

start_http_server(8080)  # exposes /metrics
```

---

## 6. SLIs, SLOs, and Error Budgets

### SLI (Service Level Indicator)

A quantitative measure of some aspect of service level.

```
SLI = (good events) / (valid events) × 100%
```

Examples:
- Request availability: successful requests / total requests
- Latency: % of requests under 200ms
- Freshness: data no older than N minutes

### SLO (Service Level Objective)

A target value for an SLI over a time window.

| SLI | SLO example | Window |
|-----|-------------|--------|
| Availability | 99.9% of requests succeed | 30 days |
| Latency | 95% of requests < 200ms | 30 days |
| Freshness | 99% of dashboard data < 5 min old | 7 days |

### Error budget

```
Error budget = 100% - SLO
```

If SLO is 99.9%, error budget is 0.1% (about 43 minutes of downtime per 30 days).

### Error budget policy

| State | Action |
|-------|--------|
| Budget remaining | Ship features freely |
| Budget exhausted | Freeze features; focus on reliability |
| Budget approaching threshold | Slow rollouts, extra testing |

> Error budgets align product and SRE incentives: product wants features; SRE wants stability. The budget decides who wins.

---

## 7. Distributed Tracing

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

## 8. OpenTelemetry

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

## 9. Sampling and Cardinality

### Sampling

Collecting only a fraction of traces/logs to control cost.

| Strategy | Description |
|----------|-------------|
| **Head-based** | Decide at trace start (e.g., 10% of traces) |
| **Tail-based** | Decide at trace end (keep errors, slow traces) |
| **Rate-limiting** | Max N traces per second |

### Cardinality

Cardinality = number of unique combinations of metric name + label values.

```
http_requests_total{endpoint="/v1/users/123"}   ← high cardinality (user ID in label)
http_requests_total{endpoint="/v1/users/:id"}   ← low cardinality (template)
```

### Cardinality explosion

High cardinality (user IDs, request IDs, UUIDs as labels) can crush monitoring backends.

**Rules:**
- Never put unbounded values (user IDs, request IDs, email addresses) in metric labels.
- Put high-cardinality data in logs and traces, not metrics.
- Use histograms with bounded buckets, not summaries with unbounded quantiles.

---

## 10. Alerting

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

- Alert on symptoms, not causes (high latency, not "CPU high" — CPU may be a symptom, not the user-facing problem).
- Include runbooks: what to check, who to contact, common fixes.
- Avoid alert fatigue: too many alerts → ignored alerts.
- Test alerts (fire a test alert, verify it pages).
- Use alert grouping to avoid storms.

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
          runbook: "https://wiki.example.com/runbooks/high-error-rate"
```

---

## 11. Dashboards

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

---

## 12. Correlating Logs, Metrics, and Traces

### Correlation keys

| Key | Used in | Purpose |
|-----|---------|---------|
| `trace_id` | traces, logs | Link a trace span to its logs |
| `span_id` | traces, logs | Link a log to a specific span |
| `request_id` | logs, metrics (label) | Follow a request through logs |
| `service.name` | all | Filter all telemetry by service |

### Example investigation flow

1. **Metric alert:** `http_request_duration_seconds` p99 > 1s.
2. **Dashboard:** Which endpoint? `/v1/orders/checkout`.
3. **Trace:** Find slow traces for checkout → span `payment-service` took 800ms.
4. **Logs:** Filter payment-service logs by `trace_id` → see "gateway timeout calling card-authorizer".
5. **Fix:** Card-authorizer was degraded; circuit breaker should have tripped sooner.

---

## 13. Instrumenting Application Code

### What to instrument

- Request entry/exit (HTTP, gRPC, message consumption).
- External calls (database, HTTP API, cache).
- Business logic boundaries (place order, process payment).
- Errors and exceptions (with stack traces).
- Queue depth, consumer lag.

### Example: middleware instrumentation (Express.js)

```javascript
const { metrics, trace } = require('./observability');

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    metrics.httpRequests
      .labels(req.method, req.route?.path, res.statusCode)
      .inc();
    metrics.httpDuration
      .labels(req.method, req.route?.path)
      .observe(duration);
  });
  next();
});
```

### Instrumentation checklist

- [ ] Every service emits structured logs with `trace_id`.
- [ ] Every service exposes `/metrics` (Prometheus format).
- [ ] Incoming requests propagate `traceparent`.
- [ ] Outgoing calls create child spans.
- [ ] Errors are logged with stack trace and context.
- [ ] Sensitive data is never logged.

---

## 14. Observability for Databases and Queues

### Database metrics

| Metric | Why it matters |
|--------|----------------|
| Query latency (p50/p95/p99) | Slow queries affect users |
| Active connections | Connection pool exhaustion |
| Replication lag | Read replicas stale |
| Dead tuples / bloat (PostgreSQL) | Vacuum needed |
| Buffer cache hit ratio | Memory pressure |
| Slow query count | Index or query issues |

### Queue metrics

| Metric | Why it matters |
|--------|----------------|
| Queue depth | Backlog growing |
| Consumer lag | Processing slower than production |
| Message age | Oldest unprocessed message |
| Dead-letter queue depth | Failures increasing |
| Ack time | Processing time distribution |

### Database logging

- Enable `log_min_duration_statement` (e.g., 500ms) to catch slow queries.
- Log lock waits and deadlocks.
- Use `EXPLAIN ANALYZE` for suspicious queries.

---

## 15. Incident Response and Debugging

### Incident flow

```
Alert fires → Open incident → Investigate (logs/metrics/traces) → Mitigate (rollback, scale, circuit breaker) → Resolve → Postmortem
```

### Debugging checklist

- [ ] Check recent deploys (correlate with incident start).
- [ ] Check metric dashboards (error rate, latency, saturation).
- [ ] Check traces for the failing request path.
- [ ] Check logs for errors and stack traces (filter by `trace_id`).
- [ ] Check dependent services and downstream dependencies.
- [ ] Check infrastructure (CPU, memory, disk, network).
- [ ] Reproduce in staging if possible.

### Postmortem

- Blameless: focus on process, not people.
- Timeline: what happened, when, who did what.
- Root cause: why did it happen?
- Impact: how many users, how long.
- Action items: fix, improve monitoring, add tests.

---

## 16. SLO-Based Alerting and Error Budgets

### Burn rate alerts

| Burn rate | Time to exhaust budget | Action |
|-----------|----------------------|--------|
| 14.4× | 1 hour | Page immediately |
| 1.44× | 1 day | Page during business hours |
| 0.144× | 10 days | Ticket |

### Example (30-day window, 99.9% SLO)

- Budget = 0.1% bad events = 43.2 minutes.
- 14.4× burn = 43.2 min / 1 hr → page.

> Alert on burn rate, not just raw error rate. A 5% error rate for 1 minute may be fine; 0.5% for 10 hours may exhaust the budget.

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

---

## 18. Practical Examples

### 18.1 Structured logging + tracing (Go)

```go
import (
    "context"
    "fmt"
    "net/http"
    "time"

    "go.opentelemetry.io/otel"
    "go.opentelemetry.io/otel/trace"
)

var tracer = otel.Tracer("order-service")

func handleOrder(w http.ResponseWriter, r *http.Request) {
    ctx, span := tracer.Start(r.Context(), "handleOrder")
    defer span.End()

    span.SetAttributes(
        attribute.String("http.method", r.Method),
        attribute.String("http.route", "/v1/orders"),
    )

    start := time.Now()
    // ... business logic ...
    duration := time.Since(start).Milliseconds()

    log.Info("order processed",
        "request_id", trace.SpanContextFromContext(ctx).TraceID(),
        "order_id", orderID,
        "duration_ms", duration,
    )
}
```

### 18.2 Prometheus metrics (Python)

```python
from prometheus_client import Counter, Histogram, generate_latest
from time import time

REQUESTS = Counter('http_requests_total', 'Total requests', ['method', 'endpoint', 'status'])
DURATION = Histogram('http_request_duration_seconds', 'Duration', ['method', 'endpoint'])

@app.middleware('http')
async def metrics_middleware(request, call_next):
    start = time()
    response = await call_next(request)
    dur = time() - start
    REQUESTS.labels(request.method, request.url.path, response.status_code).inc()
    DURATION.labels(request.method, request.url.path).observe(dur)
    return response

@app.get('/metrics')
def metrics():
    return Response(generate_latest(), media_type='text/plain')
```

### 18.3 SLI/SLO calculation (pseudo-SQL)

```sql
-- Availability SLI over last 30 days
SELECT
  100.0 * SUM(CASE WHEN status < 500 THEN 1 ELSE 0 END) / COUNT(*) AS availability_pct
FROM api_requests
WHERE received_at >= NOW() - INTERVAL '30 days';
```

```sql
-- Latency SLI: % under 200ms
SELECT
  100.0 * SUM(CASE WHEN duration_ms < 200 THEN 1 ELSE 0 END) / COUNT(*) AS under_200ms_pct
FROM api_requests
WHERE received_at >= NOW() - INTERVAL '30 days';
```

### 18.4 Alert rule (Prometheus)

```yaml
groups:
  - name: checkout-service
    rules:
      - alert: CheckoutErrorRateHigh
        expr: rate(http_requests_total{service="checkout",status=~"5.."}[5m]) / rate(http_requests_total{service="checkout"}[5m]) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "Checkout 5xx error rate above 5%"
          runbook: "https://wiki.example.com/runbooks/checkout-errors"
      - alert: CheckoutLatencyHigh
        expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket{service="checkout"}[5m])) > 0.5
        for: 10m
        labels:
          severity: warning
```

### 18.5 Correlating trace to log (pseudo-code)

```python
# In payment service, structured log includes trace_id
logger.error("payment declined", extra={
    "trace_id": trace_id,
    "span_id": span_id,
    "card_last4": "1234",
    "decline_code": "insufficient_funds",
})

# Later in log search:
# trace_id:"abc-123" AND service:"payment"
```

---

## 19. Questions & Answers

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

**Q4. What is structured logging?**
**A:** Logging in a machine-parseable format (usually JSON) with consistent fields (timestamp, level, service, request_id, event) so logs can be queried and analyzed.

---

**Q5. What is a metric label?**
**A:** A key-value pair attached to a metric (e.g., `endpoint="/v1/orders"`) that adds dimensions for filtering and grouping.

---

**Q6. What is a counter metric?**
**A:** A counter is a monotonically increasing numeric metric that only goes up (resets on process restart), used for counts like total requests or errors.

---

**Q7. What is an SLI?**
**A:** A Service Level Indicator is a quantitative measure of service level, such as availability (% successful requests) or latency (% under 200ms).

---

**Q8. What is an SLO?**
**A:** A Service Level Objective is a target for an SLI over a time window (e.g., 99.9% availability over 30 days).

---

**Q9. What is an error budget?**
**A:** The allowable amount of failure (100% − SLO). If SLO is 99.9%, the error budget is 0.1% bad events over the window.

---

**Q10. What is a trace ID?**
**A:** A unique identifier propagated across services so all spans and logs belonging to one request can be correlated.

---

**Q11. What is a span in distributed tracing?**
**A:** A span represents a single operation within a service (start time, duration, name, attributes) and is part of a trace.

---

**Q12. What is OpenTelemetry?**
**A:** OpenTelemetry is an open-source standard for instrumenting applications to produce traces, metrics, and logs, with SDKs, auto-instrumentation, and a collector.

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

## 20. Glossary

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

---

## 21. Further Reading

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

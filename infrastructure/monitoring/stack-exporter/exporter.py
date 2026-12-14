"""
stack-exporter: custom Prometheus exporter for the TalentFit stack.

Inputs
  - nginx JSON access logs, received as UDP syslog on :5140
  - HTTP health probes of nginx, backend and ai-service
  - nginx stub_status on :8081

Output
  - Prometheus metrics on :9100/metrics

No application code is touched: everything comes from nginx and the
services' existing health endpoints.
"""
import json
import os
import re
import socket
import threading
import time
import urllib.error
import urllib.request

from prometheus_client import Counter, Gauge, Histogram, start_http_server

# ==========================================
# 0. CONFIG (override with environment variables)
# ==========================================
NGINX_HOST = os.getenv("NGINX_HOST", "frontend")
AI_LISTENER_PORT = os.getenv("AI_LISTENER_PORT", "8082")  # nginx listener that proxies to ai-service
SYSLOG_PORT = int(os.getenv("SYSLOG_PORT", "5140"))
METRICS_PORT = int(os.getenv("METRICS_PORT", "9100"))
PROBE_INTERVAL = int(os.getenv("PROBE_INTERVAL", "10"))

PROBES = [
    {"name": "homepage", "url": f"http://{NGINX_HOST}:80/health/page",
     "expected": b'id="root"'},
    {"name": "nginx", "url": f"http://{NGINX_HOST}:80/health/live"},
    {"name": "backend", "url": "http://backend:3000/health/live"},
    # 503 here means Postgres or Redis is failing
    {"name": "backend_ready", "url": "http://backend:3000/health/ready"},
    {"name": "ai", "url": "http://ai-service:8000/health"},
    {"name": "ai_gateway", "url": "http://ai-gateway:8003/health"},
    # Ollama: /api/tags returns 200 when the server is responsive
    {"name": "ollama", "url": "http://ollama:11434/api/tags"},
]
STUB_STATUS_URL = f"http://{NGINX_HOST}:8081/stub_status"

# ==========================================
# 1. PROMETHEUS METRICS
# ==========================================
SERVICE_UP = Gauge(
    "app_service_up", "1 if HTTP status and any content check passed, else 0", ["service"]
)
SERVICE_PROBE_STATUS = Gauge(
    "app_service_probe_status_code",
    "Last HTTP status returned by the probe (0 = no response)",
    ["service"],
)
SERVICE_PING_LATENCY = Histogram(
    "app_service_ping_seconds",
    "Health probe latency in seconds",
    ["service"],
    buckets=[0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.0],
)

DURATION_BUCKETS = [0.02, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 15.0, 30.0]

HTTP_REQUESTS_TOTAL = Counter(
    "app_http_requests_total",
    "HTTP requests seen by nginx",
    ["layer", "method", "endpoint", "status"],
)
HTTP_REQUEST_DURATION = Histogram(
    "app_http_request_duration_seconds",
    "Total request time seen by nginx (excludes WebSocket sessions)",
    ["layer", "endpoint"],
    buckets=DURATION_BUCKETS,
)
HTTP_UPSTREAM_DURATION = Histogram(
    "app_http_upstream_duration_seconds",
    "Time spent waiting for the upstream (backend or ai-service)",
    ["layer", "endpoint"],
    buckets=DURATION_BUCKETS,
)
HTTP_RESPONSE_BYTES = Counter(
    "app_http_response_bytes_total",
    "Response body bytes sent to clients",
    ["layer", "endpoint"],
)
WS_SESSION_DURATION = Histogram(
    "app_ws_session_seconds",
    "Lifetime of closed WebSocket sessions (status 101)",
    ["endpoint"],
    buckets=[1, 5, 30, 60, 300, 900, 1800, 3600],
)
LOG_PARSE_ERRORS = Counter(
    "app_log_parse_errors_total", "Syslog lines that could not be parsed"
)

NGINX_UP = Gauge("nginx_up", "1 if nginx stub_status is reachable")
NGINX_ACTIVE_CONNS = Gauge("nginx_connections_active", "Active client connections")
NGINX_READING = Gauge("nginx_connections_reading", "Connections reading the request")
NGINX_WRITING = Gauge("nginx_connections_writing", "Connections writing the response")
NGINX_WAITING = Gauge("nginx_connections_waiting", "Idle keep-alive connections")

# ==========================================
# 2. ROUTE CLASSIFICATION (bounded label values)
# ==========================================
API_ROUTES = {
    "/api/v1/auth/register/talent",
    "/api/v1/auth/forgot-password",
    "/api/v1/auth/reset-password",
    "/api/v1/auth/verify-email",
    "/api/v1/auth/login",
    "/api/v1/auth/logout",
    "/api/v1/auth/session",
    "/api/v1/talent/dashboard",
    "/api/v1/talent/profile",
    "/api/health",
    "/api/health/live",
    "/api/health/ready",
    "/health",
    "/health/live",
    "/health/ready",
    "/api/chat/ws",
}
API_PATTERNS = [
    (re.compile(r"^/api/v1/talent/practice/[^/]+$"), "/api/v1/talent/practice/:topicId"),
]
AI_ROUTES = {"/v1/ask", "/health"}
KNOWN_METHODS = {"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"}


def classify(uri: str, server_port: str):
    """Return (layer, endpoint). Unknown paths collapse to a fixed label."""
    path = uri.split("?", 1)[0]
    if len(path) > 1:
        path = path.rstrip("/")

    # Traffic that arrived on the internal AI listener
    if server_port == AI_LISTENER_PORT:
        return "ai", (path if path in AI_ROUTES else "/ai/other")

    if path in API_ROUTES:
        return "backend", path
    for rx, name in API_PATTERNS:
        if rx.match(path):
            return "backend", name
    if path.startswith("/api") or path.startswith("/health"):
        return "backend", "/api/other"

    # Everything else is served by nginx itself (React build)
    if path.startswith("/assets/"):
        return "frontend", "/assets/*"
    return "frontend", "/spa"


def parse_upstream_time(value):
    """$upstream_response_time can be '-', '0.012' or '0.001, 0.002' (retries)."""
    if not value or value == "-":
        return None
    parts = [p.strip() for p in re.split(r"[,:]", str(value))]
    nums = [float(p) for p in parts if p and p != "-"]
    return sum(nums) if nums else None


# ==========================================
# 3. UDP SYSLOG LISTENER (nginx JSON access logs)
# ==========================================
def handle_line(raw: bytes):
    text = raw.decode("utf-8", errors="ignore")
    start = text.find("{")
    if start == -1:
        LOG_PARSE_ERRORS.inc()
        return
    try:
        d = json.loads(text[start:])
        method = str(d.get("method", "GET")).upper()
        if method not in KNOWN_METHODS:
            method = "OTHER"
        status = int(d.get("status", 0))
        layer, endpoint = classify(str(d.get("uri", "/")), str(d.get("server_port", "")))
        req_time = float(d.get("request_time", 0.0))
        upstream = parse_upstream_time(d.get("upstream_time"))
        sent = max(int(d.get("bytes", 0) or 0), 0)
    except (ValueError, TypeError):
        LOG_PARSE_ERRORS.inc()
        return

    HTTP_REQUESTS_TOTAL.labels(layer, method, endpoint, str(status)).inc()
    HTTP_RESPONSE_BYTES.labels(layer, endpoint).inc(sent)

    if status == 101:
        # WebSocket: request_time is the whole session, keep it out of latency
        WS_SESSION_DURATION.labels(endpoint).observe(req_time)
        return

    HTTP_REQUEST_DURATION.labels(layer, endpoint).observe(req_time)
    if upstream is not None:
        HTTP_UPSTREAM_DURATION.labels(layer, endpoint).observe(upstream)


def run_syslog_server():
    # One socket, one loop: no thread per datagram, big buffer to avoid drops.
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 4 * 1024 * 1024)
    except OSError:
        pass
    sock.bind(("0.0.0.0", SYSLOG_PORT))
    while True:
        data, _addr = sock.recvfrom(65535)
        handle_line(data)

# ==========================================
# 4. BACKGROUND PROBES
# ==========================================
def http_probe(name: str, url: str, expected: bytes | None = None):
    valid_content = False
    start = time.perf_counter()
    try:
        with urllib.request.urlopen(url, timeout=2.0) as resp:
            code = resp.status
            valid_content = expected is None or expected in resp.read(65536)
    except urllib.error.HTTPError as err:  # service answered, but with 4xx/5xx
        code = err.code
    except Exception:  # connection refused, DNS failure, timeout
        SERVICE_UP.labels(name).set(0)
        SERVICE_PROBE_STATUS.labels(name).set(0)
        return
    SERVICE_PING_LATENCY.labels(name).observe(time.perf_counter() - start)
    SERVICE_PROBE_STATUS.labels(name).set(code)
    SERVICE_UP.labels(name).set(1 if 200 <= code < 300 and valid_content else 0)


def scrape_stub_status():
    try:
        with urllib.request.urlopen(STUB_STATUS_URL, timeout=2.0) as resp:
            text = resp.read().decode("utf-8")
    except Exception:
        NGINX_UP.set(0)
        return
    active = re.search(r"Active connections:\s+(\d+)", text)
    states = re.search(r"Reading:\s+(\d+)\s+Writing:\s+(\d+)\s+Waiting:\s+(\d+)", text)
    if not active or not states:
        NGINX_UP.set(0)
        return
    NGINX_UP.set(1)
    NGINX_ACTIVE_CONNS.set(int(active.group(1)))
    NGINX_READING.set(int(states.group(1)))
    NGINX_WRITING.set(int(states.group(2)))
    NGINX_WAITING.set(int(states.group(3)))


def probe_loop():
    while True:
        for p in PROBES:
            http_probe(**p)
        scrape_stub_status()
        time.sleep(PROBE_INTERVAL)


# ==========================================
# 5. MAIN
# ==========================================
def preinit_series():
    """Create known series at 0 so rate() and dashboards work before traffic."""
    endpoints = sorted(API_ROUTES) + [name for _, name in API_PATTERNS] + ["/api/other"]
    for ep in endpoints:
        HTTP_REQUEST_DURATION.labels("backend", ep)
        HTTP_UPSTREAM_DURATION.labels("backend", ep)
    for ep in ("/assets/*", "/spa"):
        HTTP_REQUEST_DURATION.labels("frontend", ep)
    for ep in sorted(AI_ROUTES) + ["/ai/other"]:
        HTTP_REQUEST_DURATION.labels("ai", ep)
        HTTP_UPSTREAM_DURATION.labels("ai", ep)
    WS_SESSION_DURATION.labels("/api/chat/ws")
    for p in PROBES:
        SERVICE_UP.labels(p["name"]).set(0)


if __name__ == "__main__":
    preinit_series()
    start_http_server(METRICS_PORT)
    print(f"stack-exporter: metrics on :{METRICS_PORT}, syslog on :{SYSLOG_PORT}/udp")
    threading.Thread(target=run_syslog_server, daemon=True).start()
    probe_loop()
"""Collect service health, Nginx connections and HTTP traffic for Prometheus."""

import json
import os
import re
import socket
import threading
import time
import urllib.error
import urllib.request
from http.client import HTTPException

from prometheus_client import Counter, Gauge, Histogram, start_http_server

# Settings
NGINX_HOST = os.getenv("NGINX_HOST", "frontend")
SYSLOG_PORT = int(os.getenv("SYSLOG_PORT", "5140"))
METRICS_PORT = int(os.getenv("METRICS_PORT", "9100"))
PROBE_INTERVAL = int(os.getenv("PROBE_INTERVAL", "10"))

PROBES = {
    "homepage": f"http://{NGINX_HOST}:80/health/page",
    "nginx": f"http://{NGINX_HOST}:80/health/live",
    "backend": "http://backend:3000/health/live",
    "backend_ready": "http://backend:3000/health/ready",
    "ai": "http://ai-service:8000/health",
    "ai_gateway": "http://ai-gateway:8003/health",
    "ollama": "http://ollama:11434/api/tags",
}
STUB_STATUS_URL = f"http://{NGINX_HOST}:8081/stub_status"


# Service health metrics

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


# HTTP traffic metrics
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


# Nginx connection metrics
NGINX_UP = Gauge("nginx_up", "1 if nginx stub_status is reachable")
NGINX_ACTIVE_CONNS = Gauge("nginx_connections_active", "Active client connections")
NGINX_READING = Gauge("nginx_connections_reading", "Connections reading the request")
NGINX_WRITING = Gauge("nginx_connections_writing", "Connections writing the response")
NGINX_WAITING = Gauge("nginx_connections_waiting", "Idle keep-alive connections")


# Health checks

def gateway_is_healthy(body):
    try:
        health = json.loads(body)
    except ValueError:
        return False

    if not isinstance(health, dict) or health.get("status") != "ok":
        return False
    return health.get("redis_reachable") is True and health.get("ai_service_reachable") is True


def http_probe(name, url):
    start = time.perf_counter()
    healthy = False

    try:
        with urllib.request.urlopen(url, timeout=2) as response:
            status = response.status
            if name == "homepage":
                healthy = b'id="root"' in response.read(65536)
            elif name == "ai_gateway":
                healthy = gateway_is_healthy(response.read(65536))
            else:
                healthy = True
    except urllib.error.HTTPError as error:
        status = error.code
    except (OSError, HTTPException):
        status = 0

    if status:
        SERVICE_PING_LATENCY.labels(name).observe(time.perf_counter() - start)
    SERVICE_PROBE_STATUS.labels(name).set(status)
    is_up = healthy and 200 <= status < 300
    SERVICE_UP.labels(name).set(1 if is_up else 0)


def scrape_stub_status():
    try:
        with urllib.request.urlopen(STUB_STATUS_URL, timeout=2) as response:
            text = response.read().decode()
    except (OSError, HTTPException, UnicodeError):
        NGINX_UP.set(0)
        return

    # Nginx reports "Active connections: 5" and "Reading: 1 Writing: 1 Waiting: 3".
    counts = dict(re.findall(r"(Active connections|Reading|Writing|Waiting):\s*(\d+)", text))
    if len(counts) != 4:
        NGINX_UP.set(0)
        return

    NGINX_UP.set(1)
    NGINX_ACTIVE_CONNS.set(int(counts["Active connections"]))
    NGINX_READING.set(int(counts["Reading"]))
    NGINX_WRITING.set(int(counts["Writing"]))
    NGINX_WAITING.set(int(counts["Waiting"]))


# Group requests by route so each user or topic doesn't create a new metric.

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
PRACTICE_PATH = "/api/v1/talent/practice/"
AI_ROUTE = "/api/ai/ask"
KNOWN_METHODS = {"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"}


def classify(uri):
    path = uri.split("?", 1)[0].rstrip("/")

    if path == AI_ROUTE:
        return "ai", path
    if path in API_ROUTES:
        return "backend", path
    if path.startswith(PRACTICE_PATH) and "/" not in path.removeprefix(PRACTICE_PATH):
        return "backend", PRACTICE_PATH + ":topicId"
    if path.startswith("/api") or path.startswith("/health"):
        return "backend", "/api/other"
    if path.startswith("/assets/"):
        return "frontend", "/assets/*"
    return "frontend", "/spa"


def parse_upstream_time(value):
    # Nginx can report several times when it retries a request.
    if not value or value == "-":
        return None
    times = []
    for part in str(value).replace(":", ",").split(","):
        part = part.strip()
        if part and part != "-":
            times.append(float(part))
    return sum(times) if times else None


# Nginx sends one JSON log per request over UDP.

def handle_line(raw: bytes):
    text = raw.decode("utf-8", errors="ignore")
    start = text.find("{")
    if start == -1:
        LOG_PARSE_ERRORS.inc()
        return
    try:
        log = json.loads(text[start:])
        method = str(log.get("method", "GET")).upper()
        if method not in KNOWN_METHODS:
            method = "OTHER"
        status = int(log.get("status", 0))
        layer, endpoint = classify(str(log.get("uri", "/")))
        request_time = float(log.get("request_time", 0.0))
        upstream = parse_upstream_time(log.get("upstream_time"))
        sent = max(int(log.get("bytes", 0) or 0), 0)
    except (ValueError, TypeError):
        LOG_PARSE_ERRORS.inc()
        return

    HTTP_REQUESTS_TOTAL.labels(layer, method, endpoint, str(status)).inc()
    HTTP_RESPONSE_BYTES.labels(layer, endpoint).inc(sent)

    if status == 101:
        # WebSocket: request_time is the whole session, keep it out of latency
        WS_SESSION_DURATION.labels(endpoint).observe(request_time)
        return

    HTTP_REQUEST_DURATION.labels(layer, endpoint).observe(request_time)
    if upstream is not None:
        HTTP_UPSTREAM_DURATION.labels(layer, endpoint).observe(upstream)


def run_syslog_server():
    # Allow a larger queue for bursts of requests if the system supports it.
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 4 * 1024 * 1024)
    except OSError:
        pass
    sock.bind(("0.0.0.0", SYSLOG_PORT))
    while True:
        data, _addr = sock.recvfrom(65535)
        handle_line(data)


def initialize_metrics():
    """Show zero values before the first request arrives."""
    for name in PROBES:
        SERVICE_UP.labels(name).set(0)

    for route in sorted(API_ROUTES) + [PRACTICE_PATH + ":topicId", "/api/other"]:
        HTTP_REQUEST_DURATION.labels("backend", route)
        HTTP_UPSTREAM_DURATION.labels("backend", route)

    HTTP_REQUEST_DURATION.labels("frontend", "/assets/*")
    HTTP_REQUEST_DURATION.labels("frontend", "/spa")
    HTTP_REQUEST_DURATION.labels("ai", AI_ROUTE)
    HTTP_UPSTREAM_DURATION.labels("ai", AI_ROUTE)
    WS_SESSION_DURATION.labels("/api/chat/ws")


if __name__ == "__main__":
    initialize_metrics()
    start_http_server(METRICS_PORT)

    # Listen for requests continuously while we check services every few seconds.
    threading.Thread(target=run_syslog_server, daemon=True).start()
    print(f"stack-exporter: metrics on :{METRICS_PORT}, syslog on :{SYSLOG_PORT}/udp")

    while True:
        for name, url in PROBES.items():
            http_probe(name, url)
        scrape_stub_status()
        time.sleep(PROBE_INTERVAL)

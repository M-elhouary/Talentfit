import json
import os
import re
import socket
import threading
import time
import urllib.request
from http.client import HTTPException

from prometheus_client import Counter, Gauge, Histogram, start_http_server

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


SERVICE_UP = Gauge(
    "app_service_up", "1 if HTTP status and any content check passed, else 0", ["service"]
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

NGINX_UP = Gauge("nginx_up", "1 if nginx stub_status is reachable")
NGINX_ACTIVE_CONNS = Gauge("nginx_connections_active", "Active client connections")


def gateway_is_healthy(body):
    try:
        health = json.loads(body)
    except ValueError:
        return False

    if not isinstance(health, dict) or health.get("status") != "ok":
        return False
    return health.get("redis_reachable") is True and health.get("ai_service_reachable") is True


def http_probe(name, url):
    try:
        with urllib.request.urlopen(url, timeout=2) as response:
            healthy = 200 <= response.status < 300
            if name == "homepage":
                healthy = healthy and b'id="root"' in response.read(65536)
            elif name == "ai_gateway":
                healthy = healthy and gateway_is_healthy(response.read(65536))
    except (OSError, HTTPException):
        healthy = False

    SERVICE_UP.labels(name).set(int(healthy))


def scrape_stub_status():
    try:
        with urllib.request.urlopen(STUB_STATUS_URL, timeout=2) as response:
            match = re.search(rb"Active connections:\s*(\d+)", response.read())
    except (OSError, HTTPException):
        match = None

    NGINX_UP.set(int(match is not None))
    if match:
        NGINX_ACTIVE_CONNS.set(int(match[1]))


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
    "/api/chat/ws",
}
AI_ROUTE = "/api/v1/interview/topics/:topicId/training/messages"
KNOWN_METHODS = {"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"}


def classify(uri):
    path = uri.split("?", 1)[0].rstrip("/")

    if re.fullmatch(r"/api/v1/interview/topics/[^/]+/training/messages", path):
        return "ai", AI_ROUTE
    if path in API_ROUTES:
        return "backend", path
    if path == "/api" or path.startswith("/api/"):
        return "backend", "/api/other"
    if path.startswith("/assets/"):
        return "frontend", "/assets/*"
    return "frontend", "/spa"


def parse_upstream_time(value):
    if not value or value == "-":
        return None
    times = []
    for part in str(value).replace(":", ",").split(","):
        part = part.strip()
        if part and part != "-":
            times.append(float(part))
    return sum(times) if times else None


def handle_line(raw: bytes):
    start = raw.find(b"{")
    if start == -1:
        return
    try:
        log = json.loads(raw[start:])
        method = str(log.get("method", "GET")).upper()
        if method not in KNOWN_METHODS:
            method = "OTHER"
        status = int(log["status"])
        layer, endpoint = classify(str(log.get("uri", "/")))
        request_time = float(log.get("request_time", 0.0))
        upstream = parse_upstream_time(log.get("upstream_time"))
    except (KeyError, ValueError, TypeError, OverflowError):
        return

    HTTP_REQUESTS_TOTAL.labels(layer, method, endpoint, str(status)).inc()

    if status == 101:
        return

    HTTP_REQUEST_DURATION.labels(layer, endpoint).observe(request_time)
    if upstream is not None:
        HTTP_UPSTREAM_DURATION.labels(layer, endpoint).observe(upstream)


def run_syslog_server():
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 4 * 1024 * 1024)
    except OSError:
        pass
    sock.bind(("0.0.0.0", SYSLOG_PORT))
    while True:
        handle_line(sock.recv(65535))


def initialize_metrics():
    for name in PROBES:
        SERVICE_UP.labels(name).set(0)

    for route in API_ROUTES | {"/api/other"}:
        HTTP_REQUEST_DURATION.labels("backend", route)
        HTTP_UPSTREAM_DURATION.labels("backend", route)

    HTTP_REQUEST_DURATION.labels("frontend", "/assets/*")
    HTTP_REQUEST_DURATION.labels("frontend", "/spa")

    for status in ("200", "500", "502", "503", "504"):
        HTTP_REQUESTS_TOTAL.labels("ai", "POST", AI_ROUTE, status)

    HTTP_REQUEST_DURATION.labels("ai", AI_ROUTE)
    HTTP_UPSTREAM_DURATION.labels("ai", AI_ROUTE)


if __name__ == "__main__":
    initialize_metrics()
    start_http_server(METRICS_PORT)

    threading.Thread(target=run_syslog_server, daemon=True).start()
    print(f"stack-exporter: metrics on :{METRICS_PORT}, syslog on :{SYSLOG_PORT}/udp")

    while True:
        for name, url in PROBES.items():
            http_probe(name, url)
        scrape_stub_status()
        time.sleep(PROBE_INTERVAL)

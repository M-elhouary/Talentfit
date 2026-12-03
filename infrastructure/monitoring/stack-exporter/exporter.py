import json
import re
import socket
import socketserver
import threading
import time
import urllib.request
from prometheus_client import Counter, Gauge, Histogram, start_http_server

# ==========================================
# 1. PROMETHEUS METRICS DEFINITIONS
# ==========================================
SERVICE_UP = Gauge(
    "app_service_up",
    "1 if service is reachable, 0 if down",
    ["service"]
)

SERVICE_PING_LATENCY = Histogram(
    "app_service_ping_seconds",
    "TCP/HTTP health probe latency in seconds",
    ["service"],
    buckets=[0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0]
)

HTTP_REQUESTS_TOTAL = Counter(
    "app_http_requests_total",
    "Total HTTP requests routed through Nginx",
    ["layer", "method", "endpoint", "status"]
)

HTTP_REQUEST_DURATION = Histogram(
    "app_http_request_duration_seconds",
    "HTTP request latency observed by Nginx",
    ["layer", "endpoint"],
    buckets=[0.02, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 15.0, 30.0]
)

NGINX_ACTIVE_CONNS = Gauge(
    "nginx_connections_active",
    "Active client connections in Nginx"
)

# ==========================================
# 2. HELPERS (Route Normalization & Layer)
# ==========================================
UUID_RE = re.compile(r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")
NUM_ID_RE = re.compile(r"/\d+(?=/|$)")

def normalize_endpoint(raw_uri: str) -> str:
    path = raw_uri.split("?")[0]
    path = UUID_RE.sub(":uuid", path)
    path = NUM_ID_RE.sub("/:id", path)
    return path or "/"

def detect_layer(path: str) -> str:
    # Baddel had prefixes 3la 7sab routes dyal AI f project dyalk
    if path.startswith("/api/chat") or path.startswith("/api/ai"):
        return "ai"
    if path.startswith("/api"):
        return "backend"
    return "frontend"

# ==========================================
# 3. UDP SYSLOG LISTENER (Nginx JSON Logs)
# ==========================================
class NginxSyslogHandler(socketserver.BaseRequestHandler):
    def handle(self):
        raw_msg = self.request[0].decode("utf-8", errors="ignore").strip()
        json_start = raw_msg.find("{")
        if json_start == -1:
            return

        try:
            data = json.loads(raw_msg[json_start:])
            method = data.get("method", "GET")
            status = str(data.get("status", 200))
            endpoint = normalize_endpoint(data.get("uri", "/"))
            layer = detect_layer(endpoint)
            req_time = float(data.get("request_time", 0.0))

            HTTP_REQUESTS_TOTAL.labels(
                layer=layer,
                method=method,
                endpoint=endpoint,
                status=status
            ).inc()

            HTTP_REQUEST_DURATION.labels(
                layer=layer,
                endpoint=endpoint
            ).observe(req_time)

        except Exception:
            pass  # Ignore malformed log lines

def run_syslog_server():
    server = socketserver.ThreadingUDPServer(("0.0.0.0", 5140), NginxSyslogHandler)
    server.serve_forever()

# ==========================================
# 4. BACKGROUND PROBES (Services + Nginx)
# ==========================================
TARGETS = [
    {"name": "frontend", "host": "nginx", "port": 80},
    {"name": "backend", "host": "backend", "port": 3000},
    {"name": "ai", "host": "ai-service", "port": 8000},
]

def probe_services():
    while True:
        # A. Check TCP reachability & latency for Frontend, Backend, AI
        for t in TARGETS:
            start = time.perf_counter()
            try:
                with socket.create_connection((t["host"], t["port"]), timeout=2.0):
                    SERVICE_UP.labels(service=t["name"]).set(1)
                    SERVICE_PING_LATENCY.labels(service=t["name"]).observe(time.perf_counter() - start)
            except Exception:
                SERVICE_UP.labels(service=t["name"]).set(0)

        # B. Scrape Nginx stub_status
        try:
            with urllib.request.urlopen("http://nginx:8081/stub_status", timeout=2.0) as resp:
                text = resp.read().decode("utf-8")
                match = re.search(r"Active connections:\s+(\d+)", text)
                if match:
                    NGINX_ACTIVE_CONNS.set(int(match.group(1)))
        except Exception:
            pass

        time.sleep(10)

# ==========================================
# 5. MAIN ENTRYPOINT
# ==========================================
if __name__ == "__main__":
    start_http_server(9100)  # Prometheus scrapes http://python-exporter:9100/metrics
    print("Python Custom Exporter running on :9100 (metrics) and :5140/udp (syslog)")

    threading.Thread(target=run_syslog_server, daemon=True).start()
    probe_services()
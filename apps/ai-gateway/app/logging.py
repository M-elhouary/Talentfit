import json
import logging
from logging.handlers import RotatingFileHandler
from time import perf_counter

from fastapi import Request

from .config import settings

logger = logging.getLogger("ai-gateway")
logger.setLevel(settings.log_level.upper())
logger.propagate = False
logger.addHandler(logging.StreamHandler())
if settings.log_file:
    logger.addHandler(RotatingFileHandler(settings.log_file, maxBytes=10_000_000, backupCount=3))


def log_request(request: Request, status: int, started: float) -> None:
    level = logging.ERROR if status >= 500 else logging.INFO
    event = {
        "level": logging.getLevelName(level),
        "request_id": request.state.request_id,
        "user_id": getattr(request.state, "user_id", None),
        "method": request.method,
        "route": request.url.path if request.url.path in ("/health", "/v1/ask") else "unknown",
        "status_code": status,
        "latency_ms": round((perf_counter() - started) * 1000, 2),
    }
    logger.log(level, json.dumps(event))

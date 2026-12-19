"""JSON logging for the AI service."""

from contextvars import ContextVar, Token
from datetime import datetime, timezone
import json
import logging
import os
from pathlib import Path
import re
import sys
from typing import Any
import uuid


SERVICE_NAME = "ai-service"
_REQUEST_ID: ContextVar[str | None] = ContextVar("ai_service_request_id", default=None)
_REQUEST_ID_PATTERN = re.compile(r"[\x21-\x7e]{1,128}\Z")
_OPTIONAL_FIELDS = (
    "provider",
    "model",
    "retrieval_ms",
    "generation_ms",
    "embedding_ms",
    "grounded",
    "error_type",
    "provider_status_code",
    "retrieved_chunks",
    "documents",
    "indexed",
    "skipped",
    "chunks",
)


class JsonLineFormatter(logging.Formatter):
    """Format each log record as one JSON object with stable required fields."""

    def format(self, record: logging.LogRecord) -> str:
        event_fields: dict[str, Any] = getattr(record, "event_fields", {})
        payload: dict[str, Any] = {
            "timestamp": datetime.now(timezone.utc)
            .isoformat(timespec="milliseconds")
            .replace("+00:00", "Z"),
            "service": SERVICE_NAME,
            "level": record.levelname.lower(),
            "request_id": _REQUEST_ID.get(),
            "method": None,
            "route": None,
            "status_code": None,
            "latency_ms": None,
            "message": record.getMessage(),
        }
        for field in ("method", "route", "status_code", "latency_ms"):
            if field in event_fields:
                payload[field] = event_fields[field]
        for field in _OPTIONAL_FIELDS:
            if field in event_fields:
                payload[field] = event_fields[field]
        return json.dumps(payload, ensure_ascii=False, allow_nan=False)


logger = logging.getLogger("talentfit.ai_service")


def configure_logging(log_file: str | None = None) -> None:
    """Configure JSON logs on stdout and, when provided, an append-only file."""
    logger.setLevel(logging.INFO)
    logger.propagate = False
    for handler in logger.handlers[:]:
        logger.removeHandler(handler)
        handler.close()

    formatter = JsonLineFormatter()
    stream_handler = logging.StreamHandler(sys.stdout)
    stream_handler.setFormatter(formatter)
    logger.addHandler(stream_handler)

    if log_file:
        log_path = Path(log_file)
        log_path.parent.mkdir(parents=True, exist_ok=True)
        file_handler = logging.FileHandler(log_path, encoding="utf-8")
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)


def log_event(
    level: int,
    message: str,
    **fields: Any,
) -> None:
    """Log a fixed, non-sensitive event with only explicitly approved fields."""
    event_fields = {
        key: value
        for key, value in fields.items()
        if key in _OPTIONAL_FIELDS
        or key in {"method", "route", "status_code", "latency_ms"}
    }
    logger.log(level, message, extra={"event_fields": event_fields})


def request_id_from_header(value: str | None) -> str:
    """Keep a safe incoming correlation ID or generate one if it is invalid."""
    if value and _REQUEST_ID_PATTERN.fullmatch(value):
        return value
    return uuid.uuid4().hex


def set_request_id(request_id: str) -> Token[str | None]:
    return _REQUEST_ID.set(request_id)


def reset_request_id(token: Token[str | None]) -> None:
    _REQUEST_ID.reset(token)


configure_logging(os.getenv("LOG_FILE"))

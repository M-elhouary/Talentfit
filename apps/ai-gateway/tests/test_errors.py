"""Tests for gateway error types and upstream status mapping."""
import pytest

from app.errors import (
    BadRequestError,
    GatewayError,
    RateLimitedError,
    RequestValidationError,
    UnauthorizedError,
    UpstreamBadResponseError,
    UpstreamTimeoutError,
    UpstreamUnavailableError,
    map_upstream_status,
)


@pytest.mark.parametrize(
    "error_cls,status_code,error_code",
    [
        (GatewayError, 500, "internal_error"),
        (BadRequestError, 400, "bad_request"),
        (UnauthorizedError, 401, "unauthorized"),
        (RequestValidationError, 422, "validation_error"),
        (RateLimitedError, 429, "rate_limited"),
        (UpstreamBadResponseError, 502, "ai_bad_response"),
        (UpstreamUnavailableError, 503, "ai_service_unavailable"),
        (UpstreamTimeoutError, 504, "ai_service_timeout"),
    ],
)
def test_error_classes_have_expected_status_and_code(error_cls, status_code, error_code):
    err = error_cls(request_id="req-1")
    assert err.status_code == status_code
    assert err.error_code == error_code
    assert err.request_id == "req-1"
    assert err.message  # default message is not empty


def test_custom_message_overrides_default():
    err = BadRequestError(request_id="req-1", message="Missing X-User-Id header")
    assert err.message == "Missing X-User-Id header"


def test_rate_limited_carries_retry_after():
    err = RateLimitedError(request_id="req-1", retry_after=30)
    response = err.to_response()
    assert response.error == "rate_limited"
    assert response.retry_after == 30
    assert response.request_id == "req-1"


@pytest.mark.parametrize(
    "upstream_status,expected_cls,expected_status",
    [
        (422, RequestValidationError, 422),
        (502, UpstreamBadResponseError, 502),
        (503, UpstreamUnavailableError, 503),
        (504, UpstreamTimeoutError, 504),
        (500, UpstreamBadResponseError, 502),  # unknown upstream error -> 502
    ],
)
def test_map_upstream_status(upstream_status, expected_cls, expected_status):
    err = map_upstream_status(upstream_status, request_id="req-1")
    assert isinstance(err, expected_cls)
    assert err.status_code == expected_status

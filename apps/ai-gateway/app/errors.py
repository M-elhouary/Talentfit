"""Custom exceptions and HTTP error mapping for the AI Gateway."""

from .models import ErrorResponse

class GatewayError(Exception):
    status_code: int = 500
    error_code: str = "internal_error"
    default_message: str = "The AI gateway encountered an internal error."


    def __init__(self, request_id: str, message: str | None = None, retry_after: int | None = None):
        self.request_id = request_id
        self.message = message or self.default_message
        self.retry_after = retry_after
        super().__init__(self.message)

    def to_response(self) -> ErrorResponse:
        return ErrorResponse(
            error=self.error_code,
            message=self.message,
            request_id=self.request_id,
            retry_after=self.retry_after,
        )



class BadRequestError(GatewayError):
    status_code = 400
    error_code = "bad_request"
    default_message = "The request could not be understood."


class UnauthorizedError(GatewayError):
    status_code = 401
    error_code = "unauthorized"
    default_message = "Invalid or missing credentials."


class RequestValidationError(GatewayError):
    status_code = 422
    error_code = "validation_error"
    default_message = "The request data is invalid."


class RateLimitedError(GatewayError):
    status_code = 429
    error_code = "rate_limited"
    default_message = "Too many requests. Please retry later."


class UpstreamBadResponseError(GatewayError):
    status_code = 502
    error_code = "ai_bad_response"
    default_message = "The AI service returned an invalid response."


class UpstreamUnavailableError(GatewayError):
    status_code = 503
    error_code = "ai_service_unavailable"   # same code as the contract example
    default_message = "The AI service is temporarily unavailable."


class UpstreamTimeoutError(GatewayError):
    status_code = 504
    error_code = "ai_service_timeout"
    default_message = "The AI service did not respond in time. Please retry later."


def map_upstream_status(status_code: int, request_id: str, message: str | None = None) -> GatewayError:
    """Translate an ai-service HTTP status into a gateway error."""
    if status_code == 422:
        return RequestValidationError(request_id=request_id, message=message)
    if status_code == 503:
        return UpstreamUnavailableError(request_id=request_id, message=message)
    if status_code == 504:
        return UpstreamTimeoutError(request_id=request_id, message=message)
    # 502 and anything else unexpected from upstream
    return UpstreamBadResponseError(request_id=request_id, message=message)
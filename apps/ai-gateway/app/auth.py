
from secrets import compare_digest

from .config import settings
from .errors import BadRequestError, UnauthorizedError


def authenticate(
    internal_token: str | None,
    user_id: str | None,
    request_id: str,
) -> str:
    """Validate the internal token and return the trusted user ID."""

    if not internal_token or not settings.internal_token.strip():
        raise UnauthorizedError(request_id=request_id)

    if not compare_digest(
        internal_token.encode(),
        settings.internal_token.encode(),
    ):
        raise UnauthorizedError(request_id=request_id)

    if not user_id or not user_id.strip():
        raise BadRequestError(
            request_id=request_id,
            message="Missing X-User-Id header.",
        )

    return user_id.strip()
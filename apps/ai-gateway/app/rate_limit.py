
from redis.asyncio import Redis

from .config import settings
from .errors import RateLimitedError


RATE_LIMIT_SCRIPT = """
local count = redis.call('INCR', KEYS[1])

if count == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[1])
end

local ttl = redis.call('TTL', KEYS[1])

return {count, ttl}
"""


async def check_limit(
    redis: Redis,
    key: str,
    limit: int,
    window: int,
    request_id: str,
) -> None:
    """Increment a counter and reject requests exceeding the limit."""

    count, ttl = await redis.eval(
        RATE_LIMIT_SCRIPT,
        1,
        key,
        window,
    )

    if count > limit:
        raise RateLimitedError(
            request_id=request_id,
            retry_after=max(ttl, 1),
        )
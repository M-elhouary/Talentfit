from redis.asyncio import Redis

from .config import settings
from .errors import RateLimitedError


RATE_LIMIT_SCRIPT = """
local count = redis.call('INCR', KEYS[1])
if count == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return {count, redis.call('TTL', KEYS[1])}
"""


async def check_limit(
    redis: Redis,
    key: str,
    limit: int,
    window: int,
    request_id: str,
) -> None:
    """Increment a counter and reject requests exceeding the limit."""

    count, ttl = await redis.eval(RATE_LIMIT_SCRIPT, 1, key, window)
    if count > limit:
        raise RateLimitedError(request_id, retry_after=max(ttl, 1))


async def check_user_limits(redis: Redis, user_id: str, request_id: str) -> None:
    prefix = f"ratelimit:gateway:user:{user_id}"
    await check_limit(redis, f"{prefix}:minute", settings.rate_limit_user_per_min, 60, request_id)
    await check_limit(redis, f"{prefix}:hour", settings.rate_limit_user_per_hour, 3600, request_id)
    await check_limit(redis, "ratelimit:gateway:global", settings.rate_limit_global_per_min, 60, request_id)


async def check_anonymous_limit(redis: Redis, host: str, request_id: str) -> None:
    await check_limit(
        redis, f"ratelimit:gateway:anon:{host}", settings.rate_limit_anon_per_min, 60, request_id
    )

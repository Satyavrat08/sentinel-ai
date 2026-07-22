"""Redis caching layer with TTL and invalidation."""

import json
import logging
from collections.abc import Awaitable, Callable
from functools import wraps
from typing import Any, TypeVar

from app.core.redis import get_redis

logger = logging.getLogger("sentinel.cache")

T = TypeVar("T")

DEFAULT_TTL = 60


async def cache_get(key: str) -> Any | None:
    try:
        redis = get_redis()
        raw = await redis.get(key)
        if raw is None:
            return None
        return json.loads(raw)
    except Exception:
        logger.exception("Cache get failed for %s", key)
        return None


async def cache_set(key: str, value: Any, ttl: int = DEFAULT_TTL) -> None:
    try:
        redis = get_redis()
        await redis.setex(key, ttl, json.dumps(value, default=str))
    except Exception:
        logger.exception("Cache set failed for %s", key)


async def cache_delete_pattern(pattern: str) -> None:
    try:
        redis = get_redis()
        keys = [k async for k in redis.scan_iter(match=pattern)]
        if keys:
            await redis.delete(*keys)
    except Exception:
        logger.exception("Cache delete failed for pattern %s", pattern)


def cached(key_prefix: str, ttl: int = DEFAULT_TTL):
    def decorator(fn: Callable[..., Awaitable[T]]) -> Callable[..., Awaitable[T]]:
        @wraps(fn)
        async def wrapper(*args: Any, **kwargs: Any) -> T:
            key_parts = [key_prefix]
            key_parts.extend(str(a) for a in args[1:])
            key_parts.extend(f"{k}={v}" for k, v in sorted(kwargs.items()))
            cache_key = ":".join(key_parts)

            hit = await cache_get(cache_key)
            if hit is not None:
                return hit

            result = await fn(*args, **kwargs)
            await cache_set(cache_key, result, ttl)
            return result

        return wrapper

    return decorator

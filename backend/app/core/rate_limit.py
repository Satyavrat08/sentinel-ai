"""Redis-backed API rate limiting middleware."""

import logging
import time

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.responses import JSONResponse

from app.core.config import settings
from app.core.redis import get_redis

logger = logging.getLogger("sentinel.rate_limit")

AUTH_PATHS = {"/api/v1/auth/login", "/api/v1/auth/register", "/api/v1/auth/refresh"}


class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        if not settings.RATE_LIMIT_ENABLED:
            return await call_next(request)

        client_ip = request.client.host if request.client else "unknown"
        path = request.url.path

        if path in AUTH_PATHS:
            limit = settings.RATE_LIMIT_AUTH_PER_MINUTE
            window = 60
            key = f"sentinel:rl:auth:{client_ip}"
        else:
            limit = settings.RATE_LIMIT_PER_MINUTE
            window = 60
            key = f"sentinel:rl:api:{client_ip}"

        try:
            redis = get_redis()
            now = int(time.time())
            bucket = f"{key}:{now // window}"
            count = await redis.incr(bucket)
            if count == 1:
                await redis.expire(bucket, window + 1)
            if count > limit:
                logger.warning("Rate limit exceeded for %s on %s", client_ip, path)
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded. Please try again later."},
                    headers={"Retry-After": str(window)},
                )
        except Exception:
            logger.exception("Rate limit check failed — allowing request")

        return await call_next(request)

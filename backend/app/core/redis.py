import redis.asyncio as aioredis

from app.core.config import settings
from app.core.retry import retry_async

redis_client: aioredis.Redis | None = None


async def connect_redis() -> None:
    global redis_client

    async def _connect():
        global redis_client
        redis_client = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
        await redis_client.ping()

    await retry_async(_connect, label="Redis connect")


async def close_redis() -> None:
    global redis_client
    if redis_client:
        await redis_client.close()
    redis_client = None


def get_redis() -> aioredis.Redis:
    if redis_client is None:
        raise RuntimeError("Redis not initialized")
    return redis_client

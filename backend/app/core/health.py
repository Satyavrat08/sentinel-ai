"""Health and readiness checks."""

from app.core.database import db, client as mongo_client
from app.core.redis import redis_client


async def check_mongodb() -> tuple[bool, str]:
    if mongo_client is None or db is None:
        return False, "not connected"
    try:
        await mongo_client.admin.command("ping")
        return True, "ok"
    except Exception as exc:
        return False, str(exc)


async def check_redis() -> tuple[bool, str]:
    if redis_client is None:
        return False, "not connected"
    try:
        await redis_client.ping()
        return True, "ok"
    except Exception as exc:
        return False, str(exc)

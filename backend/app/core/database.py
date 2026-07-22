from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.core.config import settings
from app.core.retry import retry_async

client: AsyncIOMotorClient | None = None
db: AsyncIOMotorDatabase | None = None


async def connect_db() -> None:
    global client, db

    async def _connect():
        global client, db
        client = AsyncIOMotorClient(settings.MONGODB_URL)
        await client.admin.command("ping")
        db = client[settings.MONGODB_DB_NAME]

    await retry_async(_connect, label="MongoDB connect")


async def close_db() -> None:
    global client, db
    if client:
        client.close()
    client = None
    db = None


def get_database() -> AsyncIOMotorDatabase:
    if db is None:
        raise RuntimeError("Database not initialized")
    return db

"""Shared test fixtures with in-memory MongoDB and Redis."""

from datetime import datetime, timezone

import pytest
import pytest_asyncio
from bson import ObjectId
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from mongomock_motor import AsyncMongoMockClient

import app.core.database as db_module
import app.core.redis as redis_module
from app.api.router import api_router
from app.core.config import settings
from app.core.security import create_access_token, get_password_hash


@pytest_asyncio.fixture
async def mock_db():
    client = AsyncMongoMockClient()
    database = client["sentinel_test"]
    db_module.client = client
    db_module.db = database
    yield database
    db_module.client = None
    db_module.db = None


@pytest_asyncio.fixture
async def mock_redis():
    import fakeredis.aioredis

    redis = fakeredis.aioredis.FakeRedis(decode_responses=True)
    redis_module.redis_client = redis
    yield redis
    await redis.aclose()
    redis_module.redis_client = None


@pytest_asyncio.fixture
async def test_app(mock_db, mock_redis):
    """Lightweight app without lifespan (uses mocked DB/Redis from fixtures)."""
    application = FastAPI(title="SENTINEL AI Test")

    @application.get("/health")
    async def health():
        return {"status": "healthy", "service": "sentinel-ai-backend"}

    application.include_router(api_router, prefix=settings.API_PREFIX)
    return application


@pytest_asyncio.fixture
async def client(test_app):
    transport = ASGITransport(app=test_app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest_asyncio.fixture
async def admin_user(mock_db):
    now = datetime.now(timezone.utc)
    user_id = ObjectId()
    await mock_db.users.insert_one({
        "_id": user_id,
        "email": "admin@sentinel.ai",
        "username": "admin",
        "hashed_password": get_password_hash("Admin@123"),
        "role": "admin",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    })
    return user_id


@pytest_asyncio.fixture
async def analyst_user(mock_db):
    now = datetime.now(timezone.utc)
    user_id = ObjectId()
    await mock_db.users.insert_one({
        "_id": user_id,
        "email": "analyst@sentinel.ai",
        "username": "analyst",
        "hashed_password": get_password_hash("Analyst@123"),
        "role": "analyst",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    })
    return user_id


@pytest_asyncio.fixture
async def viewer_user(mock_db):
    now = datetime.now(timezone.utc)
    user_id = ObjectId()
    await mock_db.users.insert_one({
        "_id": user_id,
        "email": "viewer@sentinel.ai",
        "username": "viewer",
        "hashed_password": get_password_hash("Viewer@123"),
        "role": "viewer",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    })
    return user_id


def auth_header(user_id: ObjectId, role: str) -> dict:
    token = create_access_token({"sub": str(user_id), "role": role})
    return {"Authorization": f"Bearer {token}"}


@pytest_asyncio.fixture
async def admin_headers(admin_user):
    return auth_header(admin_user, "admin")


@pytest_asyncio.fixture
async def analyst_headers(analyst_user):
    return auth_header(analyst_user, "analyst")


@pytest_asyncio.fixture
async def viewer_headers(viewer_user):
    return auth_header(viewer_user, "viewer")

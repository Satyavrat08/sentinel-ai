from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.gzip import GZipMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware

from app.api.router import api_router
from app.core.config import Environment, settings, validate_settings
from app.core.database import connect_db, close_db
from app.core.health import check_mongodb, check_redis
from app.core.logging_config import setup_logging
from app.core.middleware.security import SecurityHeadersMiddleware
from app.core.rate_limit import RateLimitMiddleware
from app.core.redis import connect_redis, close_redis
from app.websocket.handlers import websocket_router

setup_logging(settings.LOG_LEVEL)
logger = logging.getLogger("sentinel.api")


@asynccontextmanager
async def lifespan(app: FastAPI):
    validate_settings(settings)
    logger.info(
        "Starting SENTINEL AI backend (env=%s, cors=%s)",
        settings.ENVIRONMENT.value,
        settings.cors_origins_list or "development: all origins",
    )
    await connect_db()
    await connect_redis()
    yield
    logger.info("Shutting down — closing connections...")
    await close_redis()
    await close_db()
    logger.info("SENTINEL AI backend shutdown complete")


app = FastAPI(
    title="SENTINEL AI",
    description="Autonomous Security Agent for SOC Automation",
    version="1.2.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

if settings.ENABLE_GZIP:
    app.add_middleware(GZipMiddleware, minimum_size=500)

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RateLimitMiddleware)

if settings.trusted_hosts_list != ["*"]:
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.trusted_hosts_list)

if settings.ENVIRONMENT == Environment.DEVELOPMENT:
    app.add_middleware(
        CORSMiddleware,
        allow_origin_regex=r"https?://.*",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
else:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(api_router, prefix=settings.API_PREFIX)
app.include_router(websocket_router)


@app.get("/health")
async def health_check():
    """Liveness probe — process is running."""
    return {
        "status": "healthy",
        "service": "sentinel-ai-backend",
        "version": "1.2.0",
        "environment": settings.ENVIRONMENT.value,
    }


@app.get("/ready")
async def readiness_check():
    """Readiness probe — dependencies are reachable."""
    mongo_ok, mongo_msg = await check_mongodb()
    redis_ok, redis_msg = await check_redis()
    ready = mongo_ok and redis_ok
    body = {
        "status": "ready" if ready else "degraded",
        "checks": {
            "mongodb": {"ok": mongo_ok, "detail": mongo_msg},
            "redis": {"ok": redis_ok, "detail": redis_msg},
        },
    }
    return JSONResponse(status_code=200 if ready else 503, content=body)

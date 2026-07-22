from enum import Enum
from functools import lru_cache
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Environment(str, Enum):
    DEVELOPMENT = "development"
    STAGING = "staging"
    PRODUCTION = "production"


INSECURE_JWT_SECRETS = frozenset(
    {
        "change-me-in-production",
        "change-me-to-a-secure-random-string-in-production",
        "secret",
        "jwt-secret",
    }
)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    ENVIRONMENT: Environment = Environment.DEVELOPMENT

    # MongoDB (local: mongodb://localhost:27017 | Atlas: mongodb+srv://user:pass@cluster.mongodb.net)
    MONGODB_URL: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "sentinel_ai"

    # Redis (local: redis://localhost:6379/0 | cloud: rediss://default:pass@host:6379)
    REDIS_URL: str = "redis://localhost:6379/0"

    # JWT
    JWT_SECRET_KEY: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # OpenAI
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"

    # API
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    API_PREFIX: str = "/api/v1"
    # Public URL of this backend (optional, for docs/links): https://api.example.com
    API_PUBLIC_URL: str = ""

    # Frontend — primary CORS origin (Vercel, custom domain, etc.)
    FRONTEND_URL: str = ""
    # Additional comma-separated CORS origins
    CORS_ORIGINS: str = ""

    # Log ingestion
    LOG_INGESTION_API_KEY: str = "dev-ingestion-key"

    # Email
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = "alerts@sentinel.ai"

    # GeoIP
    GEOIP_API_URL: str = "http://ip-api.com/json"

    # Reports
    REPORTS_OUTPUT_DIR: str = "reports_output"

    # MFA
    MFA_ISSUER: str = "SENTINEL AI"

    # Rate limiting
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_PER_MINUTE: int = 100
    RATE_LIMIT_AUTH_PER_MINUTE: int = 10

    # Session
    SESSION_IDLE_TIMEOUT_MINUTES: int = 30

    # Cache TTL (seconds)
    CACHE_DASHBOARD_TTL: int = 30
    CACHE_THREAT_INTEL_TTL: int = 300

    # Logging
    LOG_LEVEL: str = "INFO"

    # Worker
    WORKER_BATCH_SIZE: int = 10
    WORKER_METRICS_KEY: str = "sentinel:worker:metrics"

    # Security
    TRUSTED_HOSTS: str = "*"
    ENABLE_GZIP: bool = True

    @field_validator("ENVIRONMENT", mode="before")
    @classmethod
    def normalize_environment(cls, v):
        if isinstance(v, str):
            return v.lower().strip()
        return v

    @property
    def cors_origins_list(self) -> List[str]:
        origins: List[str] = []
        if self.FRONTEND_URL.strip():
            origins.append(self.FRONTEND_URL.strip().rstrip("/"))
        for origin in self.CORS_ORIGINS.split(","):
            o = origin.strip().rstrip("/")
            if o and o not in origins:
                origins.append(o)
        return origins

    @property
    def trusted_hosts_list(self) -> List[str]:
        if not self.TRUSTED_HOSTS.strip() or self.TRUSTED_HOSTS.strip() == "*":
            return ["*"]
        return [h.strip() for h in self.TRUSTED_HOSTS.split(",") if h.strip()]

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == Environment.PRODUCTION

    @property
    def openai_enabled(self) -> bool:
        key = (self.OPENAI_API_KEY or "").strip()
        if not key or len(key) < 20 or not key.startswith("sk-"):
            return False
        lowered = key.lower()
        placeholders = (
            "sk-your-openai-api-key",
            "sk-xxxxxxxx",
            "sk-xxxx",
            "sk-placeholder",
            "sk-fake",
            "sk-test",
        )
        return not any(p in lowered for p in placeholders)


def validate_settings(cfg: Settings) -> None:
    """Raise on unsafe production configuration."""
    if not cfg.is_production:
        return

    secret = (cfg.JWT_SECRET_KEY or "").strip()
    if len(secret) < 32 or secret.lower() in INSECURE_JWT_SECRETS:
        raise RuntimeError(
            "Production requires JWT_SECRET_KEY to be a strong random string (32+ characters). "
            "Generate one with: openssl rand -hex 32"
        )

    if not cfg.cors_origins_list:
        raise RuntimeError(
            "Production requires FRONTEND_URL and/or CORS_ORIGINS to be set for CORS."
        )

    if cfg.LOG_INGESTION_API_KEY.strip() in ("", "dev-ingestion-key", "change-me-ingestion-key"):
        raise RuntimeError(
            "Production requires LOG_INGESTION_API_KEY to be set to a secure random value."
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

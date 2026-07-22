from typing import Annotated, Optional

from fastapi import Depends, Header, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import settings
from app.core.dependencies import get_current_user

bearer_scheme = HTTPBearer(auto_error=False)


async def get_ingestion_auth(
    credentials: Annotated[Optional[HTTPAuthorizationCredentials], Depends(bearer_scheme)] = None,
    x_api_key: Annotated[Optional[str], Header(alias="X-API-Key")] = None,
) -> dict:
    """Accept JWT bearer token or X-API-Key for log ingestion endpoints."""
    if x_api_key and x_api_key == settings.LOG_INGESTION_API_KEY:
        return {"type": "api_key", "id": "system"}

    if credentials:
        return await get_current_user(credentials)

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Valid JWT or X-API-Key required",
    )

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import get_current_user
from app.services.search_service import SearchService

router = APIRouter()
search_service = SearchService()


@router.get("")
async def global_search(
    current_user: Annotated[dict, Depends(get_current_user)],
    q: str = Query(..., min_length=1, max_length=100),
    limit: int = Query(15, ge=1, le=50),
):
    return await search_service.search(q, limit)

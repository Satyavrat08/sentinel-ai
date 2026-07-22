from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.dependencies import get_current_user, require_permission
from app.models.threat_intel import (
    ThreatCheckRequest,
    ThreatCheckResponse,
    ThreatIntelCreate,
    ThreatIntelResponse,
)
from app.services.threat_intel_service import ThreatIntelService

router = APIRouter()
threat_intel_service = ThreatIntelService()


@router.get("", response_model=list[ThreatIntelResponse])
async def list_iocs(current_user: Annotated[dict, Depends(get_current_user)]):
    return await threat_intel_service.list_iocs()


@router.post("", response_model=ThreatIntelResponse, status_code=201)
async def add_ioc(
    ioc: ThreatIntelCreate,
    current_user: Annotated[dict, Depends(require_permission("manage_threat_intel"))],
):
    return await threat_intel_service.add_ioc(ioc)


@router.post("/check", response_model=ThreatCheckResponse)
async def check_ioc(
    request: ThreatCheckRequest,
    current_user: Annotated[dict, Depends(get_current_user)],
):
    return await threat_intel_service.check(request)

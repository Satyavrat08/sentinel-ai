from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.dependencies import get_current_user
from app.services.dashboard_service import DashboardService

router = APIRouter()
dashboard_service = DashboardService()


@router.get("/overview")
async def dashboard_overview(current_user: Annotated[dict, Depends(get_current_user)]):
    return await dashboard_service.get_overview()


@router.get("/timeline")
async def attack_timeline(current_user: Annotated[dict, Depends(get_current_user)]):
    return await dashboard_service.get_attack_timeline()


@router.get("/threat-map")
async def threat_map(current_user: Annotated[dict, Depends(get_current_user)]):
    return await dashboard_service.get_threat_map()


@router.get("/incident-trend")
async def incident_trend(current_user: Annotated[dict, Depends(get_current_user)]):
    return await dashboard_service.get_incident_trend()

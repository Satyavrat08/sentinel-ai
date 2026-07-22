from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.dependencies import get_current_user, require_permission
from app.models.alert import AlertFilterParams, AlertResponse, AlertUpdate
from app.services.alert_service import AlertService

router = APIRouter()
alert_service = AlertService()


@router.get("", response_model=list[AlertResponse])
async def list_alerts(
    params: Annotated[AlertFilterParams, Depends()],
    current_user: Annotated[dict, Depends(get_current_user)],
):
    return await alert_service.list_alerts(params)


@router.get("/stats")
async def alert_stats(current_user: Annotated[dict, Depends(get_current_user)]):
    return await alert_service.get_stats()


@router.get("/{alert_id}", response_model=AlertResponse)
async def get_alert(
    alert_id: str,
    current_user: Annotated[dict, Depends(get_current_user)],
):
    try:
        return await alert_service.get_by_id(alert_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.patch("/{alert_id}", response_model=AlertResponse)
async def update_alert(
    alert_id: str,
    update: AlertUpdate,
    current_user: Annotated[dict, Depends(require_permission("update_alerts"))],
):
    try:
        return await alert_service.update(alert_id, update)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

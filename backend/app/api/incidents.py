from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.dependencies import get_current_user, require_permission
from app.models.incident import IncidentFilterParams, IncidentResponse
from app.services.incident_service import IncidentService

router = APIRouter()
incident_service = IncidentService()


@router.get("", response_model=list[IncidentResponse])
async def list_incidents(
    params: Annotated[IncidentFilterParams, Depends()],
    current_user: Annotated[dict, Depends(get_current_user)],
):
    return await incident_service.list_incidents(params)


@router.get("/{incident_id}", response_model=IncidentResponse)
async def get_incident(
    incident_id: str,
    current_user: Annotated[dict, Depends(get_current_user)],
):
    try:
        return await incident_service.get_by_id(incident_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/{incident_id}/investigate", response_model=IncidentResponse)
async def reinvestigate(
    incident_id: str,
    current_user: Annotated[dict, Depends(require_permission("update_alerts"))],
):
    try:
        return await incident_service.run_investigation(incident_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.dependencies import get_current_user
from app.core.ingestion_auth import get_ingestion_auth
from app.models.log import LogIngest, LogQueryParams, LogResponse
from app.services.log_collector import LogCollectorService

router = APIRouter()
log_service = LogCollectorService()


@router.post("/ingest", response_model=LogResponse, status_code=201)
async def ingest_log(
    log_data: LogIngest,
    _auth: Annotated[dict, Depends(get_ingestion_auth)],
):
    return await log_service.ingest(log_data)


@router.post("/ingest/bulk", status_code=201)
async def ingest_logs_bulk(
    logs: list[LogIngest],
    _auth: Annotated[dict, Depends(get_ingestion_auth)],
):
    results = await log_service.ingest_bulk(logs)
    return {"ingested": len(results), "logs": results}


@router.get("", response_model=list[LogResponse])
async def get_logs(
    params: Annotated[LogQueryParams, Depends()],
    current_user: Annotated[dict, Depends(get_current_user)],
):
    return await log_service.query(params)


@router.get("/{log_id}", response_model=LogResponse)
async def get_log(
    log_id: str,
    current_user: Annotated[dict, Depends(get_current_user)],
):
    try:
        return await log_service.get_by_id(log_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

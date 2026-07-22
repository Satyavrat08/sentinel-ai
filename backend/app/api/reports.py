from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.dependencies import get_current_user, require_permission
from app.models.report import ReportGenerateRequest, ReportResponse
from app.services.report_service import ReportService

router = APIRouter()
report_service = ReportService()


@router.post("/generate", response_model=ReportResponse, status_code=201)
async def generate_report(
    request: ReportGenerateRequest,
    current_user: Annotated[dict, Depends(require_permission("generate_reports"))],
):
    try:
        return await report_service.generate(request, current_user["id"])
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("", response_model=list[ReportResponse])
async def list_reports(current_user: Annotated[dict, Depends(get_current_user)]):
    return await report_service.list_reports()


@router.get("/{report_id}/download")
async def download_report(
    report_id: str,
    current_user: Annotated[dict, Depends(get_current_user)],
):
    try:
        return await report_service.download(report_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

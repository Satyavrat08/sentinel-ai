from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request

from app.core.dependencies import get_current_user, require_permission
from app.models.audit_log import AuditFilterParams, AuditLogResponse
from app.services.audit_service import AuditService

router = APIRouter()
audit_service = AuditService()


@router.get("", response_model=list[AuditLogResponse])
async def list_audit_logs(
    request: Request,
    current_user: Annotated[dict, Depends(require_permission("manage_users"))],
    action: str | None = None,
    user_id: str | None = None,
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
):
    filters = AuditFilterParams(
        action=action,  # type: ignore[arg-type]
        user_id=user_id,
        search=search,
        page=page,
        page_size=page_size,
    )
    return await audit_service.list_logs(filters)

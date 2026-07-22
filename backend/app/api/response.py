from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.dependencies import require_permission
from app.models.response_log import (
    BlockIPRequest,
    DisableUserRequest,
    ResponseLogResponse,
    SendAlertEmailRequest,
)
from app.services.response_engine import ResponseEngine
from app.utils.email import get_smtp_config

router = APIRouter()
response_engine = ResponseEngine()


@router.get("/email-config")
async def get_email_config(
    current_user: Annotated[dict, Depends(require_permission("execute_response"))],
):
    return get_smtp_config()


@router.post("/block-ip", response_model=ResponseLogResponse)
async def block_ip(
    request: BlockIPRequest,
    current_user: Annotated[dict, Depends(require_permission("execute_response"))],
):
    return await response_engine.block_ip(request, current_user["id"])


@router.post("/disable-user", response_model=ResponseLogResponse)
async def disable_user(
    request: DisableUserRequest,
    current_user: Annotated[dict, Depends(require_permission("execute_response"))],
):
    return await response_engine.disable_user(request, current_user["id"])


@router.post("/send-alert", response_model=ResponseLogResponse)
async def send_alert_email(
    request: SendAlertEmailRequest,
    current_user: Annotated[dict, Depends(require_permission("execute_response"))],
):
    return await response_engine.send_email(request, current_user["id"])


@router.get("/logs", response_model=list[ResponseLogResponse])
async def get_response_logs(
    current_user: Annotated[dict, Depends(require_permission("execute_response"))],
):
    return await response_engine.get_logs()


@router.get("/blocked-ips")
async def get_blocked_ips(
    current_user: Annotated[dict, Depends(require_permission("execute_response"))],
):
    return await response_engine.get_blocked_ips()

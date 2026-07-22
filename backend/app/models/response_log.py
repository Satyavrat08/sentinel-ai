from datetime import datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, Field, field_validator

from app.utils.email import is_valid_email


class ResponseActionType(str, Enum):
    BLOCK_IP = "block_ip"
    DISABLE_USER = "disable_user"
    SEND_EMAIL = "send_email"
    GENERATE_REPORT = "generate_report"


class ResponseStatus(str, Enum):
    SUCCESS = "success"
    FAILED = "failed"


class BlockIPRequest(BaseModel):
    ip_address: str
    reason: str = ""
    duration_hours: int = 24


class DisableUserRequest(BaseModel):
    username: str
    reason: str = ""


class SendAlertEmailRequest(BaseModel):
    subject: str = Field(..., min_length=1, max_length=200)
    message: str = Field(..., min_length=1, max_length=5000)
    recipients: list[str] = Field(..., min_length=1)

    @field_validator("recipients")
    @classmethod
    def validate_recipients(cls, v: list[str]) -> list[str]:
        cleaned = [r.strip() for r in v if r and r.strip()]
        if not cleaned:
            raise ValueError("At least one recipient email is required.")
        invalid = [r for r in cleaned if not is_valid_email(r)]
        if invalid:
            raise ValueError(f"Invalid email address(es): {', '.join(invalid)}")
        return cleaned


class ResponseLogResponse(BaseModel):
    id: str
    action_type: ResponseActionType
    target: str
    executed_by: str
    status: ResponseStatus
    details: dict[str, Any]
    created_at: datetime

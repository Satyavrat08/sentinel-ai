from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field


class AuditAction(str, Enum):
    LOGIN = "login"
    LOGIN_FAILED = "login_failed"
    LOGOUT = "logout"
    TOKEN_REFRESH = "token_refresh"
    MFA_ENABLED = "mfa_enabled"
    MFA_VERIFIED = "mfa_verified"
    USER_CREATED = "user_created"
    USER_UPDATED = "user_updated"
    USER_ROLE_CHANGED = "user_role_changed"
    USER_DEACTIVATED = "user_deactivated"
    ALERT_UPDATED = "alert_updated"
    INCIDENT_UPDATED = "incident_updated"
    INCIDENT_INVESTIGATED = "incident_investigated"
    REPORT_GENERATED = "report_generated"
    RESPONSE_ACTION = "response_action"
    IP_BLOCKED = "ip_blocked"
    SETTINGS_CHANGED = "settings_changed"


class AuditLogResponse(BaseModel):
    id: str
    action: AuditAction
    user_id: Optional[str] = None
    username: Optional[str] = None
    target: Optional[str] = None
    details: dict[str, Any] = Field(default_factory=dict)
    ip_address: Optional[str] = None
    created_at: datetime


class AuditFilterParams(BaseModel):
    action: Optional[AuditAction] = None
    user_id: Optional[str] = None
    search: Optional[str] = None
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None
    page: int = 1
    page_size: int = 50

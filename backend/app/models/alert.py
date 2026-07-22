from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class AlertSeverity(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class AlertStatus(str, Enum):
    OPEN = "open"
    INVESTIGATING = "investigating"
    RESOLVED = "resolved"


class AlertCreate(BaseModel):
    alert_type: str
    source_ip: str
    severity: AlertSeverity
    detection_rule: str
    log_ids: list[str] = Field(default_factory=list)
    mitre_techniques: list[str] = Field(default_factory=list)
    threat_intel_match: bool = False


class AlertUpdate(BaseModel):
    status: Optional[AlertStatus] = None
    assigned_to: Optional[str] = None


class AlertResponse(BaseModel):
    id: str
    alert_type: str
    source_ip: str
    severity: AlertSeverity
    status: AlertStatus
    detection_rule: str
    log_ids: list[str]
    mitre_techniques: list[str]
    threat_intel_match: bool
    created_at: datetime
    updated_at: datetime
    assigned_to: Optional[str] = None


class AlertFilterParams(BaseModel):
    search: Optional[str] = None
    severity: Optional[AlertSeverity] = None
    status: Optional[AlertStatus] = None
    source_ip: Optional[str] = None
    attack_type: Optional[str] = None
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None
    page: int = 1
    page_size: int = 20

from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field


class LogSourceType(str, Enum):
    FIREWALL = "firewall"
    LINUX_AUTH = "linux_auth"
    WINDOWS_EVENT = "windows_event"
    WEB_SERVER = "web_server"
    NETWORK_TRAFFIC = "network_traffic"


class LogSeverity(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class GeoLocation(BaseModel):
    country: Optional[str] = None
    city: Optional[str] = None
    lat: Optional[float] = None
    lon: Optional[float] = None


class LogIngest(BaseModel):
    timestamp: datetime
    source_type: LogSourceType
    source_ip: str
    destination_ip: Optional[str] = None
    event_type: str
    severity: LogSeverity = LogSeverity.LOW
    raw_data: dict[str, Any] = Field(default_factory=dict)


class LogResponse(BaseModel):
    id: str
    timestamp: datetime
    source_type: LogSourceType
    source_ip: str
    destination_ip: Optional[str] = None
    event_type: str
    severity: LogSeverity
    geo: Optional[GeoLocation] = None
    threat_intel_match: bool = False
    created_at: datetime


class LogQueryParams(BaseModel):
    search: Optional[str] = None
    source_ip: Optional[str] = None
    destination_ip: Optional[str] = None
    event_type: Optional[str] = None
    severity: Optional[LogSeverity] = None
    source_type: Optional[LogSourceType] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    page: int = 1
    page_size: int = 50

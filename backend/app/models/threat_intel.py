from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class IOCType(str, Enum):
    IP = "ip"
    DOMAIN = "domain"
    HASH = "hash"
    URL = "url"


class ThreatIntelCreate(BaseModel):
    ioc_type: IOCType
    ioc_value: str
    threat_type: str
    severity: str = "medium"
    source_feed: str = "manual"
    description: str = ""


class ThreatIntelResponse(BaseModel):
    id: str
    ioc_type: IOCType
    ioc_value: str
    threat_type: str
    severity: str
    source_feed: str
    description: str
    first_seen: datetime
    last_seen: datetime
    is_active: bool


class ThreatCheckRequest(BaseModel):
    value: str
    ioc_type: Optional[IOCType] = None


class ThreatCheckResponse(BaseModel):
    is_malicious: bool
    matches: list[ThreatIntelResponse] = Field(default_factory=list)

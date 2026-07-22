from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field


class ReportType(str, Enum):
    INCIDENT = "incident"
    DAILY = "daily"
    WEEKLY = "weekly"
    THREAT_SUMMARY = "threat_summary"


class ReportFormat(str, Enum):
    PDF = "pdf"
    CSV = "csv"


class ReportGenerateRequest(BaseModel):
    report_type: ReportType
    format: ReportFormat = ReportFormat.PDF
    incident_id: Optional[str] = None
    date_range_start: Optional[datetime] = None
    date_range_end: Optional[datetime] = None


class ReportResponse(BaseModel):
    id: str
    report_type: ReportType
    title: str
    generated_by: str
    format: ReportFormat
    file_path: Optional[str] = None
    created_at: datetime
    content: dict[str, Any] = Field(default_factory=dict)

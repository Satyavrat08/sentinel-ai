from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field


class IncidentStatus(str, Enum):
    OPEN = "open"
    INVESTIGATING = "investigating"
    RESOLVED = "resolved"
    CLOSED = "closed"


class TimelineEvent(BaseModel):
    timestamp: datetime
    event: str
    source: str = "system"


class AttackGraphNode(BaseModel):
    id: str
    label: str
    type: str  # ip, user, host, domain


class AttackGraphEdge(BaseModel):
    source: str
    target: str
    label: str = ""


class AttackGraph(BaseModel):
    nodes: list[AttackGraphNode] = Field(default_factory=list)
    edges: list[AttackGraphEdge] = Field(default_factory=list)


class AIAnalysis(BaseModel):
    incident_summary: str
    threat_classification: str
    threat_explanation: str = ""
    root_cause: str = ""
    risk_score: int = Field(..., ge=0, le=100)
    severity: str
    timeline: list[TimelineEvent] = Field(default_factory=list)
    recommended_actions: list[str] = Field(default_factory=list)
    mitigation_steps: list[dict[str, str]] = Field(default_factory=list)
    final_verdict: str
    mitre_mapping: list[str] = Field(default_factory=list)


class IncidentFilterParams(BaseModel):
    search: Optional[str] = None
    severity: Optional[str] = None
    status: Optional[IncidentStatus] = None
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None
    page: int = 1
    page_size: int = 50


class IncidentResponse(BaseModel):
    id: str
    alert_ids: list[str]
    title: str
    incident_summary: str
    threat_classification: str
    risk_score: int
    severity: str
    status: IncidentStatus
    timeline: list[TimelineEvent]
    attack_graph: AttackGraph
    ai_analysis: Optional[AIAnalysis] = None
    recommended_actions: list[str]
    final_verdict: str
    mitre_mapping: list[str]
    related_log_ids: list[str]
    created_at: datetime
    resolved_at: Optional[datetime] = None

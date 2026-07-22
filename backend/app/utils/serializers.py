from bson import ObjectId
from bson.errors import InvalidId

from app.models.alert import AlertResponse, AlertSeverity, AlertStatus
from app.models.incident import (
    AIAnalysis,
    AttackGraph,
    AttackGraphEdge,
    AttackGraphNode,
    IncidentResponse,
    IncidentStatus,
    TimelineEvent,
)
from app.models.log import GeoLocation, LogResponse, LogSeverity, LogSourceType
from app.models.threat_intel import IOCType, ThreatIntelResponse


def parse_object_id(value: str) -> ObjectId:
    try:
        return ObjectId(value)
    except InvalidId as e:
        raise ValueError(f"Invalid ID: {value}") from e


def log_to_response(doc: dict) -> LogResponse:
    geo = doc.get("geo")
    return LogResponse(
        id=str(doc["_id"]),
        timestamp=doc["timestamp"],
        source_type=LogSourceType(doc["source_type"]),
        source_ip=doc["source_ip"],
        destination_ip=doc.get("destination_ip"),
        event_type=doc["event_type"],
        severity=LogSeverity(doc["severity"]),
        geo=GeoLocation(**geo) if geo else None,
        threat_intel_match=doc.get("threat_intel_match", False),
        created_at=doc["created_at"],
    )


def alert_to_response(doc: dict) -> AlertResponse:
    return AlertResponse(
        id=str(doc["_id"]),
        alert_type=doc["alert_type"],
        source_ip=doc["source_ip"],
        severity=AlertSeverity(doc["severity"]),
        status=AlertStatus(doc["status"]),
        detection_rule=doc["detection_rule"],
        log_ids=[str(lid) if not isinstance(lid, str) else lid for lid in doc.get("log_ids", [])],
        mitre_techniques=doc.get("mitre_techniques", []),
        threat_intel_match=doc.get("threat_intel_match", False),
        created_at=doc["created_at"],
        updated_at=doc["updated_at"],
        assigned_to=str(doc["assigned_to"]) if doc.get("assigned_to") else None,
    )


def incident_to_response(doc: dict) -> IncidentResponse:
    graph = doc.get("attack_graph", {"nodes": [], "edges": []})
    ai = doc.get("ai_analysis")

    return IncidentResponse(
        id=str(doc["_id"]),
        alert_ids=[str(a) for a in doc.get("alert_ids", [])],
        title=doc["title"],
        incident_summary=doc["incident_summary"],
        threat_classification=doc["threat_classification"],
        risk_score=doc["risk_score"],
        severity=doc["severity"],
        status=IncidentStatus(doc["status"]),
        timeline=[TimelineEvent(**t) for t in doc.get("timeline", [])],
        attack_graph=AttackGraph(
            nodes=[AttackGraphNode(**n) for n in graph.get("nodes", [])],
            edges=[AttackGraphEdge(**e) for e in graph.get("edges", [])],
        ),
        ai_analysis=AIAnalysis(**ai) if ai else None,
        recommended_actions=doc.get("recommended_actions", []),
        final_verdict=doc["final_verdict"],
        mitre_mapping=doc.get("mitre_mapping", []),
        related_log_ids=[str(l) for l in doc.get("related_log_ids", [])],
        created_at=doc["created_at"],
        resolved_at=doc.get("resolved_at"),
    )


def threat_intel_to_response(doc: dict) -> ThreatIntelResponse:
    return ThreatIntelResponse(
        id=str(doc["_id"]),
        ioc_type=IOCType(doc["ioc_type"]),
        ioc_value=doc["ioc_value"],
        threat_type=doc["threat_type"],
        severity=doc["severity"],
        source_feed=doc["source_feed"],
        description=doc.get("description", ""),
        first_seen=doc["first_seen"],
        last_seen=doc["last_seen"],
        is_active=doc.get("is_active", True),
    )

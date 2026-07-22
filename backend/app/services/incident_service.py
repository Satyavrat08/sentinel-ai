from datetime import datetime, timezone

from bson import ObjectId

from app.ai.investigation_agent import InvestigationAgent
from app.core.database import get_database
from app.models.incident import (
    AttackGraph,
    AttackGraphEdge,
    AttackGraphNode,
    IncidentResponse,
    IncidentStatus,
    TimelineEvent,
)
from app.utils.serializers import incident_to_response, parse_object_id
from app.websocket.manager import manager


class IncidentService:
    def __init__(self):
        self.agent = InvestigationAgent()

    async def list_incidents(self, params: "IncidentFilterParams | None" = None, limit: int = 50) -> list[IncidentResponse]:
        from app.models.incident import IncidentFilterParams
        from app.utils.pagination import paginate

        db = get_database()
        query: dict = {}
        page = 1
        page_size = limit

        if params:
            page = params.page
            page_size = params.page_size
            if params.severity:
                query["severity"] = params.severity
            if params.status:
                query["status"] = params.status.value
            if params.date_from or params.date_to:
                query["created_at"] = {}
                if params.date_from:
                    query["created_at"]["$gte"] = params.date_from
                if params.date_to:
                    query["created_at"]["$lte"] = params.date_to
            if params.search:
                query["$or"] = [
                    {"title": {"$regex": params.search, "$options": "i"}},
                    {"threat_classification": {"$regex": params.search, "$options": "i"}},
                    {"incident_summary": {"$regex": params.search, "$options": "i"}},
                ]

        skip, lim = paginate(page, page_size)
        docs = await db.incidents.find(query).sort("created_at", -1).skip(skip).limit(lim).to_list(length=lim)
        return [incident_to_response(doc) for doc in docs]

    async def get_by_id(self, incident_id: str) -> IncidentResponse:
        db = get_database()
        doc = await db.incidents.find_one({"_id": parse_object_id(incident_id)})
        if not doc:
            raise ValueError("Incident not found")
        return incident_to_response(doc)

    async def run_investigation(self, incident_id: str) -> IncidentResponse:
        db = get_database()
        doc = await db.incidents.find_one({"_id": parse_object_id(incident_id)})
        if not doc:
            raise ValueError("Incident not found")

        alert_id = doc["alert_ids"][0] if doc.get("alert_ids") else None
        if not alert_id:
            raise ValueError("No associated alert for investigation")

        alert = await db.alerts.find_one({"_id": ObjectId(alert_id) if isinstance(alert_id, str) else alert_id})
        if not alert:
            raise ValueError("Associated alert not found")

        log_ids = doc.get("related_log_ids", alert.get("log_ids", []))
        related_logs = await db.logs.find(
            {"_id": {"$in": [ObjectId(lid) if not isinstance(lid, ObjectId) else lid for lid in log_ids]}}
        ).to_list(length=200)

        analysis = await self.agent.investigate(alert, related_logs)
        attack_graph = self._build_attack_graph(alert, related_logs)
        now = datetime.now(timezone.utc)

        updates = {
            "incident_summary": analysis.incident_summary,
            "threat_classification": analysis.threat_classification,
            "risk_score": analysis.risk_score,
            "severity": analysis.severity,
            "status": IncidentStatus.INVESTIGATING.value,
            "timeline": [t.model_dump(mode="json") for t in analysis.timeline],
            "attack_graph": attack_graph.model_dump(),
            "ai_analysis": analysis.model_dump(mode="json"),
            "recommended_actions": analysis.recommended_actions,
            "final_verdict": analysis.final_verdict,
            "mitre_mapping": analysis.mitre_mapping,
            "updated_at": now,
        }

        await db.incidents.update_one({"_id": doc["_id"]}, {"$set": updates})
        await db.alerts.update_one(
            {"_id": alert["_id"]},
            {"$set": {"status": "investigating", "updated_at": now}},
        )

        updated = await db.incidents.find_one({"_id": doc["_id"]})
        response = incident_to_response(updated)
        await manager.broadcast("dashboard", "incident.updated", response.model_dump(mode="json"))
        return response

    async def create_from_alert(self, alert_id: str) -> IncidentResponse | None:
        db = get_database()
        oid = parse_object_id(alert_id)

        existing = await db.incidents.find_one({"alert_ids": oid})
        if existing:
            return incident_to_response(existing)

        alert = await db.alerts.find_one({"_id": oid})
        if not alert:
            return None

        log_ids = alert.get("log_ids", [])
        related_logs = await db.logs.find(
            {"_id": {"$in": log_ids}}
        ).to_list(length=200) if log_ids else []

        analysis = await self.agent.investigate(alert, related_logs)
        attack_graph = self._build_attack_graph(alert, related_logs)
        now = datetime.now(timezone.utc)

        doc = {
            "alert_ids": [oid],
            "title": f"{alert['alert_type']} — {alert['source_ip']}",
            "incident_summary": analysis.incident_summary,
            "threat_classification": analysis.threat_classification,
            "risk_score": analysis.risk_score,
            "severity": analysis.severity,
            "status": IncidentStatus.OPEN.value,
            "timeline": [t.model_dump(mode="json") for t in analysis.timeline],
            "attack_graph": attack_graph.model_dump(),
            "ai_analysis": analysis.model_dump(mode="json"),
            "recommended_actions": analysis.recommended_actions,
            "final_verdict": analysis.final_verdict,
            "mitre_mapping": analysis.mitre_mapping,
            "related_log_ids": log_ids,
            "created_at": now,
            "updated_at": now,
            "resolved_at": None,
        }

        result = await db.incidents.insert_one(doc)
        doc["_id"] = result.inserted_id

        await db.alerts.update_one(
            {"_id": oid},
            {"$set": {"status": "investigating", "updated_at": now}},
        )

        response = incident_to_response(doc)
        await manager.broadcast("dashboard", "incident.created", response.model_dump(mode="json"))
        return response

    def _build_attack_graph(self, alert: dict, logs: list[dict]) -> AttackGraph:
        nodes: list[AttackGraphNode] = []
        edges: list[AttackGraphEdge] = []
        seen: set[str] = set()

        source_ip = alert.get("source_ip", "unknown")
        nodes.append(AttackGraphNode(id=source_ip, label=source_ip, type="ip"))
        seen.add(source_ip)

        for log in logs[:30]:
            dst = log.get("destination_ip")
            if dst and dst not in seen:
                nodes.append(AttackGraphNode(id=dst, label=dst, type="host"))
                seen.add(dst)
            if dst:
                edges.append(AttackGraphEdge(
                    source=source_ip,
                    target=dst,
                    label=log.get("event_type", "connection"),
                ))

            username = log.get("raw_data", {}).get("username")
            if username:
                uid = f"user:{username}"
                if uid not in seen:
                    nodes.append(AttackGraphNode(id=uid, label=username, type="user"))
                    seen.add(uid)
                edges.append(AttackGraphEdge(source=source_ip, target=uid, label="auth"))

        return AttackGraph(nodes=nodes, edges=edges)

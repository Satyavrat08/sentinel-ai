"""Global search across alerts, incidents, and logs."""

import re

from app.core.database import get_database


def _escape_regex(query: str) -> str:
    return re.escape(query.strip())


class SearchService:
    async def search(self, query: str, limit: int = 15) -> dict:
        db = get_database()
        safe = _escape_regex(query)
        if not safe:
            return {"query": query, "results": [], "total": 0}

        regex = {"$regex": safe, "$options": "i"}
        results = []

        alert_query = {
            "$or": [
                {"alert_type": regex},
                {"source_ip": regex},
                {"detection_rule": regex},
                {"severity": regex},
                {"status": regex},
            ]
        }
        alerts = await db.alerts.find(alert_query).sort("created_at", -1).limit(limit).to_list(length=limit)
        for a in alerts:
            results.append({
                "type": "alert",
                "id": str(a["_id"]),
                "title": a.get("alert_type", "Alert"),
                "subtitle": f"{a.get('source_ip')} · {a.get('severity')} · {a.get('status')}",
                "path": "/alerts",
            })

        incident_query = {
            "$or": [
                {"title": regex},
                {"threat_classification": regex},
                {"incident_summary": regex},
                {"severity": regex},
                {"status": regex},
            ]
        }
        incidents = await db.incidents.find(incident_query).sort("created_at", -1).limit(limit).to_list(length=limit)
        for i in incidents:
            results.append({
                "type": "incident",
                "id": str(i["_id"]),
                "title": i.get("title", "Incident"),
                "subtitle": f"Risk {i.get('risk_score', 0)} · {i.get('severity')} · {i.get('status')}",
                "path": f"/incidents/{i['_id']}",
            })

        log_query = {
            "$or": [
                {"source_ip": regex},
                {"destination_ip": regex},
                {"event_type": regex},
                {"source_type": regex},
                {"severity": regex},
            ]
        }
        logs = await db.logs.find(log_query).sort("timestamp", -1).limit(limit).to_list(length=limit)
        for log in logs:
            results.append({
                "type": "log",
                "id": str(log["_id"]),
                "title": log.get("event_type", "Log event"),
                "subtitle": f"{log.get('source_ip')} · {log.get('severity')}",
                "path": "/logs",
            })

        return {"query": query, "results": results[:limit], "total": len(results)}

from datetime import datetime, timezone

from bson import ObjectId

from app.core.database import get_database
from app.models.threat_intel import (
    ThreatCheckRequest,
    ThreatCheckResponse,
    ThreatIntelCreate,
    ThreatIntelResponse,
)
from app.utils.serializers import parse_object_id, threat_intel_to_response


class ThreatIntelService:
    async def list_iocs(self, limit: int = 100) -> list[ThreatIntelResponse]:
        db = get_database()
        cursor = db.threat_intelligence.find({"is_active": True}).sort("last_seen", -1).limit(limit)
        docs = await cursor.to_list(length=limit)
        return [threat_intel_to_response(doc) for doc in docs]

    async def add_ioc(self, ioc: ThreatIntelCreate) -> ThreatIntelResponse:
        db = get_database()
        now = datetime.now(timezone.utc)

        existing = await db.threat_intelligence.find_one({
            "ioc_type": ioc.ioc_type.value,
            "ioc_value": ioc.ioc_value,
        })

        if existing:
            await db.threat_intelligence.update_one(
                {"_id": existing["_id"]},
                {"$set": {"last_seen": now, "is_active": True, "severity": ioc.severity}},
            )
            updated = await db.threat_intelligence.find_one({"_id": existing["_id"]})
            return threat_intel_to_response(updated)

        doc = {
            "ioc_type": ioc.ioc_type.value,
            "ioc_value": ioc.ioc_value,
            "threat_type": ioc.threat_type,
            "severity": ioc.severity,
            "source_feed": ioc.source_feed,
            "description": ioc.description,
            "first_seen": now,
            "last_seen": now,
            "is_active": True,
        }
        result = await db.threat_intelligence.insert_one(doc)
        doc["_id"] = result.inserted_id
        return threat_intel_to_response(doc)

    async def check(self, request: ThreatCheckRequest) -> ThreatCheckResponse:
        db = get_database()
        query: dict = {"ioc_value": request.value, "is_active": True}
        if request.ioc_type:
            query["ioc_type"] = request.ioc_type.value

        matches = await db.threat_intelligence.find(query).to_list(length=50)
        return ThreatCheckResponse(
            is_malicious=len(matches) > 0,
            matches=[threat_intel_to_response(m) for m in matches],
        )

    async def enrich_log(self, source_ip: str) -> dict:
        db = get_database()
        match = await db.threat_intelligence.find_one({
            "ioc_type": "ip",
            "ioc_value": source_ip,
            "is_active": True,
        })
        if match:
            return {
                "threat_intel_match": True,
                "ioc_ids": [match["_id"]],
                "threat_type": match.get("threat_type"),
            }
        return {"threat_intel_match": False, "ioc_ids": []}

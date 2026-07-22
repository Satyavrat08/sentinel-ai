from datetime import datetime, timedelta, timezone

from bson import ObjectId

from app.core.database import get_database
from app.models.alert import AlertFilterParams, AlertResponse, AlertSeverity, AlertStatus, AlertUpdate
from app.services.detection_rules.base import DetectionResult
from app.utils.pagination import paginate
from app.utils.serializers import alert_to_response, parse_object_id
from app.websocket.manager import manager


class AlertService:
    async def list_alerts(self, params: AlertFilterParams) -> list[AlertResponse]:
        db = get_database()
        query: dict = {}

        if params.severity:
            query["severity"] = params.severity.value
        if params.status:
            query["status"] = params.status.value
        if params.source_ip:
            query["source_ip"] = {"$regex": params.source_ip, "$options": "i"}
        if params.attack_type:
            query["$or"] = [
                {"alert_type": {"$regex": params.attack_type, "$options": "i"}},
                {"detection_rule": {"$regex": params.attack_type, "$options": "i"}},
            ]
        if params.date_from or params.date_to:
            query["created_at"] = {}
            if params.date_from:
                query["created_at"]["$gte"] = params.date_from
            if params.date_to:
                query["created_at"]["$lte"] = params.date_to
        if params.search:
            search_clause = {"$or": [
                {"alert_type": {"$regex": params.search, "$options": "i"}},
                {"source_ip": {"$regex": params.search, "$options": "i"}},
                {"detection_rule": {"$regex": params.search, "$options": "i"}},
            ]}
            if "$or" in query:
                existing = query.pop("$or")
                query["$and"] = [{"$or": existing}, search_clause]
            else:
                query.update(search_clause)

        skip, limit = paginate(params.page, params.page_size)
        cursor = db.alerts.find(query).sort("created_at", -1).skip(skip).limit(limit)
        docs = await cursor.to_list(length=limit)
        return [alert_to_response(doc) for doc in docs]

    async def get_stats(self) -> dict:
        db = get_database()
        now = datetime.now(timezone.utc)
        last_24h = now - timedelta(hours=24)

        total = await db.alerts.count_documents({})
        open_count = await db.alerts.count_documents({"status": "open"})
        critical = await db.alerts.count_documents({"severity": "critical", "status": {"$ne": "resolved"}})
        recent = await db.alerts.count_documents({"created_at": {"$gte": last_24h}})

        severity_pipeline = [
            {"$group": {"_id": "$severity", "count": {"$sum": 1}}},
        ]
        severity_counts = {}
        async for row in db.alerts.aggregate(severity_pipeline):
            severity_counts[row["_id"]] = row["count"]

        type_pipeline = [
            {"$group": {"_id": "$alert_type", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": 10},
        ]
        attack_types = []
        async for row in db.alerts.aggregate(type_pipeline):
            attack_types.append({"type": row["_id"], "count": row["count"]})

        return {
            "total_alerts": total,
            "open_alerts": open_count,
            "critical_alerts": critical,
            "alerts_last_24h": recent,
            "by_severity": severity_counts,
            "attack_types": attack_types,
        }

    async def get_by_id(self, alert_id: str) -> AlertResponse:
        db = get_database()
        doc = await db.alerts.find_one({"_id": parse_object_id(alert_id)})
        if not doc:
            raise ValueError("Alert not found")
        return alert_to_response(doc)

    async def update(self, alert_id: str, update: AlertUpdate) -> AlertResponse:
        db = get_database()
        oid = parse_object_id(alert_id)
        updates: dict = {"updated_at": datetime.now(timezone.utc)}

        if update.status:
            updates["status"] = update.status.value
        if update.assigned_to:
            updates["assigned_to"] = ObjectId(update.assigned_to)

        result = await db.alerts.update_one({"_id": oid}, {"$set": updates})
        if result.matched_count == 0:
            raise ValueError("Alert not found")

        doc = await db.alerts.find_one({"_id": oid})
        response = alert_to_response(doc)
        await manager.broadcast("alerts", "alert.updated", response.model_dump(mode="json"))
        return response

    async def create_from_detection(self, result: DetectionResult) -> AlertResponse | None:
        db = get_database()
        now = datetime.now(timezone.utc)

        # Deduplicate: skip if same rule + IP has open alert in last 5 minutes
        recent = await db.alerts.find_one({
            "source_ip": result.source_ip,
            "detection_rule": result.rule_name,
            "status": {"$ne": "resolved"},
            "created_at": {"$gte": now - timedelta(minutes=5)},
        })
        if recent:
            return None

        ti_match = await db.threat_intelligence.find_one({
            "ioc_type": "ip",
            "ioc_value": result.source_ip,
            "is_active": True,
        })

        doc = {
            "alert_type": result.alert_type,
            "source_ip": result.source_ip,
            "severity": result.severity,
            "status": AlertStatus.OPEN.value,
            "detection_rule": result.rule_name,
            "log_ids": [ObjectId(lid) for lid in result.log_ids if ObjectId.is_valid(lid)],
            "mitre_techniques": result.mitre_techniques,
            "threat_intel_match": bool(ti_match),
            "details": result.details,
            "created_at": now,
            "updated_at": now,
            "assigned_to": None,
        }

        insert_result = await db.alerts.insert_one(doc)
        doc["_id"] = insert_result.inserted_id
        response = alert_to_response(doc)

        await manager.broadcast("alerts", "alert.created", response.model_dump(mode="json"))
        await manager.broadcast("dashboard", "dashboard.metrics", {"trigger": "new_alert"})

        return response

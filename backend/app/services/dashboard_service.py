from datetime import datetime, timedelta, timezone

from app.core.cache import cache_delete_pattern, cache_get, cache_set
from app.core.config import settings
from app.core.database import get_database


class DashboardService:
    async def get_overview(self) -> dict:
        cache_key = "sentinel:cache:dashboard:overview"
        cached = await cache_get(cache_key)
        if cached is not None:
            return cached

        db = get_database()
        now = datetime.now(timezone.utc)
        last_24h = now - timedelta(hours=24)

        total_alerts = await db.alerts.count_documents({})
        critical_incidents = await db.incidents.count_documents({
            "severity": "critical",
            "status": {"$nin": ["resolved", "closed"]},
        })

        open_incidents = await db.incidents.find(
            {"status": {"$nin": ["resolved", "closed"]}}
        ).to_list(length=500)

        threat_score = 0
        if open_incidents:
            threat_score = round(sum(i.get("risk_score", 0) for i in open_incidents) / len(open_incidents))

        active_attacks = await db.alerts.count_documents({
            "status": {"$in": ["open", "investigating"]},
            "created_at": {"$gte": last_24h},
        })

        severity_pipeline = [
            {"$group": {"_id": "$severity", "count": {"$sum": 1}}},
        ]
        alerts_by_severity = {"low": 0, "medium": 0, "high": 0, "critical": 0}
        async for row in db.alerts.aggregate(severity_pipeline):
            if row["_id"] in alerts_by_severity:
                alerts_by_severity[row["_id"]] = row["count"]

        type_pipeline = [
            {"$group": {"_id": "$alert_type", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": 8},
        ]
        attack_types = []
        async for row in db.alerts.aggregate(type_pipeline):
            attack_types.append({"name": row["_id"], "value": row["count"]})

        ip_pipeline = [
            {"$group": {"_id": "$source_ip", "count": {"$sum": 1}, "max_severity": {"$max": "$severity"}}},
            {"$sort": {"count": -1}},
            {"$limit": 10},
        ]
        top_ips = []
        async for row in db.alerts.aggregate(ip_pipeline):
            top_ips.append({
                "ip": row["_id"],
                "count": row["count"],
                "severity": row["max_severity"],
            })

        threat_dist_pipeline = [
            {"$match": {"threat_classification": {"$exists": True}}},
            {"$group": {"_id": "$threat_classification", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": 6},
        ]
        threat_distribution = []
        async for row in db.incidents.aggregate(threat_dist_pipeline):
            threat_distribution.append({"name": row["_id"], "count": row["count"]})

        recent_alerts = await db.alerts.find().sort("created_at", -1).limit(10).to_list(length=10)
        live_feed = [
            {
                "id": str(a["_id"]),
                "alert_type": a["alert_type"],
                "source_ip": a["source_ip"],
                "severity": a["severity"],
                "status": a["status"],
                "timestamp": a["created_at"].isoformat(),
            }
            for a in recent_alerts
        ]

        result = {
            "total_alerts": total_alerts,
            "critical_incidents": critical_incidents,
            "threat_score": threat_score,
            "active_attacks": active_attacks,
            "alerts_by_severity": alerts_by_severity,
            "attack_types": attack_types,
            "top_suspicious_ips": top_ips,
            "threat_distribution": threat_distribution,
            "live_alert_feed": live_feed,
        }
        await cache_set(cache_key, result, settings.CACHE_DASHBOARD_TTL)
        return result

    async def invalidate_cache(self) -> None:
        await cache_delete_pattern("sentinel:cache:dashboard:*")

    async def get_attack_timeline(self, hours: int = 24) -> list:
        cache_key = f"sentinel:cache:dashboard:timeline:{hours}"
        cached = await cache_get(cache_key)
        if cached is not None:
            return cached

        db = get_database()
        since = datetime.now(timezone.utc) - timedelta(hours=hours)

        pipeline = [
            {"$match": {"created_at": {"$gte": since}}},
            {
                "$group": {
                    "_id": {
                        "hour": {"$dateToString": {"format": "%Y-%m-%d %H:00", "date": "$created_at"}},
                        "severity": "$severity",
                    },
                    "count": {"$sum": 1},
                }
            },
            {"$sort": {"_id.hour": 1}},
        ]

        timeline_map: dict[str, dict] = {}
        async for row in db.alerts.aggregate(pipeline):
            hour = row["_id"]["hour"]
            severity = row["_id"]["severity"]
            if hour not in timeline_map:
                timeline_map[hour] = {"hour": hour, "low": 0, "medium": 0, "high": 0, "critical": 0, "total": 0}
            timeline_map[hour][severity] = row["count"]
            timeline_map[hour]["total"] += row["count"]

        result = sorted(timeline_map.values(), key=lambda x: x["hour"])
        await cache_set(cache_key, result, settings.CACHE_DASHBOARD_TTL)
        return result

    async def get_incident_trend(self, days: int = 7) -> list:
        db = get_database()
        since = datetime.now(timezone.utc) - timedelta(days=days)
        pipeline = [
            {"$match": {"created_at": {"$gte": since}}},
            {
                "$group": {
                    "_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}},
                    "count": {"$sum": 1},
                    "avg_risk": {"$avg": "$risk_score"},
                }
            },
            {"$sort": {"_id": 1}},
        ]
        return [
            {"date": row["_id"], "count": row["count"], "avg_risk": round(row.get("avg_risk") or 0, 1)}
            async for row in db.incidents.aggregate(pipeline)
        ]

    async def get_threat_map(self) -> list:
        cache_key = "sentinel:cache:dashboard:threat_map"
        cached = await cache_get(cache_key)
        if cached is not None:
            return cached

        db = get_database()
        since = datetime.now(timezone.utc) - timedelta(hours=24)

        pipeline = [
            {"$match": {
                "created_at": {"$gte": since},
                "geo.lat": {"$ne": None},
                "geo.lon": {"$ne": None},
            }},
            {
                "$group": {
                    "_id": {"lat": "$geo.lat", "lon": "$geo.lon", "country": "$geo.country"},
                    "count": {"$sum": 1},
                    "threat_matches": {"$sum": {"$cond": ["$threat_intel_match", 1, 0]}},
                }
            },
            {"$limit": 200},
        ]

        points = []
        async for row in db.logs.aggregate(pipeline):
            points.append({
                "lat": row["_id"]["lat"],
                "lon": row["_id"]["lon"],
                "country": row["_id"].get("country", "Unknown"),
                "count": row["count"],
                "threat_matches": row["threat_matches"],
                "intensity": min(row["count"] / 10, 1.0),
            })

        await cache_set(cache_key, points, settings.CACHE_DASHBOARD_TTL)
        return points

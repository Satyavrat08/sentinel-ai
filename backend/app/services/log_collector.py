import json
import logging
from datetime import datetime, timezone

from app.core.database import get_database
from app.core.redis import get_redis
from app.models.log import LogIngest, LogQueryParams, LogResponse
from app.services.pipeline import pipeline
from app.services.threat_intel_service import ThreatIntelService
from app.utils.geo import get_geo_location
from app.utils.pagination import paginate
from app.utils.serializers import log_to_response, parse_object_id

logger = logging.getLogger("sentinel.log_collector")

DETECTION_QUEUE = "sentinel:detection_queue"


class LogCollectorService:
    def __init__(self):
        self.threat_intel = ThreatIntelService()

    async def ingest(self, log_data: LogIngest) -> LogResponse:
        db = get_database()
        now = datetime.now(timezone.utc)

        ti_enrichment = await self.threat_intel.enrich_log(log_data.source_ip)
        geo = await get_geo_location(log_data.source_ip)

        doc = {
            "timestamp": log_data.timestamp,
            "source_type": log_data.source_type.value,
            "source_ip": log_data.source_ip,
            "destination_ip": log_data.destination_ip,
            "event_type": log_data.event_type,
            "severity": log_data.severity.value,
            "raw_data": log_data.raw_data,
            "geo": geo,
            "threat_intel_match": ti_enrichment["threat_intel_match"],
            "ioc_ids": ti_enrichment.get("ioc_ids", []),
            "created_at": now,
        }

        result = await db.logs.insert_one(doc)
        doc["_id"] = result.inserted_id

        await self._enqueue_detection(log_data.source_ip, str(result.inserted_id))

        try:
            await pipeline.process_source_ip(log_data.source_ip)
        except Exception:
            logger.exception("Inline detection failed for %s", log_data.source_ip)

        return log_to_response(doc)

    async def ingest_bulk(self, logs: list[LogIngest]) -> list[LogResponse]:
        results = []
        for log in logs:
            results.append(await self.ingest(log))
        return results

    async def query(self, params: LogQueryParams) -> list[LogResponse]:
        db = get_database()
        query: dict = {}

        if params.source_ip:
            query["source_ip"] = {"$regex": params.source_ip, "$options": "i"}
        if params.destination_ip:
            query["destination_ip"] = {"$regex": params.destination_ip, "$options": "i"}
        if params.event_type:
            query["event_type"] = {"$regex": params.event_type, "$options": "i"}
        if params.severity:
            query["severity"] = params.severity.value
        if params.source_type:
            query["source_type"] = params.source_type.value
        if params.start_date or params.end_date:
            query["timestamp"] = {}
            if params.start_date:
                query["timestamp"]["$gte"] = params.start_date
            if params.end_date:
                query["timestamp"]["$lte"] = params.end_date
        if params.search:
            query["$or"] = [
                {"source_ip": {"$regex": params.search, "$options": "i"}},
                {"destination_ip": {"$regex": params.search, "$options": "i"}},
                {"event_type": {"$regex": params.search, "$options": "i"}},
            ]

        skip, limit = paginate(params.page, params.page_size)
        cursor = db.logs.find(query).sort("timestamp", -1).skip(skip).limit(limit)
        docs = await cursor.to_list(length=limit)
        return [log_to_response(doc) for doc in docs]

    async def get_by_id(self, log_id: str) -> LogResponse:
        db = get_database()
        doc = await db.logs.find_one({"_id": parse_object_id(log_id)})
        if not doc:
            raise ValueError("Log not found")
        return log_to_response(doc)

    async def _enqueue_detection(self, source_ip: str, log_id: str) -> None:
        try:
            redis = get_redis()
            payload = json.dumps({"source_ip": source_ip, "log_id": log_id})
            await redis.lpush(DETECTION_QUEUE, payload)
        except Exception:
            logger.warning("Failed to enqueue detection job for %s", source_ip)

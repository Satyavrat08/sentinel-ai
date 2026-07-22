import logging
from datetime import datetime, timezone
from typing import Any, Optional

from bson import ObjectId

from app.core.database import get_database
from app.models.audit_log import AuditAction, AuditFilterParams, AuditLogResponse

logger = logging.getLogger("sentinel.audit")


class AuditService:
    async def log(
        self,
        action: AuditAction,
        *,
        user_id: Optional[str] = None,
        username: Optional[str] = None,
        target: Optional[str] = None,
        details: Optional[dict[str, Any]] = None,
        ip_address: Optional[str] = None,
    ) -> None:
        try:
            db = get_database()
            doc = {
                "action": action.value,
                "user_id": ObjectId(user_id) if user_id else None,
                "username": username,
                "target": target,
                "details": details or {},
                "ip_address": ip_address,
                "created_at": datetime.now(timezone.utc),
            }
            await db.audit_logs.insert_one(doc)
            logger.info(
                "audit action=%s user=%s target=%s",
                action.value,
                username or user_id,
                target,
            )
        except Exception:
            logger.exception("Failed to write audit log for %s", action.value)

    async def list_logs(self, filters: AuditFilterParams) -> list[AuditLogResponse]:
        db = get_database()
        query: dict[str, Any] = {}

        if filters.action:
            query["action"] = filters.action.value
        if filters.user_id:
            query["user_id"] = ObjectId(filters.user_id)
        if filters.date_from or filters.date_to:
            query["created_at"] = {}
            if filters.date_from:
                query["created_at"]["$gte"] = filters.date_from
            if filters.date_to:
                query["created_at"]["$lte"] = filters.date_to
        if filters.search:
            query["$or"] = [
                {"username": {"$regex": filters.search, "$options": "i"}},
                {"target": {"$regex": filters.search, "$options": "i"}},
                {"action": {"$regex": filters.search, "$options": "i"}},
            ]

        skip = (filters.page - 1) * filters.page_size
        cursor = db.audit_logs.find(query).sort("created_at", -1).skip(skip).limit(filters.page_size)
        results = []
        async for doc in cursor:
            results.append(AuditLogResponse(
                id=str(doc["_id"]),
                action=AuditAction(doc["action"]),
                user_id=str(doc["user_id"]) if doc.get("user_id") else None,
                username=doc.get("username"),
                target=doc.get("target"),
                details=doc.get("details", {}),
                ip_address=doc.get("ip_address"),
                created_at=doc["created_at"],
            ))
        return results

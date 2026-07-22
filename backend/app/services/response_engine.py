from datetime import datetime, timezone

from bson import ObjectId

from app.core.database import get_database
from app.core.redis import get_redis
from app.models.response_log import (
    BlockIPRequest,
    DisableUserRequest,
    ResponseActionType,
    ResponseLogResponse,
    ResponseStatus,
    SendAlertEmailRequest,
)
from app.utils.email import send_email

BLOCKED_IPS_KEY = "sentinel:blocked_ips"


class ResponseEngine:
    async def block_ip(self, request: BlockIPRequest, user_id: str) -> ResponseLogResponse:
        details = {
            "ip_address": request.ip_address,
            "reason": request.reason,
            "duration_hours": request.duration_hours,
        }
        try:
            redis = get_redis()
            await redis.sadd(BLOCKED_IPS_KEY, request.ip_address)
            if request.duration_hours > 0:
                await redis.setex(
                    f"sentinel:block:{request.ip_address}",
                    request.duration_hours * 3600,
                    "1",
                )
            db = get_database()
            await db.blocked_ips.update_one(
                {"ip_address": request.ip_address},
                {"$set": {
                    "ip_address": request.ip_address,
                    "reason": request.reason,
                    "blocked_at": datetime.now(timezone.utc),
                    "duration_hours": request.duration_hours,
                    "blocked_by": ObjectId(user_id),
                    "is_active": True,
                }},
                upsert=True,
            )
            return await self._log(ResponseActionType.BLOCK_IP, request.ip_address, user_id, ResponseStatus.SUCCESS, details)
        except Exception as e:
            return await self._log(ResponseActionType.BLOCK_IP, request.ip_address, user_id, ResponseStatus.FAILED, {**details, "error": str(e)})

    async def disable_user(self, request: DisableUserRequest, user_id: str) -> ResponseLogResponse:
        details = {"username": request.username, "reason": request.reason}
        try:
            db = get_database()
            result = await db.users.update_one(
                {"username": request.username},
                {"$set": {"is_active": False, "disabled_at": datetime.now(timezone.utc), "disabled_reason": request.reason}},
            )
            details["users_matched"] = result.matched_count
            if result.matched_count == 0:
                details["note"] = "No local user found — action logged for external identity provider"
            return await self._log(ResponseActionType.DISABLE_USER, request.username, user_id, ResponseStatus.SUCCESS, details)
        except Exception as e:
            return await self._log(ResponseActionType.DISABLE_USER, request.username, user_id, ResponseStatus.FAILED, {**details, "error": str(e)})

    async def send_email(self, request: SendAlertEmailRequest, user_id: str) -> ResponseLogResponse:
        details = {"subject": request.subject, "recipients": request.recipients}
        try:
            result = await send_email(request.recipients, request.subject, request.message)
            details.update(result)
            return await self._log(ResponseActionType.SEND_EMAIL, request.subject, user_id, ResponseStatus.SUCCESS, details)
        except ValueError as e:
            return await self._log(
                ResponseActionType.SEND_EMAIL, request.subject, user_id, ResponseStatus.FAILED, {**details, "error": str(e)}
            )
        except Exception as e:
            return await self._log(ResponseActionType.SEND_EMAIL, request.subject, user_id, ResponseStatus.FAILED, {**details, "error": str(e)})

    async def get_logs(self, limit: int = 50) -> list[ResponseLogResponse]:
        db = get_database()
        docs = await db.response_logs.find().sort("created_at", -1).limit(limit).to_list(length=limit)
        return [self._to_response(d) for d in docs]

    async def get_blocked_ips(self) -> list[dict]:
        db = get_database()
        docs = await db.blocked_ips.find({"is_active": True}).sort("blocked_at", -1).to_list(length=100)
        return [
            {
                "ip_address": d["ip_address"],
                "reason": d.get("reason", ""),
                "blocked_at": d["blocked_at"].isoformat(),
                "duration_hours": d.get("duration_hours", 24),
            }
            for d in docs
        ]

    async def _log(
        self,
        action_type: ResponseActionType,
        target: str,
        user_id: str,
        status: ResponseStatus,
        details: dict,
    ) -> ResponseLogResponse:
        db = get_database()
        now = datetime.now(timezone.utc)
        doc = {
            "action_type": action_type.value,
            "target": target,
            "executed_by": ObjectId(user_id),
            "status": status.value,
            "details": details,
            "created_at": now,
        }
        result = await db.response_logs.insert_one(doc)
        doc["_id"] = result.inserted_id
        return self._to_response(doc)

    def _to_response(self, doc: dict) -> ResponseLogResponse:
        return ResponseLogResponse(
            id=str(doc["_id"]),
            action_type=ResponseActionType(doc["action_type"]),
            target=doc["target"],
            executed_by=str(doc["executed_by"]),
            status=ResponseStatus(doc["status"]),
            details=doc.get("details", {}),
            created_at=doc["created_at"],
        )

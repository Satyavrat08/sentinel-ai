"""AI security chatbot with system data context and rule-based fallback."""

import logging
import uuid
from datetime import datetime, timedelta, timezone

from bson import ObjectId

from app.ai.prompts.investigation import CHATBOT_SYSTEM_PROMPT
from app.ai.providers.openai_provider import OpenAIProvider
from app.core.config import settings
from app.core.database import get_database

logger = logging.getLogger("sentinel.chatbot")


class SecurityChatbot:
    def __init__(self):
        self.provider = OpenAIProvider() if settings.openai_enabled else None

    async def process_message(self, message: str, session_id: str | None, user_id: str) -> dict:
        session_id = session_id or str(uuid.uuid4())
        message = message.strip()
        if not message:
            return {
                "response": "Please enter a question about threats, incidents, or security events.",
                "session_id": session_id,
            }

        context = await self._gather_context(message)
        response = await self._generate_response(message, context)

        await self._save_exchange(session_id, user_id, message, response)

        return {"response": response, "session_id": session_id}

    async def _generate_response(self, message: str, context: str) -> str:
        if self.provider and settings.openai_enabled:
            try:
                user_prompt = f"Context:\n{context}\n\nUser question: {message}"
                return await self.provider.complete(CHATBOT_SYSTEM_PROMPT, user_prompt)
            except Exception:
                logger.exception("OpenAI chat failed — falling back to rule-based response")

        return self._rule_based_response(message, context)

    async def get_history(self, session_id: str, user_id: str) -> list:
        db = get_database()
        doc = await db.chat_sessions.find_one({
            "session_id": session_id,
            "user_id": ObjectId(user_id),
        })
        if not doc:
            return []
        return doc.get("messages", [])

    async def _save_exchange(self, session_id: str, user_id: str, user_msg: str, assistant_msg: str) -> None:
        try:
            db = get_database()
            now = datetime.now(timezone.utc)
            await db.chat_sessions.update_one(
                {"session_id": session_id, "user_id": ObjectId(user_id)},
                {
                    "$setOnInsert": {"session_id": session_id, "user_id": ObjectId(user_id), "created_at": now},
                    "$set": {"updated_at": now},
                    "$push": {
                        "messages": {
                            "$each": [
                                {"role": "user", "content": user_msg, "timestamp": now},
                                {"role": "assistant", "content": assistant_msg, "timestamp": now},
                            ],
                            "$slice": -40,
                        }
                    },
                },
                upsert=True,
            )
        except Exception:
            logger.exception("Failed to persist chat message for session %s", session_id)

    async def _gather_context(self, message: str) -> str:
        db = get_database()
        now = datetime.now(timezone.utc)
        last_24h = now - timedelta(hours=24)
        parts = []

        critical = await db.incidents.find({
            "severity": "critical",
            "created_at": {"$gte": last_24h},
        }).sort("risk_score", -1).limit(5).to_list(length=5)

        if critical:
            parts.append("Critical incidents (24h):")
            for inc in critical:
                parts.append(
                    f"  - {inc.get('title')} | risk={inc.get('risk_score')} | {inc.get('final_verdict', 'N/A')}"
                )

        cursor = db.alerts.aggregate([
            {"$group": {"_id": "$source_ip", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": 5},
        ])
        top_ips = await cursor.to_list(length=5)

        if top_ips:
            parts.append("Top suspicious IPs:")
            for row in top_ips:
                parts.append(f"  - {row['_id']}: {row['count']} alerts")

        open_alerts = await db.alerts.count_documents({"status": "open"})
        total_incidents = await db.incidents.count_documents({})
        critical_open = await db.incidents.count_documents({
            "severity": "critical",
            "status": {"$nin": ["resolved", "closed"]},
        })
        parts.append(f"Open alerts: {open_alerts}")
        parts.append(f"Open critical incidents: {critical_open}")
        parts.append(f"Total incidents: {total_incidents}")

        if "brute force" in message.lower():
            bf = await db.alerts.find({"detection_rule": "brute_force"}).limit(3).to_list(length=3)
            if bf:
                parts.append("Recent brute force alerts:")
                for a in bf:
                    parts.append(f"  - {a['source_ip']} | {a['severity']}")

        blocked = await db.blocked_ips.find({"is_active": True}).limit(5).to_list(length=5)
        if blocked:
            parts.append("Currently blocked IPs:")
            for b in blocked:
                parts.append(f"  - {b.get('ip_address')}")

        return "\n".join(parts) if parts else "No security data available. Run seed_data.py to populate sample threats."

    def _rule_based_response(self, message: str, context: str) -> str:
        lower = message.lower()

        if "critical" in lower and "incident" in lower:
            if "Critical incidents" in context:
                return f"Here are the critical incidents from the last 24 hours:\n\n{context}"
            return "No critical incidents detected in the last 24 hours. Your environment looks stable."

        if "suspicious" in lower and "ip" in lower:
            if "Top suspicious IPs" in context:
                return f"Most suspicious IP addresses by alert volume:\n\n{context}"
            return "No suspicious IP activity recorded yet. Ingest logs or run seed_data.py to generate sample data."

        if "summarize" in lower or "summary" in lower or "threat" in lower:
            return f"Current threat posture summary:\n\n{context}"

        if "block" in lower and "ip" in lower:
            if "Currently blocked IPs" in context:
                return f"Active IP blocks:\n\n{context}"
            return "No IPs are currently blocked. Admins can block IPs from the Response page."

        if "brute force" in lower or ("explain" in lower and "attack" in lower):
            return (
                "A brute force attack is a trial-and-error method where attackers systematically "
                "attempt to gain access by trying many passwords or passphrases. "
                "SENTINEL AI detects this when 20+ failed logins occur from the same IP within 2 minutes.\n\n"
                f"Current system data:\n{context}"
            )

        if "port scan" in lower:
            return (
                "A port scan probes multiple ports on a target host to discover open services. "
                "SENTINEL AI flags scanning when 10+ distinct ports are accessed from one IP.\n\n"
                f"Current system data:\n{context}"
            )

        if "ddos" in lower:
            return (
                "A DDoS attack floods a target with excessive traffic to disrupt availability. "
                "SENTINEL AI detects abnormally high request rates from a single source.\n\n"
                f"Current system data:\n{context}"
            )

        mode_note = ""
        if not settings.openai_enabled:
            mode_note = (
                "\n\n_Note: Running in offline mode (no valid OPENAI_API_KEY). "
                "Set a real API key in .env for full AI responses._"
            )

        return (
            f"I can help with threat analysis. Here's current system context:\n\n{context}\n\n"
            "Try asking: 'Show critical incidents', 'Which IP is most suspicious?', "
            "or 'Summarize current threats'."
            f"{mode_note}"
        )

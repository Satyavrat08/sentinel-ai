"""Rule-based detection engine — orchestrates all detection rules."""

from datetime import datetime, timedelta, timezone

from app.core.database import get_database
from app.services.detection_rules import (
    BruteForceRule,
    CredentialStuffingRule,
    DDoSRule,
    PortScanRule,
    SuspiciousDownloadsRule,
)
from app.services.detection_rules.base import DetectionContext, DetectionResult


class DetectionEngine:
    def __init__(self):
        self.rules = [
            BruteForceRule(),
            PortScanRule(),
            DDoSRule(),
            SuspiciousDownloadsRule(),
            CredentialStuffingRule(),
        ]

    async def evaluate_source_ip(self, source_ip: str, window_minutes: int = 5) -> list[DetectionResult]:
        db = get_database()
        window_end = datetime.now(timezone.utc)
        window_start = window_end - timedelta(minutes=window_minutes)

        logs = await db.logs.find({
            "source_ip": source_ip,
            "timestamp": {"$gte": window_start, "$lte": window_end},
        }).to_list(length=10000)

        if not logs:
            return []

        context = DetectionContext(
            source_ip=source_ip,
            window_start=window_start,
            window_end=window_end,
            logs=logs,
        )

        results = []
        for rule in self.rules:
            result = await rule.evaluate(context)
            if result:
                results.append(result)
        return results

    async def process_new_log(self, log_doc: dict) -> list[DetectionResult]:
        return await self.evaluate_source_ip(log_doc.get("source_ip", ""))

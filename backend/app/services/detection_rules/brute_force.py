from app.services.detection_rules.base import DetectionContext, DetectionResult, DetectionRule


class BruteForceRule(DetectionRule):
    name = "brute_force"
    alert_type = "Brute Force Attack"
    severity = "high"
    mitre_techniques = ["T1110", "T1110.001"]
    THRESHOLD = 20
    WINDOW_SECONDS = 120

from datetime import datetime, timedelta, timezone

from app.services.detection_rules.base import DetectionContext, DetectionResult, DetectionRule


class BruteForceRule(DetectionRule):
    name = "brute_force"
    alert_type = "Brute Force Attack"
    severity = "high"
    mitre_techniques = ["T1110", "T1110.001"]
    THRESHOLD = 20
    WINDOW_SECONDS = 120

    async def evaluate(self, context: DetectionContext) -> DetectionResult | None:
        cutoff = context.window_end - timedelta(seconds=self.WINDOW_SECONDS)
        failed = []
        for log in context.logs:
            if log.get("event_type") not in ("failed_login", "auth_failure"):
                continue
            ts = log.get("timestamp")
            if ts is not None and ts.tzinfo is None:
                ts = ts.replace(tzinfo=timezone.utc)
            if ts is None or ts >= cutoff:
                failed.append(log)
        if len(failed) >= self.THRESHOLD:
            return DetectionResult(
                rule_name=self.name,
                alert_type=self.alert_type,
                source_ip=context.source_ip,
                severity=self.severity,
                log_ids=[str(log["_id"]) for log in failed],
                mitre_techniques=self.mitre_techniques,
                details={"failed_attempts": len(failed)},
            )
        return None

from app.services.detection_rules.base import DetectionContext, DetectionResult, DetectionRule


class DDoSRule(DetectionRule):
    name = "ddos"
    alert_type = "DDoS Attack"
    severity = "critical"
    mitre_techniques = ["T1498", "T1499"]
    REQUEST_THRESHOLD = 500

    async def evaluate(self, context: DetectionContext) -> DetectionResult | None:
        if len(context.logs) >= self.REQUEST_THRESHOLD:
            return DetectionResult(
                rule_name=self.name,
                alert_type=self.alert_type,
                source_ip=context.source_ip,
                severity=self.severity,
                log_ids=[str(log["_id"]) for log in context.logs[:50]],
                mitre_techniques=self.mitre_techniques,
                details={"request_count": len(context.logs)},
            )
        return None

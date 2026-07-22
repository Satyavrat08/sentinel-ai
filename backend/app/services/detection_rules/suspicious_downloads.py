from app.services.detection_rules.base import DetectionContext, DetectionResult, DetectionRule


class SuspiciousDownloadsRule(DetectionRule):
    name = "suspicious_downloads"
    alert_type = "Suspicious Downloads"
    severity = "medium"
    mitre_techniques = ["T1105", "T1567"]
    DOWNLOAD_THRESHOLD = 50

    async def evaluate(self, context: DetectionContext) -> DetectionResult | None:
        downloads = [
            log for log in context.logs
            if log.get("event_type") in ("file_download", "download")
        ]
        if len(downloads) >= self.DOWNLOAD_THRESHOLD:
            return DetectionResult(
                rule_name=self.name,
                alert_type=self.alert_type,
                source_ip=context.source_ip,
                severity=self.severity,
                log_ids=[str(log["_id"]) for log in downloads],
                mitre_techniques=self.mitre_techniques,
                details={"download_count": len(downloads)},
            )
        return None

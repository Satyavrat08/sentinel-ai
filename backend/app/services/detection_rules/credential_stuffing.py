from app.services.detection_rules.base import DetectionContext, DetectionResult, DetectionRule


class CredentialStuffingRule(DetectionRule):
    name = "credential_stuffing"
    alert_type = "Credential Stuffing"
    severity = "high"
    mitre_techniques = ["T1110.004", "T1078"]
    USERNAME_THRESHOLD = 10

    async def evaluate(self, context: DetectionContext) -> DetectionResult | None:
        usernames = set()
        stuff_logs = []
        for log in context.logs:
            username = log.get("raw_data", {}).get("username") or log.get("username")
            if username and log.get("event_type") in ("failed_login", "auth_failure", "login_attempt"):
                usernames.add(username)
                stuff_logs.append(log)
        if len(usernames) >= self.USERNAME_THRESHOLD:
            return DetectionResult(
                rule_name=self.name,
                alert_type=self.alert_type,
                source_ip=context.source_ip,
                severity=self.severity,
                log_ids=[str(log["_id"]) for log in stuff_logs],
                mitre_techniques=self.mitre_techniques,
                details={"unique_usernames": len(usernames)},
            )
        return None

"""AI investigation agent with OpenAI + rule-based fallback."""

import json
import logging

from app.ai.prompts.investigation import INVESTIGATION_SYSTEM_PROMPT
from app.ai.providers.openai_provider import OpenAIProvider
from app.core.config import settings
from app.models.incident import AIAnalysis, TimelineEvent
from app.services.risk_scoring import calculate_risk_score

logger = logging.getLogger("sentinel.ai")


REMEDIATION_MAP = {
    "brute_force": [
        "Block source IP at firewall",
        "Force password reset for targeted accounts",
        "Enable MFA for affected users",
        "Review authentication logs",
    ],
    "port_scan": [
        "Block scanning IP",
        "Review exposed services and ports",
        "Enable IDS/IPS rules for port scan detection",
    ],
    "ddos": [
        "Enable rate limiting on edge",
        "Block attacking IP ranges",
        "Scale infrastructure if needed",
        "Contact ISP for upstream filtering",
    ],
    "suspicious_downloads": [
        "Block source IP",
        "Scan downloaded files for malware",
        "Review web server access controls",
    ],
    "credential_stuffing": [
        "Block source IP",
        "Force password reset for affected accounts",
        "Enable CAPTCHA on login",
        "Enable MFA organization-wide",
    ],
}


class InvestigationAgent:
    def __init__(self):
        self.provider = OpenAIProvider() if settings.openai_enabled else None

    async def investigate(self, alert: dict, related_logs: list[dict]) -> AIAnalysis:
        if self.provider and settings.openai_enabled:
            try:
                return await self._ai_investigate(alert, related_logs)
            except Exception:
                logger.exception("OpenAI investigation failed, using rule-based fallback")

        return self._rule_based_investigate(alert, related_logs)

    async def _ai_investigate(self, alert: dict, related_logs: list[dict]) -> AIAnalysis:
        user_prompt = json.dumps({
            "alert": {k: str(v) if k == "_id" else v for k, v in alert.items()},
            "related_logs": [
                {k: str(v) if k == "_id" else v for k, v in log.items()}
                for log in related_logs[:100]
            ],
        }, default=str)

        response = await self.provider.complete(
            INVESTIGATION_SYSTEM_PROMPT,
            user_prompt,
            json_mode=True,
        )
        data = json.loads(response)
        return AIAnalysis(**data)

    def _rule_based_investigate(self, alert: dict, related_logs: list[dict]) -> AIAnalysis:
        rule = alert.get("detection_rule", "unknown")
        alert_type = alert.get("alert_type", "Security Threat")
        severity = alert.get("severity", "medium")
        source_ip = alert.get("source_ip", "unknown")
        ti_match = alert.get("threat_intel_match", False)
        log_count = len(related_logs)

        risk_score = calculate_risk_score(severity, log_count, ti_match, ai_confidence=0.7)

        timeline = []
        for log in sorted(related_logs, key=lambda x: x.get("timestamp", ""))[:20]:
            timeline.append(TimelineEvent(
                timestamp=log.get("timestamp"),
                event=f"{log.get('event_type')} from {log.get('source_ip')}",
                source=log.get("source_type", "log"),
            ))

        actions = REMEDIATION_MAP.get(rule, [
            "Investigate source IP activity",
            "Review related security logs",
            "Escalate to senior analyst if confirmed",
        ])

        if ti_match:
            actions.insert(0, f"Immediate: block known malicious IP {source_ip}")

        verdict = "Confirmed malicious activity" if risk_score >= 70 else (
            "Suspicious activity — requires analyst review" if risk_score >= 40 else "Low confidence — monitor"
        )

        return AIAnalysis(
            incident_summary=(
                f"Detected {alert_type} from {source_ip}. "
                f"Rule '{rule}' triggered with {log_count} related log events. "
                f"{'Source IP matches threat intelligence database.' if ti_match else ''}"
            ),
            threat_classification=alert_type,
            threat_explanation=(
                f"A {alert_type.lower()} pattern was detected originating from {source_ip}. "
                f"The detection rule '{rule}' matched {log_count} correlated events."
            ),
            root_cause=(
                f"Repeated malicious activity from {source_ip} triggered automated detection. "
                f"{'Known threat actor infrastructure identified via threat intel.' if ti_match else 'No prior threat intel match.'}"
            ),
            risk_score=risk_score,
            severity=severity,
            timeline=timeline,
            recommended_actions=actions,
            mitigation_steps=[
                {"action": f"Block malicious IP {source_ip}", "priority": "critical", "category": "block_ip"},
                {"action": "Rotate credentials for affected accounts", "priority": "high", "category": "rotate_credentials"},
                {"action": "Enable MFA for targeted users", "priority": "high", "category": "enable_mfa"},
                {"action": "Isolate affected host from network", "priority": "medium", "category": "isolate_host"},
            ],
            final_verdict=verdict,
            mitre_mapping=alert.get("mitre_techniques", []),
        )

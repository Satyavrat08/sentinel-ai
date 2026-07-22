"""Risk scoring engine — implementation in Phase 2."""


def calculate_risk_score(
    severity: str,
    log_volume: int,
    threat_intel_match: bool,
    ai_confidence: float = 0.5,
) -> int:
    severity_weights = {"low": 10, "medium": 30, "high": 60, "critical": 90}
    base = severity_weights.get(severity, 20)
    volume_factor = min(log_volume / 100, 1.0) * 20
    ti_factor = 25 if threat_intel_match else 0
    ai_factor = ai_confidence * 25
    return min(int(base * 0.3 + volume_factor + ti_factor + ai_factor), 100)

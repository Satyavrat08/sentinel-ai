import pytest
from datetime import datetime, timezone, timedelta

from app.services.detection_rules.brute_force import BruteForceRule
from app.services.detection_rules.base import DetectionContext
from app.services.risk_scoring import calculate_risk_score


@pytest.mark.asyncio
async def test_brute_force_rule_triggers():
    rule = BruteForceRule()
    now = datetime.now(timezone.utc)
    logs = [
        {"_id": f"id{i}", "event_type": "failed_login", "timestamp": now - timedelta(seconds=i)}
        for i in range(25)
    ]
    context = DetectionContext(
        source_ip="10.0.0.1",
        window_start=now - timedelta(minutes=5),
        window_end=now,
        logs=logs,
    )
    result = await rule.evaluate(context)
    assert result is not None
    assert result.rule_name == "brute_force"
    assert result.severity == "high"


@pytest.mark.asyncio
async def test_brute_force_rule_below_threshold():
    rule = BruteForceRule()
    now = datetime.now(timezone.utc)
    logs = [
        {"_id": f"id{i}", "event_type": "failed_login", "timestamp": now - timedelta(seconds=i)}
        for i in range(5)
    ]
    context = DetectionContext(
        source_ip="10.0.0.1",
        window_start=now - timedelta(minutes=5),
        window_end=now,
        logs=logs,
    )
    result = await rule.evaluate(context)
    assert result is None


def test_risk_score_critical_with_ti():
    score = calculate_risk_score("critical", 100, threat_intel_match=True, ai_confidence=0.9)
    assert score >= 70
    assert score <= 100

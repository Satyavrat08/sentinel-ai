"""API tests for reports, response, threat intel, and dashboard."""

from datetime import datetime, timezone

import pytest
from bson import ObjectId


@pytest.mark.asyncio
async def test_dashboard_overview(client, mock_db, admin_user, admin_headers):
    now = datetime.now(timezone.utc)
    await mock_db.alerts.insert_one({
        "alert_type": "Test Alert",
        "source_ip": "1.2.3.4",
        "severity": "high",
        "status": "open",
        "detection_rule": "test",
        "log_ids": [],
        "mitre_techniques": [],
        "threat_intel_match": False,
        "created_at": now,
        "updated_at": now,
    })

    response = await client.get("/api/v1/dashboard/overview", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["total_alerts"] >= 1
    assert "alerts_by_severity" in data
    assert "live_alert_feed" in data


@pytest.mark.asyncio
async def test_list_and_update_alerts(client, mock_db, analyst_user, analyst_headers):
    now = datetime.now(timezone.utc)
    result = await mock_db.alerts.insert_one({
        "alert_type": "Brute Force Attack",
        "source_ip": "10.0.0.1",
        "severity": "high",
        "status": "open",
        "detection_rule": "brute_force",
        "log_ids": [],
        "mitre_techniques": ["T1110"],
        "threat_intel_match": False,
        "created_at": now,
        "updated_at": now,
    })

    listing = await client.get("/api/v1/alerts", headers=analyst_headers)
    assert listing.status_code == 200
    assert len(listing.json()) >= 1

    update = await client.patch(
        f"/api/v1/alerts/{result.inserted_id}",
        json={"status": "investigating"},
        headers=analyst_headers,
    )
    assert update.status_code == 200
    assert update.json()["status"] == "investigating"


@pytest.mark.asyncio
async def test_threat_intel_crud(client, mock_db, analyst_user, analyst_headers):
    add = await client.post(
        "/api/v1/threat-intel",
        json={
            "ioc_type": "ip",
            "ioc_value": "66.66.66.66",
            "threat_type": "Test Threat",
            "severity": "high",
        },
        headers=analyst_headers,
    )
    assert add.status_code == 201

    check = await client.post(
        "/api/v1/threat-intel/check",
        json={"value": "66.66.66.66"},
        headers=analyst_headers,
    )
    assert check.status_code == 200
    assert check.json()["is_malicious"] is True


@pytest.mark.asyncio
async def test_generate_daily_report(client, mock_db, analyst_user, analyst_headers):
    now = datetime.now(timezone.utc)
    await mock_db.alerts.insert_one({
        "alert_type": "Test",
        "source_ip": "1.1.1.1",
        "severity": "low",
        "status": "open",
        "detection_rule": "test",
        "log_ids": [],
        "mitre_techniques": [],
        "threat_intel_match": False,
        "created_at": now,
        "updated_at": now,
    })

    response = await client.post(
        "/api/v1/reports/generate",
        json={"report_type": "daily", "format": "csv"},
        headers=analyst_headers,
    )
    assert response.status_code == 201
    assert response.json()["format"] == "csv"
    assert response.json()["file_path"]


@pytest.mark.asyncio
async def test_block_ip_response(client, mock_db, mock_redis, admin_user, admin_headers):
    response = await client.post(
        "/api/v1/response/block-ip",
        json={"ip_address": "99.99.99.99", "reason": "E2E test block"},
        headers=admin_headers,
    )
    assert response.status_code == 200
    assert response.json()["status"] == "success"
    assert response.json()["action_type"] == "block_ip"

    blocked = await client.get("/api/v1/response/blocked-ips", headers=admin_headers)
    assert blocked.status_code == 200
    ips = [b["ip_address"] for b in blocked.json()]
    assert "99.99.99.99" in ips


@pytest.mark.asyncio
async def test_chatbot_message(client, mock_db, admin_user, admin_headers):
    response = await client.post(
        "/api/v1/chat/message",
        json={"message": "Summarize current threats"},
        headers=admin_headers,
    )
    assert response.status_code == 200
    data = response.json()
    assert "response" in data
    assert "session_id" in data
    assert len(data["response"]) > 10


@pytest.mark.asyncio
async def test_chatbot_openai_fallback(client, mock_db, admin_user, admin_headers):
    """Chatbot falls back to rule-based when OpenAI call fails."""
    from app.api import chat as chat_module

    class FailingProvider:
        async def complete(self, *_args, **_kwargs):
            raise RuntimeError("OpenAI unavailable")

    chat_module.chatbot.provider = FailingProvider()

    response = await client.post(
        "/api/v1/chat/message",
        json={"message": "Summarize current threats"},
        headers=admin_headers,
    )
    assert response.status_code == 200
    data = response.json()
    assert "response" in data
    assert len(data["response"]) > 20

    chat_module.chatbot.provider = None

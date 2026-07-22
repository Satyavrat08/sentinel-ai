"""End-to-end tests: log ingestion → detection → alerts → incidents."""

from datetime import datetime, timedelta, timezone

import pytest
from app.core.config import settings
from app.services.pipeline import pipeline


@pytest.mark.asyncio
@pytest.mark.e2e
async def test_log_ingestion_via_api_key(client, mock_db):
    response = await client.post(
        "/api/v1/logs/ingest",
        json={
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "source_type": "linux_auth",
            "source_ip": "10.99.0.1",
            "destination_ip": "10.0.0.5",
            "event_type": "failed_login",
            "severity": "medium",
            "raw_data": {"username": "root"},
        },
        headers={"X-API-Key": settings.LOG_INGESTION_API_KEY},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["source_ip"] == "10.99.0.1"
    assert await mock_db.logs.count_documents({}) >= 1


@pytest.mark.asyncio
@pytest.mark.e2e
async def test_brute_force_detection_pipeline(mock_db, mock_redis):
    now = datetime.now(timezone.utc)
    attacker = "203.0.113.99"

    for i in range(25):
        await mock_db.logs.insert_one({
            "timestamp": now - timedelta(seconds=i * 3),
            "source_type": "linux_auth",
            "source_ip": attacker,
            "destination_ip": "10.0.0.5",
            "event_type": "failed_login",
            "severity": "medium",
            "raw_data": {"username": f"user{i}"},
            "geo": {},
            "threat_intel_match": False,
            "ioc_ids": [],
            "created_at": now,
        })

    alert_ids = await pipeline.process_source_ip(attacker)
    assert len(alert_ids) >= 1

    alert = await mock_db.alerts.find_one({"source_ip": attacker})
    assert alert is not None
    assert alert["detection_rule"] == "brute_force"
    assert alert["severity"] == "high"

    incident = await mock_db.incidents.find_one({"alert_ids": alert["_id"]})
    assert incident is not None
    assert incident["risk_score"] > 0
    assert incident["incident_summary"]


@pytest.mark.asyncio
@pytest.mark.e2e
async def test_port_scan_detection(mock_db, mock_redis):
    now = datetime.now(timezone.utc)
    scanner = "198.51.100.50"

    for port in range(20, 35):
        await mock_db.logs.insert_one({
            "timestamp": now - timedelta(seconds=port),
            "source_type": "firewall",
            "source_ip": scanner,
            "destination_ip": "10.0.0.1",
            "event_type": "connection_attempt",
            "severity": "low",
            "raw_data": {"port": port},
            "geo": {},
            "threat_intel_match": False,
            "ioc_ids": [],
            "created_at": now,
        })

    alert_ids = await pipeline.process_source_ip(scanner)
    assert len(alert_ids) >= 1
    alert = await mock_db.alerts.find_one({"detection_rule": "port_scan"})
    assert alert["alert_type"] == "Port Scan"


@pytest.mark.asyncio
@pytest.mark.e2e
async def test_alert_deduplication(mock_db, mock_redis):
    now = datetime.now(timezone.utc)
    ip = "10.10.10.10"

    for i in range(25):
        await mock_db.logs.insert_one({
            "timestamp": now - timedelta(seconds=i),
            "source_type": "linux_auth",
            "source_ip": ip,
            "event_type": "failed_login",
            "severity": "medium",
            "raw_data": {},
            "geo": {},
            "created_at": now,
        })

    first = await pipeline.process_source_ip(ip)
    second = await pipeline.process_source_ip(ip)

    assert len(first) >= 1
    assert len(second) == 0  # deduplicated within 5 minutes


@pytest.mark.asyncio
@pytest.mark.e2e
async def test_full_api_flow(client, mock_db, admin_user, admin_headers):
    """Ingest via API → list alerts → get dashboard."""
    ingest = await client.post(
        "/api/v1/logs/ingest/bulk",
        json=[{
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "source_type": "firewall",
            "source_ip": "172.16.0.99",
            "event_type": "connection_attempt",
            "severity": "low",
            "raw_data": {"port": 443},
        }],
        headers={"X-API-Key": settings.LOG_INGESTION_API_KEY},
    )
    assert ingest.status_code == 201

    alerts = await client.get("/api/v1/alerts", headers=admin_headers)
    assert alerts.status_code == 200

    dashboard = await client.get("/api/v1/dashboard/overview", headers=admin_headers)
    assert dashboard.status_code == 200
    data = dashboard.json()
    assert "total_alerts" in data
    assert "threat_score" in data

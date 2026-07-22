"""
SENTINEL AI — Full database seed script.

Seeds users, threat intel, logs for all 5 detection rules, runs detection
pipeline, and prints a summary.

Usage:
  python scripts/seed_data.py           # Seed (skip existing)
  python scripts/seed_data.py --reset   # Drop collections and re-seed
  python scripts/seed_data.py --full    # Reset + extended dataset
"""

import argparse
import asyncio
import random
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app.core.config import settings
from app.core.security import get_password_hash
from app.services.pipeline import pipeline

# Attack source IPs
ATTACKER_IP = "103.152.112.162"       # Brute force
SCANNER_IP = "45.33.32.156"           # Port scan
DDOS_IP = "198.51.100.77"             # DDoS
DOWNLOAD_IP = "203.0.113.45"          # Suspicious downloads
STUFFING_IP = "185.220.101.45"        # Credential stuffing

COLLECTIONS = [
    "users", "logs", "alerts", "incidents", "reports",
    "response_logs", "threat_intelligence", "blocked_ips",
]


async def reset_database(db):
    print("Resetting collections...")
    for name in COLLECTIONS:
        await db[name].drop()
    print("  All collections dropped.")


async def seed_users(db):
    now = datetime.now(timezone.utc)
    users = [
        {"email": "admin@sentinel.ai", "username": "admin", "password": "Admin@123", "role": "admin"},
        {"email": "analyst@sentinel.ai", "username": "analyst", "password": "Analyst@123", "role": "analyst"},
        {"email": "viewer@sentinel.ai", "username": "viewer", "password": "Viewer@123", "role": "viewer"},
    ]
    count = 0
    for u in users:
        if not await db.users.find_one({"email": u["email"]}):
            await db.users.insert_one({
                "email": u["email"],
                "username": u["username"],
                "hashed_password": get_password_hash(u["password"]),
                "role": u["role"],
                "is_active": True,
                "created_at": now,
                "updated_at": now,
                "last_login": None,
            })
            print(f"  + user: {u['email']} ({u['role']})")
            count += 1
    return count


async def seed_threat_intel(db):
    now = datetime.now(timezone.utc)
    iocs = [
        {"ioc_type": "ip", "ioc_value": STUFFING_IP, "threat_type": "Tor Exit Node", "severity": "high"},
        {"ioc_type": "ip", "ioc_value": SCANNER_IP, "threat_type": "Known Scanner", "severity": "medium"},
        {"ioc_type": "ip", "ioc_value": ATTACKER_IP, "threat_type": "Brute Force Source", "severity": "critical"},
        {"ioc_type": "ip", "ioc_value": DDOS_IP, "threat_type": "DDoS Botnet", "severity": "critical"},
        {"ioc_type": "ip", "ioc_value": DOWNLOAD_IP, "threat_type": "Malware Distributor", "severity": "high"},
        {"ioc_type": "domain", "ioc_value": "malware-c2.evil.com", "threat_type": "C2 Server", "severity": "critical"},
        {"ioc_type": "domain", "ioc_value": "phish-login.xyz", "threat_type": "Phishing", "severity": "high"},
        {"ioc_type": "hash", "ioc_value": "a1b2c3d4e5f6789012345678abcdef01", "threat_type": "Emotet Sample", "severity": "critical"},
        {"ioc_type": "url", "ioc_value": "http://evil.com/payload.exe", "threat_type": "Malware URL", "severity": "critical"},
    ]
    count = 0
    for ioc in iocs:
        if not await db.threat_intelligence.find_one({"ioc_value": ioc["ioc_value"]}):
            await db.threat_intelligence.insert_one({
                **ioc,
                "source_feed": "seed",
                "description": f"Sample IOC: {ioc['threat_type']}",
                "first_seen": now - timedelta(days=30),
                "last_seen": now,
                "is_active": True,
            })
            print(f"  + IOC [{ioc['ioc_type']}]: {ioc['ioc_value']}")
            count += 1
    return count


async def _insert_log(db, **kwargs):
    now = datetime.now(timezone.utc)
    doc = {
        "created_at": now,
        "threat_intel_match": False,
        "ioc_ids": [],
        **kwargs,
    }
    await db.logs.insert_one(doc)


async def seed_brute_force(db):
    now = datetime.now(timezone.utc)
    for i in range(25):
        await _insert_log(
            db,
            timestamp=now - timedelta(seconds=random.randint(5, 110)),
            source_type="linux_auth",
            source_ip=ATTACKER_IP,
            destination_ip="10.0.0.5",
            event_type="failed_login",
            severity="medium",
            raw_data={"username": f"user{i % 5}", "port": 22},
            geo={"country": "IN", "city": "Mumbai", "lat": 19.07, "lon": 72.87},
            threat_intel_match=True,
        )
    print(f"  + 25 brute-force logs ({ATTACKER_IP})")


async def seed_port_scan(db):
    now = datetime.now(timezone.utc)
    for port in range(20, 35):
        await _insert_log(
            db,
            timestamp=now - timedelta(seconds=random.randint(30, 200)),
            source_type="firewall",
            source_ip=SCANNER_IP,
            destination_ip="10.0.0.1",
            event_type="connection_attempt",
            severity="low",
            raw_data={"port": port, "protocol": "tcp", "action": "deny"},
            geo={"country": "US", "city": "Dallas", "lat": 32.78, "lon": -96.80},
            threat_intel_match=True,
        )
    print(f"  + 15 port-scan logs ({SCANNER_IP})")


async def seed_ddos(db):
    now = datetime.now(timezone.utc)
    for i in range(520):
        await _insert_log(
            db,
            timestamp=now - timedelta(seconds=random.randint(1, 55)),
            source_type="web_server",
            source_ip=DDOS_IP,
            destination_ip="10.0.0.10",
            event_type="page_view",
            severity="low",
            raw_data={"url": "/", "method": "GET", "status_code": 200},
            geo={"country": "CN", "city": "Beijing", "lat": 39.90, "lon": 116.40},
            threat_intel_match=True,
        )
    print(f"  + 520 DDoS logs ({DDOS_IP})")


async def seed_suspicious_downloads(db):
    now = datetime.now(timezone.utc)
    for i in range(55):
        await _insert_log(
            db,
            timestamp=now - timedelta(seconds=random.randint(60, 500)),
            source_type="web_server",
            source_ip=DOWNLOAD_IP,
            destination_ip="10.0.0.20",
            event_type="file_download",
            severity="medium",
            raw_data={"url": f"/files/payload_{i}.exe", "bytes": random.randint(10000, 500000)},
            geo={"country": "RU", "city": "Moscow", "lat": 55.75, "lon": 37.62},
            threat_intel_match=True,
        )
    print(f"  + 55 suspicious download logs ({DOWNLOAD_IP})")


async def seed_credential_stuffing(db):
    now = datetime.now(timezone.utc)
    for i in range(15):
        await _insert_log(
            db,
            timestamp=now - timedelta(seconds=random.randint(20, 280)),
            source_type="linux_auth",
            source_ip=STUFFING_IP,
            destination_ip="10.0.0.5",
            event_type="failed_login",
            severity="medium",
            raw_data={"username": f"victim_user_{i}", "port": 22},
            geo={"country": "DE", "city": "Berlin", "lat": 52.52, "lon": 13.40},
            threat_intel_match=True,
        )
    print(f"  + 15 credential stuffing logs ({STUFFING_IP})")


async def seed_normal_traffic(db, count=20):
    now = datetime.now(timezone.utc)
    for i in range(count):
        await _insert_log(
            db,
            timestamp=now - timedelta(hours=random.randint(1, 48)),
            source_type="web_server",
            source_ip=f"192.168.1.{10 + (i % 50)}",
            destination_ip="10.0.0.10",
            event_type="page_view",
            severity="low",
            raw_data={"url": "/dashboard", "method": "GET", "status_code": 200},
            geo={"country": "US", "city": "New York", "lat": 40.71, "lon": -74.01},
        )
    print(f"  + {count} normal traffic logs")


async def seed_windows_events(db):
    """Extra logs for full dataset."""
    now = datetime.now(timezone.utc)
    events = [
        (4625, "failed_login", "high"),
        (4624, "successful_login", "low"),
        (4720, "user_created", "medium"),
    ]
    for i, (event_id, event_type, severity) in enumerate(events * 5):
        await _insert_log(
            db,
            timestamp=now - timedelta(hours=i),
            source_type="windows_event",
            source_ip=f"10.0.0.{i % 20 + 1}",
            destination_ip="10.0.0.100",
            event_type=event_type,
            severity=severity,
            raw_data={"event_id": event_id, "user": f"DOMAIN\\user{i}"},
            geo={"country": "US", "city": "Chicago", "lat": 41.88, "lon": -87.63},
        )
    print("  + 15 Windows event logs")


async def run_detection():
    print("\n[Detection Pipeline]")
    ips = [ATTACKER_IP, SCANNER_IP, DDOS_IP, DOWNLOAD_IP, STUFFING_IP]
    total_alerts = 0
    for ip in ips:
        alert_ids = await pipeline.process_source_ip(ip)
        print(f"  + {ip}: {len(alert_ids)} alert(s)")
        total_alerts += len(alert_ids)
    return total_alerts


async def print_summary(db):
    print("\n" + "=" * 50)
    print("SEED SUMMARY")
    print("=" * 50)
    counts = {
        "Users": await db.users.count_documents({}),
        "Logs": await db.logs.count_documents({}),
        "Alerts": await db.alerts.count_documents({}),
        "Incidents": await db.incidents.count_documents({}),
        "IOCs": await db.threat_intelligence.count_documents({}),
    }
    for label, count in counts.items():
        print(f"  {label:12} {count}")
    print("=" * 50)
    print("\nCredentials:")
    print("  admin@sentinel.ai   / Admin@123   (admin)")
    print("  analyst@sentinel.ai / Analyst@123 (analyst)")
    print("  viewer@sentinel.ai  / Viewer@123  (viewer)")
    print("\nOpen http://localhost:3000 and login as admin.")


async def seed(reset: bool = False, full: bool = False):
    from app.core.database import connect_db, close_db

    await connect_db()
    from app.core.database import get_database
    db = get_database()

    print("SENTINEL AI — Database Seeder")
    print(f"MongoDB: {settings.MONGODB_URL}/{settings.MONGODB_DB_NAME}\n")

    if reset or full:
        await reset_database(db)

    print("[Users]")
    await seed_users(db)

    print("\n[Threat Intelligence]")
    await seed_threat_intel(db)

    print("\n[Attack Logs]")
    await seed_brute_force(db)
    await seed_port_scan(db)
    await seed_ddos(db)
    await seed_suspicious_downloads(db)
    await seed_credential_stuffing(db)
    await seed_normal_traffic(db, count=20 if full else 10)
    if full:
        await seed_windows_events(db)

    await run_detection()
    await print_summary(db)
    await close_db()


def main():
    parser = argparse.ArgumentParser(description="Seed SENTINEL AI database")
    parser.add_argument("--reset", action="store_true", help="Drop all collections before seeding")
    parser.add_argument("--full", action="store_true", help="Reset + extended dataset")
    args = parser.parse_args()
    asyncio.run(seed(reset=args.reset or args.full, full=args.full))


if __name__ == "__main__":
    main()

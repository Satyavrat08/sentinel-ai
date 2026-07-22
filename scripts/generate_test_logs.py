"""Enhanced live log generator — simulates all 5 attack types."""

import argparse
import asyncio
import random
import sys
from datetime import datetime, timezone
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))
from app.core.config import settings

API_URL = f"http://localhost:{settings.API_PORT}{settings.API_PREFIX}/logs/ingest"
API_KEY = settings.LOG_INGESTION_API_KEY

SCENARIOS = {
    "brute_force": ("failed_login", "linux_auth", "103.152.112.162"),
    "port_scan": ("connection_attempt", "firewall", "45.33.32.156"),
    "ddos": ("page_view", "web_server", "198.51.100.77"),
    "downloads": ("file_download", "web_server", "203.0.113.45"),
    "stuffing": ("failed_login", "linux_auth", "185.220.101.45"),
    "normal": ("page_view", "web_server", "192.168.1.50"),
}


async def send_log(client: httpx.AsyncClient, event_type: str, source_type: str, source_ip: str, extra: dict | None = None):
    payload = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "source_type": source_type,
        "source_ip": source_ip,
        "destination_ip": "10.0.0.5",
        "event_type": event_type,
        "severity": "medium" if "failed" in event_type else "low",
        "raw_data": extra or {"port": random.randint(20, 65535), "username": f"user{random.randint(1, 20)}"},
    }
    try:
        resp = await client.post(API_URL, json=payload, headers={"X-API-Key": API_KEY})
        symbol = "+" if resp.status_code == 201 else "x"
        print(f"  [{symbol}] {event_type} from {source_ip}")
        return resp.status_code == 201
    except Exception as e:
        print(f"  [!] failed: {e}")
        return False


async def main():
    parser = argparse.ArgumentParser(description="Generate live test logs")
    parser.add_argument("--count", type=int, default=30, help="Number of logs to send")
    parser.add_argument("--scenario", choices=list(SCENARIOS.keys()) + ["all"], default="all")
    parser.add_argument("--burst", action="store_true", help="Rapid burst (no delay)")
    args = parser.parse_args()

    print(f"Generating {args.count} logs → {API_URL}")
    success = 0

    async with httpx.AsyncClient(timeout=10.0) as client:
        for i in range(args.count):
            if args.scenario == "all":
                name, (event_type, source_type, source_ip) = random.choice(list(SCENARIOS.items()))
            else:
                event_type, source_type, source_ip = SCENARIOS[args.scenario]
                name = args.scenario

            extra = {}
            if name == "port_scan":
                extra = {"port": 20 + (i % 20), "protocol": "tcp"}
            elif name == "stuffing":
                extra = {"username": f"victim_{i}"}

            if await send_log(client, event_type, source_type, source_ip, extra):
                success += 1

            if not args.burst:
                await asyncio.sleep(0.3)

    print(f"\nDone: {success}/{args.count} logs ingested.")


if __name__ == "__main__":
    asyncio.run(main())

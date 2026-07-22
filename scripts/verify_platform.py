"""
Verify all SENTINEL AI platform services are running.

Usage:
  python scripts/verify_platform.py
"""

import asyncio
import sys
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))
from app.core.config import settings

CHECKS = []


def check(name: str, ok: bool, detail: str = ""):
    status = "PASS" if ok else "FAIL"
    CHECKS.append(ok)
    print(f"  [{status}] {name}" + (f" — {detail}" if detail else ""))


async def main():
    print("SENTINEL AI — Platform Verification\n")

    # Backend health
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get(f"http://localhost:{settings.API_PORT}/health")
            check("Backend health", r.status_code == 200, r.json().get("status", ""))
    except Exception as e:
        check("Backend health", False, str(e))

    # API docs
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get(f"http://localhost:{settings.API_PORT}/docs")
            check("API docs", r.status_code == 200)
    except Exception as e:
        check("API docs", False, str(e))

    # Frontend
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get("http://localhost:3000")
            check("Frontend", r.status_code in (200, 307, 308))
    except Exception as e:
        check("Frontend", False, str(e))

    # Auth login
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.post(f"http://localhost:{settings.API_PORT}{settings.API_PREFIX}/auth/login", json={
                "email": "admin@sentinel.ai",
                "password": "Admin@123",
            })
            if r.status_code == 200:
                token = r.json()["access_token"]
                check("Auth login", True, "admin@sentinel.ai")

                # Dashboard
                dr = await client.get(
                    f"http://localhost:{settings.API_PORT}{settings.API_PREFIX}/dashboard/overview",
                    headers={"Authorization": f"Bearer {token}"},
                )
                check("Dashboard API", dr.status_code == 200, f"{dr.json().get('total_alerts', 0)} alerts")
            else:
                check("Auth login", False, f"HTTP {r.status_code} — run seed_data.py")
    except Exception as e:
        check("Auth login", False, str(e))

    # MongoDB (indirect via alerts endpoint)
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.post(f"http://localhost:{settings.API_PORT}{settings.API_PREFIX}/auth/login", json={
                "email": "admin@sentinel.ai", "password": "Admin@123",
            })
            if r.status_code == 200:
                token = r.json()["access_token"]
                ar = await client.get(
                    f"http://localhost:{settings.API_PORT}{settings.API_PREFIX}/alerts",
                    headers={"Authorization": f"Bearer {token}"},
                )
                check("MongoDB (alerts)", ar.status_code == 200)
            else:
                check("MongoDB (alerts)", False, "auth failed")
    except Exception as e:
        check("MongoDB (alerts)", False, str(e))

    print()
    passed = sum(CHECKS)
    total = len(CHECKS)
    print(f"Result: {passed}/{total} checks passed")

    if passed < total:
        print("\nTroubleshooting:")
        print("  1. docker-compose up -d")
        print("  2. python scripts/seed_data.py --reset")
        print("  3. cd frontend && npm run dev")
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())

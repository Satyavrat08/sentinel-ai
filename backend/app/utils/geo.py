import httpx

from app.core.config import settings


async def get_geo_location(ip: str) -> dict:
    if ip in ("127.0.0.1", "localhost", "::1") or ip.startswith("192.168.") or ip.startswith("10."):
        return {"country": "Local", "city": "Internal", "lat": 0.0, "lon": 0.0}

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(f"{settings.GEOIP_API_URL}/{ip}")
            if response.status_code == 200:
                data = response.json()
                return {
                    "country": data.get("country"),
                    "city": data.get("city"),
                    "lat": data.get("lat"),
                    "lon": data.get("lon"),
                }
    except Exception:
        pass
    return {"country": None, "city": None, "lat": None, "lon": None}

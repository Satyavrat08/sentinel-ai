import socket

from fastapi import APIRouter

from app.core.config import settings

router = APIRouter()


def _get_lan_ip() -> str | None:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except OSError:
        return None


@router.get("/network-info")
async def network_info():
    lan_ip = _get_lan_ip()
    frontend_url = settings.FRONTEND_URL.strip() or (f"http://{lan_ip}:3000" if lan_ip else None)
    api_base = settings.API_PUBLIC_URL.strip() or (f"http://{lan_ip}:8000" if lan_ip else None)
    api_url = f"{api_base.rstrip('/')}{settings.API_PREFIX}" if api_base else None
    ws_url = None
    if api_base:
        ws_url = api_base.replace("https://", "wss://").replace("http://", "ws://") + "/ws"

    return {
        "lan_ip": lan_ip,
        "frontend_url": frontend_url,
        "api_url": api_url,
        "ws_url": ws_url,
        "environment": settings.ENVIRONMENT.value,
        "instructions": (
            "For production, set FRONTEND_URL and NEXT_PUBLIC_API_URL. "
            "For LAN dev, open frontend_url on devices on the same WiFi."
        ),
    }

import json
from typing import Any

from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[str, list[WebSocket]] = {
            "alerts": [],
            "dashboard": [],
            "chat": [],
        }

    async def connect(self, channel: str, websocket: WebSocket):
        await websocket.accept()
        if channel not in self.active_connections:
            self.active_connections[channel] = []
        self.active_connections[channel].append(websocket)

    def disconnect(self, channel: str, websocket: WebSocket):
        if channel in self.active_connections:
            self.active_connections[channel] = [
                ws for ws in self.active_connections[channel] if ws != websocket
            ]

    async def broadcast(self, channel: str, event_type: str, data: Any):
        message = json.dumps({"type": event_type, "data": data})
        for connection in self.active_connections.get(channel, []):
            try:
                await connection.send_text(message)
            except Exception:
                pass


manager = ConnectionManager()

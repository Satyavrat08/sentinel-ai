from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.websocket.manager import manager

websocket_router = APIRouter()


@websocket_router.websocket("/ws/{channel}")
async def websocket_endpoint(websocket: WebSocket, channel: str):
    if channel not in ("alerts", "dashboard", "chat"):
        await websocket.close(code=4000)
        return

    await manager.connect(channel, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(channel, websocket)

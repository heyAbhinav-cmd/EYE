from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from typing import Optional
import copy
import json
from datetime import datetime

from data.notifications import NOTIFICATIONS
from utils import paginate

router = APIRouter()

_notifications = copy.deepcopy(NOTIFICATIONS)
_notif_seq = [len(NOTIFICATIONS) + 1]
_ws_clients: list = []


@router.get("")
def list_notifications(
    read: Optional[bool] = None,
    type: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(_notifications)

    if read is not None:
        items = [n for n in items if n.get("read") == read]
    if type:
        items = [n for n in items if n.get("type") == type]

    items.sort(key=lambda n: n.get("timestamp", ""), reverse=True)
    return paginate(items, page, pageSize)


@router.get("/unread-count")
def get_unread_count():
    count = sum(1 for n in _notifications if not n.get("read", True))
    return {"unreadCount": count}


@router.patch("/{notif_id}/read")
def mark_read(notif_id: str):
    notif = next((n for n in _notifications if n["id"] == notif_id), None)
    if notif:
        notif["read"] = True
    return {"ok": True}


@router.post("/mark-all-read")
def mark_all_read():
    for n in _notifications:
        n["read"] = True
    return {"ok": True}


@router.post("")
def create_notification(body: dict):
    now = datetime.utcnow().isoformat() + "Z"
    new_notif = {
        "id": f"notif-{_notif_seq[0]}",
        "timestamp": now,
        "read": False,
        "targetId": None,
        **body,
    }
    _notif_seq[0] += 1
    _notifications.insert(0, new_notif)
    return new_notif


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    _ws_clients.append(websocket)
    try:
        # Send initial unread count
        unread = sum(1 for n in _notifications if not n.get("read", True))
        await websocket.send_text(json.dumps({
            "type": "init",
            "unreadCount": unread,
            "notifications": _notifications[:10],
        }))

        while True:
            data = await websocket.receive_text()
            msg = json.loads(data)

            if msg.get("action") == "ping":
                await websocket.send_text(json.dumps({"type": "pong"}))
            elif msg.get("action") == "mark_read":
                notif_id = msg.get("id")
                for n in _notifications:
                    if n["id"] == notif_id:
                        n["read"] = True
                await websocket.send_text(json.dumps({"type": "marked_read", "id": notif_id}))

    except WebSocketDisconnect:
        _ws_clients.remove(websocket)
    except Exception:
        if websocket in _ws_clients:
            _ws_clients.remove(websocket)

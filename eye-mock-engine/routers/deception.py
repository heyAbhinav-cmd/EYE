from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy
from datetime import datetime

from data.deception import TRAPS, TRAP_TRIGGERS
from utils import paginate

router = APIRouter()

_traps = copy.deepcopy(TRAPS)
_triggers = copy.deepcopy(TRAP_TRIGGERS)
_trap_seq = [len(TRAPS) + 1]


@router.get("/traps")
def list_traps(
    type: Optional[str] = None,
    status: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(_traps)

    if type:
        items = [t for t in items if t.get("type") == type]
    if status:
        items = [t for t in items if t.get("status") == status]
    if q:
        term = q.lower()
        items = [
            t for t in items
            if term in t.get("name", "").lower()
            or term in t.get("ip", "").lower()
            or term in t.get("description", "").lower()
        ]

    return paginate(items, page, pageSize)


@router.get("/traps/{trap_id}")
def get_trap(trap_id: str):
    trap = next((t for t in _traps if t["id"] == trap_id), None)
    if not trap:
        raise HTTPException(status_code=404, detail=f"Trap {trap_id} not found")
    trap_triggers = [tr for tr in _triggers if tr.get("trapId") == trap_id]
    return {**trap, "triggerDetails": trap_triggers}


@router.post("/traps")
def deploy_trap(body: dict):
    now = datetime.utcnow().isoformat() + "Z"
    new_trap = {
        "id": f"DEC-{str(_trap_seq[0]).zfill(3)}",
        "status": "active",
        "triggers": 0,
        "lastTrigger": None,
        "enabled": True,
        "deployedAt": now,
        **body,
    }
    _trap_seq[0] += 1
    _traps.insert(0, new_trap)
    return new_trap


@router.patch("/traps/{trap_id}/toggle")
def toggle_trap(trap_id: str):
    trap = next((t for t in _traps if t["id"] == trap_id), None)
    if not trap:
        raise HTTPException(status_code=404, detail=f"Trap {trap_id} not found")
    trap["enabled"] = not trap.get("enabled", True)
    trap["status"] = "active" if trap["enabled"] else "inactive"
    return {"ok": True, "trap": trap}


@router.get("/triggers")
def list_triggers(
    trapId: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(_triggers)
    if trapId:
        items = [t for t in items if t.get("trapId") == trapId]
    items.sort(key=lambda t: t.get("timestamp", ""), reverse=True)
    return paginate(items, page, pageSize)

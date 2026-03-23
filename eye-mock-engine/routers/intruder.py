from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy

from data.intruder import SESSIONS
from utils import paginate

router = APIRouter()

_sessions = copy.deepcopy(SESSIONS)


@router.get("")
def list_sessions(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(_sessions)

    if status:
        items = [s for s in items if s.get("status") == status]
    if severity:
        items = [s for s in items if s.get("severity") == severity]
    if q:
        term = q.lower()
        items = [
            s for s in items
            if term in s.get("endpoint", "").lower()
            or term in s.get("user", "").lower()
            or term in s.get("process", "").lower()
            or term in s.get("action", "").lower()
            or term in s.get("sourceIp", "").lower()
        ]

    return paginate(items, page, pageSize)


@router.get("/{session_id}")
def get_session(session_id: str):
    s = next((x for x in _sessions if x["id"] == session_id), None)
    if not s:
        raise HTTPException(status_code=404, detail="Session not found")
    return s


@router.post("/{session_id}/kill")
def kill_session(session_id: str):
    for s in _sessions:
        if s["id"] == session_id:
            s["status"] = "terminated"
            return {"ok": True, "session": s}
    raise HTTPException(status_code=404, detail="Session not found")

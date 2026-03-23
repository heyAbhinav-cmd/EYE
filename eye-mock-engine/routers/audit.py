from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy
from datetime import datetime

from data.audit import AUDIT_LOGS
from utils import paginate

router = APIRouter()

_audit_logs = copy.deepcopy(AUDIT_LOGS)
_log_seq = [len(AUDIT_LOGS) + 1]


@router.get("")
def list_audit_logs(
    action: Optional[str] = None,
    actorId: Optional[str] = None,
    result: Optional[str] = None,
    targetType: Optional[str] = None,
    dateFrom: Optional[str] = None,
    dateTo: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(_audit_logs)

    if action:
        items = [l for l in items if l.get("action") == action]
    if actorId:
        items = [l for l in items if l.get("actorId") == actorId]
    if result:
        items = [l for l in items if l.get("result") == result]
    if targetType:
        items = [l for l in items if l.get("targetType") == targetType]
    if dateFrom:
        items = [l for l in items if l.get("timestamp", "") >= dateFrom]
    if dateTo:
        items = [l for l in items if l.get("timestamp", "") <= dateTo]
    if q:
        term = q.lower()
        items = [
            l for l in items
            if term in l.get("action", "").lower()
            or term in l.get("actorId", "").lower()
            or term in l.get("targetId", "").lower()
        ]

    # Sort newest first
    items.sort(key=lambda l: l.get("timestamp", ""), reverse=True)

    return paginate(items, page, pageSize)


@router.get("/{log_id}")
def get_audit_log(log_id: str):
    log = next((l for l in _audit_logs if l["id"] == log_id), None)
    if not log:
        raise HTTPException(status_code=404, detail=f"Audit log {log_id} not found")
    return log


@router.post("")
def append_audit_log(body: dict):
    now = datetime.utcnow().isoformat() + "Z"
    new_log = {
        "id": f"audit-rt-{_log_seq[0]}",
        "timestamp": body.get("timestamp", now),
        "actorId": body.get("actorId", "user-001"),
        "actorRole": body.get("actorRole", "A"),
        "action": body.get("action", "unknown"),
        "targetType": body.get("targetType", "unknown"),
        "targetId": body.get("targetId", ""),
        "result": body.get("result", "success"),
        "metadata": body.get("metadata", {}),
        "ip": body.get("ip", ""),
        "userAgent": body.get("userAgent", ""),
    }
    _log_seq[0] += 1
    _audit_logs.insert(0, new_log)
    return new_log

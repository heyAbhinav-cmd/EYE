from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy
import uuid
from datetime import datetime

from data.alerts import ALERTS
from utils import paginate

router = APIRouter()

_alerts = copy.deepcopy(ALERTS)


@router.get("")
def list_alerts(
    severity: Optional[str] = None,
    status: Optional[str] = None,
    source: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
    sortBy: str = "timestamp",
    sortOrder: str = "desc",
):
    items = list(_alerts)

    if severity:
        items = [a for a in items if a.get("severity") == severity]
    if status:
        items = [a for a in items if a.get("status") == status]
    if source:
        items = [a for a in items if a.get("source", "").lower() == source.lower()]
    if q:
        term = q.lower()
        items = [
            a for a in items
            if term in a.get("title", "").lower()
            or term in a.get("description", "").lower()
            or term in a.get("asset", "").lower()
        ]

    reverse = sortOrder == "desc"
    items.sort(key=lambda a: str(a.get(sortBy, "")), reverse=reverse)

    return paginate(items, page, pageSize)


@router.get("/sources")
def get_sources():
    return sorted({a["source"] for a in _alerts})


@router.get("/{alert_id}")
def get_alert(alert_id: str):
    alert = next((a for a in _alerts if a["id"] == alert_id), None)
    if not alert:
        raise HTTPException(status_code=404, detail=f"Alert {alert_id} not found")
    return alert


@router.post("")
def create_alert(body: dict):
    new_alert = {
        "id": f"AL-{uuid.uuid4().hex[:4].upper()}",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "status": "new",
        **body,
    }
    _alerts.insert(0, new_alert)
    return new_alert


@router.patch("/{alert_id}/status")
def update_alert_status(alert_id: str, body: dict):
    alert = next((a for a in _alerts if a["id"] == alert_id), None)
    if not alert:
        raise HTTPException(status_code=404, detail=f"Alert {alert_id} not found")
    new_status = body.get("status")
    if not new_status:
        raise HTTPException(status_code=400, detail="status field required")
    alert["status"] = new_status
    return {"ok": True, "alert": alert}


@router.post("/bulk")
def bulk_update(body: dict):
    ids = body.get("ids", [])
    new_status = body.get("status")
    updated = []
    for a in _alerts:
        if a["id"] in ids:
            if new_status:
                a["status"] = new_status
            updated.append(a["id"])
    return {"ok": True, "updated": updated}

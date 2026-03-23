from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy
import uuid
from datetime import datetime

from data.incidents import INCIDENTS
from utils import paginate

router = APIRouter()

_incidents = copy.deepcopy(INCIDENTS)


@router.get("")
def list_incidents(
    severity: Optional[str] = None,
    status: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
    sortBy: str = "createdAt",
    sortOrder: str = "desc",
):
    items = list(_incidents)

    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if status:
        items = [i for i in items if i.get("status") == status]
    if q:
        term = q.lower()
        items = [
            i for i in items
            if term in i.get("title", "").lower()
            or term in i.get("description", "").lower()
        ]

    reverse = sortOrder == "desc"
    items.sort(key=lambda i: str(i.get(sortBy, "")), reverse=reverse)

    return paginate(items, page, pageSize)


@router.get("/{incident_id}")
def get_incident(incident_id: str):
    inc = next((i for i in _incidents if i["id"] == incident_id), None)
    if not inc:
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found")
    return inc


@router.post("")
def create_incident(body: dict):
    now = datetime.utcnow().isoformat() + "Z"
    new_inc = {
        "id": f"INC-{str(len(_incidents) + 1).zfill(3)}",
        "createdAt": now,
        "status": "open",
        "timeline": [
            {
                "timestamp": now,
                "type": "created",
                "actorId": "user-001",
                "detail": "Incident created",
            }
        ],
        **body,
    }
    _incidents.insert(0, new_inc)
    return new_inc


@router.patch("/{incident_id}/status")
def update_incident_status(incident_id: str, body: dict):
    inc = next((i for i in _incidents if i["id"] == incident_id), None)
    if not inc:
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found")
    new_status = body.get("status")
    if not new_status:
        raise HTTPException(status_code=400, detail="status field required")
    prev = inc["status"]
    inc["status"] = new_status
    inc.setdefault("timeline", []).append(
        {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "type": "status_change",
            "actorId": body.get("actorId", "user-001"),
            "detail": f"Status changed from {prev} to {new_status}",
        }
    )
    return {"ok": True, "incident": inc}


@router.patch("/{incident_id}/assign")
def assign_incident(incident_id: str, body: dict):
    inc = next((i for i in _incidents if i["id"] == incident_id), None)
    if not inc:
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found")
    user_id = body.get("userId")
    inc["assignedTo"] = user_id
    inc.setdefault("timeline", []).append(
        {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "type": "assignment",
            "actorId": body.get("actorId", "user-001"),
            "detail": f"Assigned to {user_id}",
        }
    )
    return {"ok": True, "incident": inc}

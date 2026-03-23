from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy
from datetime import datetime

from data.forensics import INVESTIGATIONS, FORENSICS_HISTORY
from utils import paginate

router = APIRouter()

_investigations = copy.deepcopy(INVESTIGATIONS)
_history = copy.deepcopy(FORENSICS_HISTORY)
_inv_seq = [len(INVESTIGATIONS) + 1]


@router.get("")
def list_investigations(
    caseId: Optional[str] = None,
    status: Optional[str] = None,
    artifactType: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(_investigations)

    if caseId:
        items = [i for i in items if i.get("caseId") == caseId]
    if status:
        items = [i for i in items if i.get("status") == status]
    if artifactType:
        items = [i for i in items if i.get("artifactType") == artifactType]
    if q:
        term = q.lower()
        items = [
            i for i in items
            if term in i.get("filename", "").lower()
            or term in i.get("artifactType", "").lower()
        ]

    items.sort(key=lambda i: i.get("uploadedAt", ""), reverse=True)
    return paginate(items, page, pageSize)


@router.get("/history")
def get_history():
    return _history


@router.get("/{inv_id}")
def get_investigation(inv_id: str):
    inv = next((i for i in _investigations if i["id"] == inv_id), None)
    if not inv:
        raise HTTPException(status_code=404, detail=f"Investigation {inv_id} not found")
    return inv


@router.post("")
def create_investigation(body: dict):
    now = datetime.utcnow().isoformat() + "Z"
    new_inv = {
        "id": f"INVEST-{str(_inv_seq[0]).zfill(3)}",
        "uploadedAt": now,
        "status": "processing",
        "findings": [],
        "riskScore": 0,
        **body,
    }
    _inv_seq[0] += 1
    _investigations.insert(0, new_inv)
    return new_inv


@router.patch("/{inv_id}/status")
def update_investigation_status(inv_id: str, body: dict):
    inv = next((i for i in _investigations if i["id"] == inv_id), None)
    if not inv:
        raise HTTPException(status_code=404, detail=f"Investigation {inv_id} not found")
    new_status = body.get("status")
    if not new_status:
        raise HTTPException(status_code=400, detail="status field required")
    inv["status"] = new_status
    return {"ok": True, "investigation": inv}

from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy
from datetime import datetime

from data.cases import CASES
from utils import paginate

router = APIRouter()

_cases = copy.deepcopy(CASES)
_id_seq = [4]  # mutable counter


@router.get("")
def list_cases(
    status: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
    sortBy: str = "createdAt",
    sortOrder: str = "desc",
):
    items = list(_cases)

    if status:
        items = [c for c in items if c.get("status") == status]
    if q:
        term = q.lower()
        items = [
            c for c in items
            if term in c.get("name", "").lower()
            or term in c.get("description", "").lower()
        ]

    reverse = sortOrder == "desc"
    items.sort(key=lambda c: str(c.get(sortBy, "")), reverse=reverse)

    return paginate(items, page, pageSize)


@router.get("/{case_id}")
def get_case(case_id: str):
    case = next((c for c in _cases if c["id"] == case_id), None)
    if not case:
        raise HTTPException(status_code=404, detail=f"Case {case_id} not found")
    return case


@router.post("")
def create_case(body: dict):
    now = datetime.utcnow().isoformat() + "Z"
    new_case = {
        "id": f"CASE-{str(_id_seq[0]).zfill(3)}",
        "status": "open",
        "createdAt": now,
        "updatedAt": now,
        "updates": [
            {
                "timestamp": now,
                "authorId": body.get("assignee", "user-001"),
                "content": "Case opened.",
            }
        ],
        "evidenceLinks": [],
        "incidentIds": [],
        **body,
    }
    _id_seq[0] += 1
    _cases.insert(0, new_case)
    return new_case


@router.patch("/{case_id}/status")
def update_case_status(case_id: str, body: dict):
    case = next((c for c in _cases if c["id"] == case_id), None)
    if not case:
        raise HTTPException(status_code=404, detail=f"Case {case_id} not found")
    new_status = body.get("status")
    if not new_status:
        raise HTTPException(status_code=400, detail="status field required")
    prev = case["status"]
    case["status"] = new_status
    case["updatedAt"] = datetime.utcnow().isoformat() + "Z"
    return {"ok": True, "case": case}


@router.post("/{case_id}/updates")
def add_case_update(case_id: str, body: dict):
    case = next((c for c in _cases if c["id"] == case_id), None)
    if not case:
        raise HTTPException(status_code=404, detail=f"Case {case_id} not found")
    now = datetime.utcnow().isoformat() + "Z"
    update = {
        "timestamp": now,
        "authorId": body.get("authorId", "user-001"),
        "content": body.get("content", ""),
    }
    case.setdefault("updates", []).append(update)
    case["updatedAt"] = now
    return {"ok": True, "update": update}

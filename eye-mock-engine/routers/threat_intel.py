from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy
from datetime import datetime

from data.threat_intel import IOCS, THREAT_ACTORS, DRP_FEEDS
from utils import paginate

router = APIRouter()

_iocs = copy.deepcopy(IOCS)
_actors = copy.deepcopy(THREAT_ACTORS)
_drp = copy.deepcopy(DRP_FEEDS)
_ioc_seq = [len(IOCS) + 1]


@router.get("/iocs")
def list_iocs(
    type: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(_iocs)

    if type:
        items = [i for i in items if i.get("type") == type]
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if status:
        items = [i for i in items if i.get("status") == status]
    if q:
        term = q.lower()
        items = [
            i for i in items
            if term in i.get("indicator", "").lower()
            or term in i.get("description", "").lower()
            or term in i.get("source", "").lower()
            or any(term in t.lower() for t in i.get("tags", []))
        ]

    # Sort by lastSeen desc
    items.sort(key=lambda i: i.get("lastSeen", ""), reverse=True)

    return paginate(items, page, pageSize)


@router.get("/iocs/{ioc_id}")
def get_ioc(ioc_id: str):
    ioc = next((i for i in _iocs if i["id"] == ioc_id), None)
    if not ioc:
        raise HTTPException(status_code=404, detail=f"IOC {ioc_id} not found")
    return ioc


@router.post("/iocs")
def add_ioc(body: dict):
    now = datetime.utcnow().isoformat() + "Z"
    new_ioc = {
        "id": f"IOC-{str(_ioc_seq[0]).zfill(3)}",
        "firstSeen": now,
        "lastSeen": now,
        "status": "active",
        **body,
    }
    _ioc_seq[0] += 1
    _iocs.insert(0, new_ioc)
    return new_ioc


@router.patch("/iocs/{ioc_id}/tag")
def tag_ioc(ioc_id: str, body: dict):
    ioc = next((i for i in _iocs if i["id"] == ioc_id), None)
    if not ioc:
        raise HTTPException(status_code=404, detail=f"IOC {ioc_id} not found")
    tag = body.get("tag", "").strip().lower()
    if tag and tag not in ioc.get("tags", []):
        ioc.setdefault("tags", []).append(tag)
    return {"ok": True, "ioc": ioc}


@router.get("/actors")
def list_actors(
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(_actors)
    if q:
        term = q.lower()
        items = [a for a in items if term in a.get("name", "").lower()]
    return paginate(items, page, pageSize)


@router.get("/actors/{actor_id}")
def get_actor(actor_id: str):
    actor = next((a for a in _actors if a["id"] == actor_id), None)
    if not actor:
        raise HTTPException(status_code=404, detail=f"Actor {actor_id} not found")
    return actor


@router.get("/drp")
def list_drp(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(_drp)

    if status:
        items = [d for d in items if d.get("status") == status]
    if severity:
        items = [d for d in items if d.get("severity", "").lower() == severity.lower()]
    if q:
        term = q.lower()
        items = [
            d for d in items
            if term in d.get("title", "").lower()
            or term in d.get("summary", "").lower()
        ]

    return paginate(items, page, pageSize)


@router.patch("/drp/{drp_id}/status")
def update_drp_status(drp_id: str, body: dict):
    drp = next((d for d in _drp if d["id"] == drp_id), None)
    if not drp:
        raise HTTPException(status_code=404, detail=f"DRP signal {drp_id} not found")
    new_status = body.get("status")
    if not new_status:
        raise HTTPException(status_code=400, detail="status field required")
    drp["status"] = new_status
    return {"ok": True, "signal": drp}

from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy
from datetime import datetime

from data.reports import REPORTS, REPORT_METRICS
from utils import paginate

router = APIRouter()

_reports = copy.deepcopy(REPORTS)
_rpt_seq = [len(REPORTS) + 1]


@router.get("")
def list_reports(
    type: Optional[str] = None,
    status: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(_reports)

    if type:
        items = [r for r in items if r.get("type") == type]
    if status:
        items = [r for r in items if r.get("status") == status]
    if q:
        term = q.lower()
        items = [r for r in items if term in r.get("title", "").lower()]

    items.sort(key=lambda r: r.get("generatedAt", ""), reverse=True)
    return paginate(items, page, pageSize)


@router.get("/metrics")
def get_metrics():
    return REPORT_METRICS


@router.get("/{report_id}")
def get_report(report_id: str):
    report = next((r for r in _reports if r["id"] == report_id), None)
    if not report:
        raise HTTPException(status_code=404, detail=f"Report {report_id} not found")
    return report


@router.post("/generate")
def generate_report(body: dict):
    import asyncio
    now = datetime.utcnow().isoformat() + "Z"
    new_report = {
        "id": f"RPT-{str(_rpt_seq[0]).zfill(3)}",
        "title": body.get("title", "Generated Report"),
        "type": body.get("type", "Custom"),
        "generatedAt": now,
        "generatedBy": body.get("generatedBy", "user-001"),
        "status": "ready",
        "format": body.get("format", "PDF"),
    }
    _rpt_seq[0] += 1
    _reports.insert(0, new_report)
    return new_report

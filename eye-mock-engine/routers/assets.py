from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy
from datetime import datetime

from data.assets import ASSETS
from utils import paginate

router = APIRouter()

_assets = copy.deepcopy(ASSETS)

MOCK_PROCESSES = [
    {"pid": 1, "name": "systemd", "user": "root", "cpu": 0.1, "memory": 0.5, "status": "running"},
    {"pid": 432, "name": "nginx", "user": "www-data", "cpu": 1.2, "memory": 2.1, "status": "running"},
    {"pid": 891, "name": "sshd", "user": "root", "cpu": 0.0, "memory": 0.3, "status": "running"},
    {"pid": 1204, "name": "python3", "user": "app", "cpu": 5.4, "memory": 8.2, "status": "running"},
    {"pid": 2341, "name": "postgres", "user": "postgres", "cpu": 2.1, "memory": 12.4, "status": "running"},
]

MOCK_NETWORK_CONNS = [
    {"localAddr": "0.0.0.0:80", "remoteAddr": "185.231.44.11:48221", "protocol": "TCP", "state": "ESTABLISHED"},
    {"localAddr": "0.0.0.0:443", "remoteAddr": "203.0.113.10:52011", "protocol": "TCP", "state": "ESTABLISHED"},
    {"localAddr": "0.0.0.0:22", "remoteAddr": "10.0.0.5:43219", "protocol": "TCP", "state": "ESTABLISHED"},
]


@router.get("")
def list_assets(
    type: Optional[str] = None,
    status: Optional[str] = None,
    riskLevel: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(_assets)

    if type:
        items = [a for a in items if a.get("type") == type]
    if status:
        items = [a for a in items if a.get("status", "").lower() == status.lower()]
    if riskLevel:
        items = [a for a in items if a.get("riskLevel", "").lower() == riskLevel.lower()]
    if q:
        term = q.lower()
        items = [
            a for a in items
            if term in a.get("name", "").lower()
            or term in a.get("ip", "").lower()
            or term in a.get("type", "").lower()
        ]

    return paginate(items, page, pageSize)


@router.get("/{asset_id}")
def get_asset(asset_id: str):
    asset = next((a for a in _assets if a["id"] == asset_id), None)
    if not asset:
        raise HTTPException(status_code=404, detail=f"Asset {asset_id} not found")
    return asset


@router.get("/{asset_id}/processes")
def get_asset_processes(asset_id: str):
    asset = next((a for a in _assets if a["id"] == asset_id), None)
    if not asset:
        raise HTTPException(status_code=404, detail=f"Asset {asset_id} not found")
    return {"assetId": asset_id, "processes": MOCK_PROCESSES}


@router.get("/{asset_id}/network")
def get_asset_network(asset_id: str):
    asset = next((a for a in _assets if a["id"] == asset_id), None)
    if not asset:
        raise HTTPException(status_code=404, detail=f"Asset {asset_id} not found")
    return {"assetId": asset_id, "connections": MOCK_NETWORK_CONNS}


@router.post("/{asset_id}/scan")
def scan_asset(asset_id: str):
    asset = next((a for a in _assets if a["id"] == asset_id), None)
    if not asset:
        raise HTTPException(status_code=404, detail=f"Asset {asset_id} not found")
    now = datetime.utcnow().isoformat() + "Z"
    return {
        "ok": True,
        "assetId": asset_id,
        "scanStarted": now,
        "estimatedDuration": "45s",
        "status": "scanning",
    }

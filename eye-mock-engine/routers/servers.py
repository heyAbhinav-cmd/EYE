from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy

from data.servers import SERVERS
from utils import paginate

router = APIRouter()

_servers = copy.deepcopy(SERVERS)


@router.get("")
def list_servers(
    status: Optional[str] = None,
    role: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
    sortBy: str = "hostname",
    sortOrder: str = "asc",
):
    items = list(_servers)

    if status:
        items = [s for s in items if s.get("status") == status]
    if role:
        items = [s for s in items if s.get("role") == role]
    if q:
        term = q.lower()
        items = [
            s for s in items
            if term in s.get("hostname", "").lower()
            or term in s.get("name", "").lower()
            or term in s.get("ip", "")
            or term in s.get("os", "").lower()
            or any(term in t.lower() for t in s.get("tags", []))
        ]

    reverse = sortOrder == "desc"
    items.sort(key=lambda s: str(s.get(sortBy, "")), reverse=reverse)

    return paginate(items, page, pageSize)


@router.get("/{server_id}")
def get_server(server_id: str):
    server = next((s for s in _servers if s["id"] == server_id), None)
    if not server:
        raise HTTPException(status_code=404, detail=f"Server {server_id} not found")
    return server

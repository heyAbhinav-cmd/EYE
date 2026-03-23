from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy
from datetime import datetime

from data.files import FILES
from utils import paginate

router = APIRouter()

_files = copy.deepcopy(FILES)
_file_seq = [len(FILES) + 1]


@router.get("")
def list_files(
    type: Optional[str] = None,
    caseId: Optional[str] = None,
    status: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(_files)

    if type:
        items = [f for f in items if f.get("type") == type]
    if caseId:
        items = [f for f in items if f.get("caseId") == caseId]
    if status:
        items = [f for f in items if f.get("status") == status]
    if q:
        term = q.lower()
        items = [
            f for f in items
            if term in f.get("name", "").lower()
            or term in f.get("type", "").lower()
            or any(term in t.lower() for t in f.get("tags", []))
        ]

    items.sort(key=lambda f: f.get("uploadedAt", ""), reverse=True)
    return paginate(items, page, pageSize)


@router.get("/{file_id}")
def get_file(file_id: str):
    file = next((f for f in _files if f["id"] == file_id), None)
    if not file:
        raise HTTPException(status_code=404, detail=f"File {file_id} not found")
    return file


@router.post("")
def create_file(body: dict):
    now = datetime.utcnow().isoformat() + "Z"
    new_file = {
        "id": f"FILE-{str(_file_seq[0]).zfill(3)}",
        "uploadedAt": now,
        "status": "indexed",
        "tags": [],
        **body,
    }
    _file_seq[0] += 1
    _files.insert(0, new_file)
    return new_file


@router.delete("/{file_id}")
def delete_file(file_id: str):
    global _files
    file = next((f for f in _files if f["id"] == file_id), None)
    if not file:
        raise HTTPException(status_code=404, detail=f"File {file_id} not found")
    _files = [f for f in _files if f["id"] != file_id]
    return {"ok": True, "deleted": file_id}

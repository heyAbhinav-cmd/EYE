from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy
from datetime import datetime

from data.identity import USERS
from utils import paginate

router = APIRouter()

_users = copy.deepcopy(USERS)
_user_seq = [len(USERS) + 1]

ROLE_RANK = {"A": 5, "B": 4, "C": 3, "D": 2, "E": 1}


@router.get("/users")
def list_users(
    role: Optional[str] = None,
    status: Optional[str] = None,
    department: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(_users)

    if role:
        items = [u for u in items if u.get("role") == role]
    if status:
        items = [u for u in items if u.get("status") == status]
    if department:
        items = [u for u in items if u.get("department", "").lower() == department.lower()]
    if q:
        term = q.lower()
        items = [
            u for u in items
            if term in u.get("name", "").lower()
            or term in u.get("email", "").lower()
            or term in u.get("department", "").lower()
        ]

    # Sort by role rank desc, then name asc
    items.sort(key=lambda u: (-ROLE_RANK.get(u.get("role", "E"), 0), u.get("name", "")))

    return paginate(items, page, pageSize)


@router.get("/users/{user_id}")
def get_user(user_id: str):
    user = next((u for u in _users if u["id"] == user_id), None)
    if not user:
        raise HTTPException(status_code=404, detail=f"User {user_id} not found")
    return user


@router.post("/users")
def create_user(body: dict):
    new_user = {
        "id": f"user-{str(_user_seq[0]).zfill(3)}",
        "status": "active",
        "mfaEnabled": False,
        "lastLogin": None,
        "loginId": f"TS-{str(_user_seq[0]).zfill(4)}",
        **body,
    }
    _user_seq[0] += 1
    _users.append(new_user)
    return new_user


@router.patch("/users/{user_id}/status")
def update_user_status(user_id: str, body: dict):
    user = next((u for u in _users if u["id"] == user_id), None)
    if not user:
        raise HTTPException(status_code=404, detail=f"User {user_id} not found")
    new_status = body.get("status")
    if not new_status:
        raise HTTPException(status_code=400, detail="status field required")
    user["status"] = new_status
    return {"ok": True, "user": user}


@router.patch("/users/{user_id}/role")
def update_user_role(user_id: str, body: dict):
    user = next((u for u in _users if u["id"] == user_id), None)
    if not user:
        raise HTTPException(status_code=404, detail=f"User {user_id} not found")
    new_role = body.get("role")
    if not new_role:
        raise HTTPException(status_code=400, detail="role field required")
    prev_role = user["role"]
    user["role"] = new_role
    return {"ok": True, "user": user, "prevRole": prev_role}


@router.post("/users/{user_id}/lock")
def lock_user(user_id: str):
    user = next((u for u in _users if u["id"] == user_id), None)
    if not user:
        raise HTTPException(status_code=404, detail=f"User {user_id} not found")
    user["status"] = "locked"
    return {"ok": True, "user": user}


@router.post("/users/{user_id}/unlock")
def unlock_user(user_id: str):
    user = next((u for u in _users if u["id"] == user_id), None)
    if not user:
        raise HTTPException(status_code=404, detail=f"User {user_id} not found")
    user["status"] = "active"
    return {"ok": True, "user": user}

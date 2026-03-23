from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.auth.dependencies import get_current_user
from app.users.models import User
from app.users import service

router = APIRouter()


@router.get("/me")
async def get_my_profile(current_user: User = Depends(get_current_user)):
    return {
        "id": str(current_user.id),
        "loginId": current_user.login_id,
        "name": current_user.name,
        "email": current_user.email,
        "role": current_user.clearance.value,
        "department": current_user.department,
        "status": current_user.status.value,
        "mfaEnabled": current_user.mfa_enabled,
        "lastLogin": current_user.last_login.isoformat() if current_user.last_login else None,
    }

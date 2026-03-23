from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from jose import jwt, JWTError

from app.config import settings
from app.database import get_db
from app.auth.service import get_user_by_id, is_token_blacklisted
from app.users.models import User

security = HTTPBearer()

CLEARANCE_RANKS = {"E": 1, "D": 2, "C": 3, "B": 4, "A": 5}


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> User:
    token = credentials.credentials
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        user_id: str = payload.get("sub")
        jti: str = payload.get("jti")
        if not user_id:
            raise credentials_exception

        if jti and await is_token_blacklisted(jti):
            raise credentials_exception

    except JWTError:
        raise credentials_exception

    user = await get_user_by_id(user_id, db)
    if not user or user.status != "active":
        raise credentials_exception

    return user


def require_clearance(min_level: str):
    def dependency(current_user: User = Depends(get_current_user)) -> User:
        user_rank = CLEARANCE_RANKS.get(current_user.clearance.value, 0)
        required_rank = CLEARANCE_RANKS.get(min_level, 99)
        if user_rank < required_rank:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Clearance level {min_level} or higher required",
            )
        return current_user
    return dependency

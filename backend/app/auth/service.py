from datetime import datetime, timedelta, timezone
from typing import Optional
import uuid
from jose import jwt, JWTError
from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config import settings
from app.users.models import User, ClearanceLevel
from app.redis_client import get_redis

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

CLEARANCE_RANKS = {"E": 1, "D": 2, "C": 3, "B": 4, "A": 5}


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(user: User) -> tuple[str, str]:
    expires = datetime.now(timezone.utc) + timedelta(
        minutes=settings.access_token_expire_minutes
    )
    jti = str(uuid.uuid4())
    payload = {
        "sub": str(user.id),
        "login_id": user.login_id,
        "name": user.name,
        "email": user.email,
        "role": user.clearance.value,
        "exp": expires,
        "iat": datetime.now(timezone.utc),
        "jti": jti,
    }
    token = jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)
    return token, expires.isoformat()


def create_refresh_token() -> str:
    return str(uuid.uuid4())


async def store_refresh_token(user_id: str, refresh_token: str):
    redis = await get_redis()
    key = f"refresh_token:{refresh_token}"
    ttl = settings.refresh_token_expire_days * 24 * 60 * 60
    await redis.setex(key, ttl, user_id)


async def validate_refresh_token(refresh_token: str) -> Optional[str]:
    redis = await get_redis()
    key = f"refresh_token:{refresh_token}"
    user_id = await redis.get(key)
    return user_id


async def revoke_refresh_token(refresh_token: str):
    redis = await get_redis()
    await redis.delete(f"refresh_token:{refresh_token}")


async def blacklist_access_token(jti: str, expires_in_seconds: int):
    redis = await get_redis()
    await redis.setex(f"blacklist:{jti}", expires_in_seconds, "1")


async def is_token_blacklisted(jti: str) -> bool:
    redis = await get_redis()
    return await redis.exists(f"blacklist:{jti}") > 0


async def create_mfa_temp_token(user_id: str) -> str:
    redis = await get_redis()
    token = str(uuid.uuid4())
    await redis.setex(f"mfa_token:{token}", 300, user_id)
    return token


async def validate_mfa_temp_token(token: str) -> Optional[str]:
    redis = await get_redis()
    user_id = await redis.get(f"mfa_token:{token}")
    if user_id:
        await redis.delete(f"mfa_token:{token}")
    return user_id


async def get_user_by_email(email: str, db: AsyncSession) -> Optional[User]:
    result = await db.execute(select(User).where(User.email == email))
    return result.scalar_one_or_none()


async def get_user_by_id(user_id: str, db: AsyncSession) -> Optional[User]:
    result = await db.execute(select(User).where(User.id == user_id))
    return result.scalar_one_or_none()


async def increment_mfa_attempts(user: User, db: AsyncSession):
    user.mfa_attempts += 1
    if user.mfa_attempts >= 5:
        user.status = "locked"
        user.mfa_locked_at = datetime.now(timezone.utc)
    await db.commit()

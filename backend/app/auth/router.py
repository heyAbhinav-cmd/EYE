from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, timezone

from app.database import get_db
from app.redis_client import get_redis
from app.auth import schemas, service, mfa as mfa_service
from app.auth.dependencies import get_current_user
from app.users.models import User

router = APIRouter()


@router.post("/login", response_model=schemas.LoginResponse)
async def login(body: schemas.LoginRequest, db: AsyncSession = Depends(get_db)):
    user = await service.get_user_by_email(body.email, db)

    if not user or not service.verify_password(body.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if user.status == "locked":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account locked. Contact administrator.",
        )

    if user.status in ("disabled", "terminated"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account disabled.",
        )

    user.last_login = datetime.now(timezone.utc)
    await db.commit()

    if user.mfa_enabled:
        mfa_token = await service.create_mfa_temp_token(str(user.id))
        return schemas.LoginResponse(mfaRequired=True, mfaToken=mfa_token)
    else:
        token, expires_at = service.create_access_token(user)
        refresh_token = service.create_refresh_token()
        await service.store_refresh_token(str(user.id), refresh_token)
        return schemas.LoginResponse(
            mfaRequired=False,
            token=token,
            user={
                "id": str(user.id),
                "loginId": user.login_id,
                "name": user.name,
                "email": user.email,
                "role": user.clearance.value,
            }
        )


@router.post("/mfa/verify", response_model=schemas.MFAVerifyResponse)
async def verify_mfa(body: schemas.MFAVerifyRequest, db: AsyncSession = Depends(get_db)):
    user_id = await service.validate_mfa_temp_token(body.mfaToken)
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired MFA session. Please login again.",
        )

    user = await service.get_user_by_id(user_id, db)
    if not user or not user.mfa_secret_encrypted:
        raise HTTPException(status_code=400, detail="MFA not configured")

    secret = mfa_service.decrypt_secret(user.mfa_secret_encrypted)

    if not mfa_service.verify_totp(secret, body.code):
        await service.increment_mfa_attempts(user, db)
        remaining = max(0, 5 - user.mfa_attempts)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid code. {remaining} attempts remaining.",
        )

    user.mfa_attempts = 0
    await db.commit()

    token, expires_at = service.create_access_token(user)
    refresh_token = service.create_refresh_token()
    await service.store_refresh_token(str(user.id), refresh_token)

    return schemas.MFAVerifyResponse(
        token=token,
        refreshToken=refresh_token,
        expiresAt=expires_at,
        user={
            "id": str(user.id),
            "loginId": user.login_id,
            "name": user.name,
            "email": user.email,
            "role": user.clearance.value,
        }
    )


@router.post("/mfa/setup")
async def setup_mfa(current_user: User = Depends(get_current_user)):
    redis = await get_redis()
    secret = mfa_service.generate_totp_secret()
    await redis.setex(f"mfa_setup:{current_user.id}", 600, secret)
    qr_code = mfa_service.generate_qr_code(secret, current_user.email)
    return {
        "qrCodeBase64": qr_code,
        "secret": secret,
        "issuer": "EYE Security Operations Platform",
    }


@router.post("/mfa/confirm")
async def confirm_mfa(
    body: schemas.MFAConfirmRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    redis = await get_redis()
    secret = await redis.get(f"mfa_setup:{current_user.id}")
    if not secret:
        raise HTTPException(status_code=400, detail="MFA setup session expired. Start again.")
    if not mfa_service.verify_totp(secret, body.code):
        raise HTTPException(status_code=400, detail="Invalid code. Try again.")
    current_user.mfa_secret_encrypted = mfa_service.encrypt_secret(secret)
    current_user.mfa_enabled = True
    await db.commit()
    await redis.delete(f"mfa_setup:{current_user.id}")
    return {"ok": True, "message": "MFA enabled successfully"}


@router.post("/mfa/disable")
async def disable_mfa(
    body: schemas.MFAConfirmRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.mfa_enabled or not current_user.mfa_secret_encrypted:
        raise HTTPException(status_code=400, detail="MFA is not enabled")
    secret = mfa_service.decrypt_secret(current_user.mfa_secret_encrypted)
    if not mfa_service.verify_totp(secret, body.code):
        raise HTTPException(status_code=400, detail="Invalid code")
    current_user.mfa_enabled = False
    current_user.mfa_secret_encrypted = None
    await db.commit()
    return {"ok": True, "message": "MFA disabled"}


@router.post("/refresh")
async def refresh_token(body: schemas.RefreshRequest, db: AsyncSession = Depends(get_db)):
    user_id = await service.validate_refresh_token(body.refreshToken)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")
    user = await service.get_user_by_id(user_id, db)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    await service.revoke_refresh_token(body.refreshToken)
    new_refresh = service.create_refresh_token()
    await service.store_refresh_token(user_id, new_refresh)
    token, expires_at = service.create_access_token(user)
    return {"token": token, "refreshToken": new_refresh, "expiresAt": expires_at}


@router.post("/logout")
async def logout(current_user: User = Depends(get_current_user)):
    return {"ok": True}


@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user)):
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

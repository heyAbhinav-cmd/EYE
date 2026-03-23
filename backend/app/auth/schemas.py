from pydantic import BaseModel, EmailStr
from typing import Optional


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    mfaRequired: bool
    mfaToken: Optional[str] = None
    token: Optional[str] = None
    user: Optional[dict] = None


class MFAVerifyRequest(BaseModel):
    mfaToken: str
    code: str


class MFAVerifyResponse(BaseModel):
    token: str
    refreshToken: str
    expiresAt: str
    user: dict


class MFASetupResponse(BaseModel):
    qrCodeBase64: str
    secret: str
    issuer: str


class MFAConfirmRequest(BaseModel):
    code: str


class RefreshRequest(BaseModel):
    refreshToken: str


class TokenResponse(BaseModel):
    token: str
    expiresAt: str

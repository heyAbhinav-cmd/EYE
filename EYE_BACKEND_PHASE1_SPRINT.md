# EYE — BACKEND PHASE 1: FOUNDATION + AUTH + MOCK ENGINE
**Status:** PENDING
**Folder:** /backend (create at same level as frontend and eye-mock-engine)
**Port:** 8000
**Parts:**
- Part 1: Project setup + Docker + Database
- Part 2: Auth system (JWT + real TOTP MFA)
- Part 3: Mock mode engine (absorb eye-mock-engine seed data)
- Part 4: Connect frontend to backend

---

# PART 1 — PROJECT SETUP + DOCKER + DATABASE

## Folder structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── config.py
│   ├── database.py
│   ├── redis_client.py
│   │
│   ├── auth/
│   │   ├── __init__.py
│   │   ├── router.py
│   │   ├── service.py
│   │   ├── mfa.py
│   │   ├── dependencies.py
│   │   └── schemas.py
│   │
│   ├── users/
│   │   ├── __init__.py
│   │   ├── router.py
│   │   ├── service.py
│   │   ├── models.py
│   │   └── schemas.py
│   │
│   ├── seeds/
│   │   ├── __init__.py
│   │   ├── alerts.py        ← copy from eye-mock-engine/data/alerts.py
│   │   ├── incidents.py     ← copy from eye-mock-engine/data/incidents.py
│   │   ├── cases.py         ← copy from eye-mock-engine/data/cases.py
│   │   ├── users.py         ← copy from eye-mock-engine/data/identity.py
│   │   ├── intruder.py      ← copy from eye-mock-engine/data/intruder.py
│   │   ├── threat_intel.py  ← copy from eye-mock-engine/data/threat_intel.py
│   │   ├── assets.py        ← copy from eye-mock-engine/data/assets.py
│   │   ├── deception.py     ← copy from eye-mock-engine/data/deception.py
│   │   ├── dashboard.py     ← copy from eye-mock-engine/data/dashboard.py
│   │   ├── audit.py         ← copy from eye-mock-engine/data/audit.py
│   │   ├── notifications.py ← copy from eye-mock-engine/data/notifications.py
│   │   ├── collaboration.py ← copy from eye-mock-engine/data/collaboration.py
│   │   ├── calendar.py      ← copy from eye-mock-engine/data/calendar.py
│   │   ├── reports.py       ← copy from eye-mock-engine/data/reports.py
│   │   ├── servers.py       ← copy from eye-mock-engine/data/servers.py
│   │   ├── malwarelab.py    ← copy from eye-mock-engine/data/malwarelab.py
│   │   ├── forensics.py     ← copy from eye-mock-engine/data/forensics.py
│   │   └── files.py         ← copy from eye-mock-engine/data/files.py
│   │
│   ├── mock/
│   │   ├── __init__.py
│   │   ├── router.py        ← all mock endpoints (replaces eye-mock-engine)
│   │   └── service.py       ← mock data serving logic
│   │
│   └── middleware/
│       ├── __init__.py
│       ├── rbac.py
│       └── audit.py
│
├── migrations/
│   └── env.py
├── tests/
│   └── test_auth.py
├── docker-compose.yml
├── Dockerfile
├── requirements.txt
├── .env
├── .env.example
└── alembic.ini
```

---

## requirements.txt

```
fastapi==0.111.0
uvicorn[standard]==0.29.0
sqlalchemy[asyncio]==2.0.30
asyncpg==0.29.0
alembic==1.13.1
redis[hiredis]==5.0.4
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
pyotp==2.9.0
qrcode[pil]==7.4.2
pillow==10.3.0
cryptography==42.0.5
python-dotenv==1.0.1
pydantic==2.7.1
pydantic-settings==2.2.1
python-multipart==0.0.9
httpx==0.27.0
```

---

## .env.example

```env
# App
APP_ENV=development
APP_PORT=8000
CORS_ORIGINS=http://localhost:5173

# Database
DATABASE_URL=postgresql+asyncpg://eye_user:eye_password@localhost:5432/eye_db

# Redis
REDIS_URL=redis://localhost:6379/0

# JWT
JWT_SECRET_KEY=change-this-to-a-long-random-secret-key-in-production
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7

# MFA
MFA_ISSUER=EYE Security Operations Platform
MFA_ENCRYPTION_KEY=change-this-to-a-32-byte-fernet-key

# Mock Mode (default ON until real data pipeline is ready)
MOCK_MODE_DEFAULT=true

# LLM (used in Phase 4)
OLLAMA_ENDPOINT=http://localhost:11434/api/generate
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
```

---

## docker-compose.yml

```yaml
version: '3.9'

services:
  postgres:
    image: postgres:15-alpine
    container_name: eye_postgres
    environment:
      POSTGRES_DB: eye_db
      POSTGRES_USER: eye_user
      POSTGRES_PASSWORD: eye_password
    ports:
      - "5432:5432"
    volumes:
      - eye_postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U eye_user -d eye_db"]
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: eye_redis
    ports:
      - "6379:6379"
    volumes:
      - eye_redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 5s
      retries: 5

  api:
    build: .
    container_name: eye_api
    ports:
      - "8000:8000"
    env_file: .env
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    volumes:
      - .:/app
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

volumes:
  eye_postgres_data:
  eye_redis_data:
```

---

## Dockerfile

```dockerfile
FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

---

## app/config.py

```python
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # App
    app_env: str = "development"
    app_port: int = 8000
    cors_origins: List[str] = ["http://localhost:5173"]

    # Database
    database_url: str

    # Redis
    redis_url: str = "redis://localhost:6379/0"

    # JWT
    jwt_secret_key: str
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7

    # MFA
    mfa_issuer: str = "EYE Security Operations Platform"
    mfa_encryption_key: str

    # Mock mode
    mock_mode_default: bool = True

    # LLM
    ollama_endpoint: str = "http://localhost:11434/api/generate"
    openai_api_key: str = ""
    anthropic_api_key: str = ""

    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
```

---

## app/database.py

```python
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from app.config import settings

engine = create_async_engine(
    settings.database_url,
    echo=settings.app_env == "development",
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
```

---

## app/redis_client.py

```python
import redis.asyncio as aioredis
from app.config import settings

redis_client: aioredis.Redis = None


async def get_redis() -> aioredis.Redis:
    return redis_client


async def init_redis():
    global redis_client
    redis_client = aioredis.from_url(
        settings.redis_url,
        encoding="utf-8",
        decode_responses=True,
    )
    await redis_client.ping()
    return redis_client


async def close_redis():
    if redis_client:
        await redis_client.close()
```

---

## app/main.py

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.config import settings
from app.database import init_db
from app.redis_client import init_redis, close_redis
from app.auth.router import router as auth_router
from app.users.router import router as users_router
from app.mock.router import router as mock_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await init_db()
    await init_redis()
    print(f"EYE Backend started on port {settings.app_port}")
    print(f"Mock mode default: {settings.mock_mode_default}")
    yield
    # Shutdown
    await close_redis()


app = FastAPI(
    title="EYE Security Operations Platform — Backend",
    description="Real backend API for EYE SOC Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Mock-Mode"],
)

# Auth routes (always real — no mock for auth)
app.include_router(auth_router, prefix="/api/v1/auth", tags=["Auth"])
app.include_router(users_router, prefix="/api/v1/users", tags=["Users"])

# Mock router — serves all other pages with seed data
# When real routers are built (Phase 2+), they replace these one by one
app.include_router(mock_router, prefix="/api/v1", tags=["Mock"])


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "platform": "EYE Security Operations Platform",
        "version": "1.0.0",
        "mock_mode_default": settings.mock_mode_default,
    }


@app.get("/api/v1/mock/status")
async def mock_status():
    """Frontend calls this to check if mock mode is available"""
    return {
        "mockAvailable": True,
        "realBackendReady": False,  # update per-feature as real routes are built
        "features": {
            "auth": "real",
            "dashboard": "mock",
            "alerts": "mock",
            "incidents": "mock",
            "cases": "mock",
            "intruder": "mock",
            "threat_intel": "mock",
            "assets": "mock",
            "deception": "mock",
            "identity": "mock",
            "collaboration": "mock",
            "calendar": "mock",
            "reports": "mock",
            "audit": "mock",
            "files": "mock",
            "servers": "mock",
            "malwarelab": "mock",
            "forensics": "mock",
        }
    }
```

---

# PART 2 — AUTH SYSTEM (JWT + TOTP MFA)

## app/users/models.py

```python
from sqlalchemy import Column, String, Boolean, DateTime, Integer, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
import uuid
import enum
from app.database import Base


class ClearanceLevel(str, enum.Enum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"
    E = "E"


class UserStatus(str, enum.Enum):
    active = "active"
    locked = "locked"
    disabled = "disabled"
    terminated = "terminated"


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    login_id = Column(String(20), unique=True, nullable=False)  # TS-0001
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    clearance = Column(SAEnum(ClearanceLevel), nullable=False, default=ClearanceLevel.E)
    department = Column(String(100))
    status = Column(SAEnum(UserStatus), default=UserStatus.active)

    # MFA fields
    mfa_enabled = Column(Boolean, default=False)
    mfa_secret_encrypted = Column(String(500))   # Fernet-encrypted TOTP secret
    mfa_attempts = Column(Integer, default=0)
    mfa_locked_at = Column(DateTime(timezone=True))

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    last_login = Column(DateTime(timezone=True))
```

---

## app/users/schemas.py

```python
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from enum import Enum


class ClearanceLevel(str, Enum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"
    E = "E"


class UserResponse(BaseModel):
    id: str
    loginId: str
    name: str
    email: str
    role: ClearanceLevel
    department: Optional[str]
    status: str
    mfaEnabled: bool
    lastLogin: Optional[datetime]

    class Config:
        from_attributes = True
```

---

## app/auth/schemas.py

```python
from pydantic import BaseModel, EmailStr
from typing import Optional


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    mfaRequired: bool
    mfaToken: Optional[str] = None   # short-lived, returned when MFA needed
    token: Optional[str] = None       # full JWT, returned when MFA not needed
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
```

---

## app/auth/mfa.py

```python
import pyotp
import qrcode
import base64
from io import BytesIO
from cryptography.fernet import Fernet
from app.config import settings


def get_fernet() -> Fernet:
    key = settings.mfa_encryption_key
    # Ensure key is valid Fernet key (32 url-safe base64 bytes)
    if len(key) != 44:
        # Generate a proper key from the provided string
        import hashlib
        key_bytes = hashlib.sha256(key.encode()).digest()
        key = base64.urlsafe_b64encode(key_bytes).decode()
    return Fernet(key.encode())


def generate_totp_secret() -> str:
    return pyotp.random_base32()


def encrypt_secret(secret: str) -> str:
    f = get_fernet()
    return f.encrypt(secret.encode()).decode()


def decrypt_secret(encrypted: str) -> str:
    f = get_fernet()
    return f.decrypt(encrypted.encode()).decode()


def generate_qr_code(secret: str, user_email: str, org_name: str = None) -> str:
    """Returns base64 encoded PNG QR code scannable by Google Authenticator"""
    issuer = org_name or settings.mfa_issuer
    totp = pyotp.TOTP(secret)
    provisioning_uri = totp.provisioning_uri(
        name=user_email,
        issuer_name=issuer,
    )
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(provisioning_uri)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = BytesIO()
    img.save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode()


def verify_totp(secret: str, code: str) -> bool:
    """Verify TOTP code with ±1 window (30s clock drift tolerance)"""
    totp = pyotp.TOTP(secret)
    return totp.verify(code, valid_window=1)
```

---

## app/auth/service.py

```python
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
    """Returns (token, expires_at_iso)"""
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
    """Returns user_id if valid, None if expired/invalid"""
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
    """Short-lived token (5 min) issued after password check, before MFA verify"""
    redis = await get_redis()
    token = str(uuid.uuid4())
    await redis.setex(f"mfa_token:{token}", 300, user_id)  # 5 min TTL
    return token


async def validate_mfa_temp_token(token: str) -> Optional[str]:
    """Returns user_id if valid"""
    redis = await get_redis()
    user_id = await redis.get(f"mfa_token:{token}")
    if user_id:
        await redis.delete(f"mfa_token:{token}")  # single use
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
```

---

## app/auth/dependencies.py

```python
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

        # Check blacklist
        if jti and await is_token_blacklisted(jti):
            raise credentials_exception

    except JWTError:
        raise credentials_exception

    user = await get_user_by_id(user_id, db)
    if not user or user.status != "active":
        raise credentials_exception

    return user


def require_clearance(min_level: str):
    """Dependency factory for RBAC enforcement"""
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
```

---

## app/auth/router.py

```python
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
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

    # Update last login
    user.last_login = datetime.now(timezone.utc)
    await db.commit()

    if user.mfa_enabled:
        # Issue temp MFA token — no JWT yet
        mfa_token = await service.create_mfa_temp_token(str(user.id))
        return schemas.LoginResponse(mfaRequired=True, mfaToken=mfa_token)
    else:
        # No MFA — issue JWT directly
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

    # Reset attempts on success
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
    """Generate QR code for Google Authenticator"""
    redis = await get_redis()

    secret = mfa_service.generate_totp_secret()
    # Store temp secret in Redis (10 min TTL) until user confirms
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
    """Verify first TOTP code to confirm MFA setup"""
    redis = await get_redis()
    secret = await redis.get(f"mfa_setup:{current_user.id}")

    if not secret:
        raise HTTPException(status_code=400, detail="MFA setup session expired. Start again.")

    if not mfa_service.verify_totp(secret, body.code):
        raise HTTPException(status_code=400, detail="Invalid code. Try again.")

    # Save encrypted secret to DB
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

    # Rotate refresh token
    await service.revoke_refresh_token(body.refreshToken)
    new_refresh = service.create_refresh_token()
    await service.store_refresh_token(user_id, new_refresh)

    token, expires_at = service.create_access_token(user)
    return {"token": token, "refreshToken": new_refresh, "expiresAt": expires_at}


@router.post("/logout")
async def logout(current_user: User = Depends(get_current_user)):
    # Blacklist current token — handled by middleware in real implementation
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
```

---

# PART 3 — MOCK MODE ENGINE

## app/mock/service.py

```python
"""
Mock service — reads seed data and serves it.
When real routes are built (Phase 2+), they replace these.
The seeds/ folder contains exact copies of eye-mock-engine/data/ files.
"""
import copy
from app.seeds import (
    alerts, incidents, cases, intruder, threat_intel,
    assets, servers, deception, dashboard, audit,
    notifications, collaboration, calendar, reports,
    files, malwarelab, forensics, users
)

# In-memory mutable stores — reset on restart
# These mirror the mock engine's in-memory behaviour exactly
_stores = {
    "alerts": copy.deepcopy(alerts.ALERTS),
    "incidents": copy.deepcopy(incidents.INCIDENTS),
    "cases": copy.deepcopy(cases.CASES),
    "sessions": copy.deepcopy(intruder.SESSIONS),
    "iocs": copy.deepcopy(threat_intel.IOCS),
    "drp_signals": copy.deepcopy(threat_intel.DRP_SIGNALS),
    "threat_actors": copy.deepcopy(threat_intel.THREAT_ACTORS),
    "cves": copy.deepcopy(threat_intel.CVES),
    "assets": copy.deepcopy(assets.ASSETS),
    "servers": copy.deepcopy(servers.SERVERS),
    "traps": copy.deepcopy(deception.TRAPS),
    "users": copy.deepcopy(users.USERS),
    "conversations": copy.deepcopy(collaboration.CONVERSATIONS),
    "messages": copy.deepcopy(collaboration.MESSAGES),
    "events": copy.deepcopy(calendar.EVENTS),
    "reports": copy.deepcopy(reports.REPORTS),
    "audit_logs": copy.deepcopy(audit.AUDIT_LOGS),
    "files": copy.deepcopy(files.FILES),
    "notifications": copy.deepcopy(notifications.NOTIFICATIONS),
    "malware_jobs": copy.deepcopy(malwarelab.JOBS),
    "forensic_jobs": copy.deepcopy(forensics.JOBS),
}


def get_store(name: str):
    return _stores.get(name, [])


def paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    end = start + page_size
    return {
        "data": items[start:end],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": max(1, -(-total // page_size)),
        }
    }
```

---

## app/mock/router.py

```python
"""
Mock router — serves all page data from seed files.
Every endpoint here matches EXACTLY what the frontend service files expect.
As real routes are built in Phase 2+, they get added to main.py
and override these mock routes automatically (FastAPI uses first match).
"""
from fastapi import APIRouter, Query, HTTPException
from typing import Optional
import datetime
import copy
from app.mock.service import get_store, paginate

router = APIRouter()


# ─────────────────────────────────────────────
# DASHBOARD
# ─────────────────────────────────────────────

@router.get("/dashboard/summary")
def dashboard_summary():
    from app.seeds.dashboard import SUMMARY
    return SUMMARY

@router.get("/dashboard/timeline")
def dashboard_timeline():
    from app.seeds.dashboard import TIMELINE
    return TIMELINE

@router.get("/integrations/status")
def integrations_status():
    from app.seeds.dashboard import TOOL_STATUS
    return TOOL_STATUS

@router.get("/threat-intel/top-threats")
def top_threats():
    from app.seeds.dashboard import TOP_THREATS
    return TOP_THREATS


# ─────────────────────────────────────────────
# ALERTS
# ─────────────────────────────────────────────

@router.get("/alerts")
def list_alerts(
    q: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    source: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
    sortBy: str = "timestamp",
    sortOrder: str = "desc",
):
    items = list(get_store("alerts"))
    if q:
        items = [a for a in items if q.lower() in a.get("title", "").lower()
                 or q.lower() in a.get("description", "").lower()]
    if severity:
        sevs = severity.split(",")
        items = [a for a in items if a.get("severity") in sevs]
    if status:
        statuses = status.split(",")
        items = [a for a in items if a.get("status") in statuses]
    if source:
        items = [a for a in items if a.get("source") == source]
    if sortOrder == "desc":
        items = list(reversed(items))
    return paginate(items, page, pageSize)

@router.get("/alerts/sources")
def alert_sources():
    return list(set(a.get("source") for a in get_store("alerts")))

@router.get("/alerts/{alert_id}")
def get_alert(alert_id: str):
    item = next((a for a in get_store("alerts") if a["id"] == alert_id), None)
    if not item:
        raise HTTPException(404, "Alert not found")
    return item

@router.post("/alerts")
def create_alert(body: dict):
    store = get_store("alerts")
    year = datetime.datetime.now().year
    new_id = f"ALT-{year}-{str(len(store) + 1).zfill(5)}"
    new_alert = {
        "id": new_id,
        "timestamp": datetime.datetime.utcnow().isoformat() + "Z",
        "status": "new",
        "confidence": 80,
        **body,
    }
    store.insert(0, new_alert)
    return new_alert

@router.patch("/alerts/{alert_id}/status")
def update_alert_status(alert_id: str, body: dict):
    for a in get_store("alerts"):
        if a["id"] == alert_id:
            a["status"] = body.get("status", a["status"])
            return a
    raise HTTPException(404, "Alert not found")

@router.post("/alerts/bulk")
def bulk_alerts(body: dict):
    ids = body.get("ids", [])
    action = body.get("action")
    updated = []
    for a in get_store("alerts"):
        if a["id"] in ids:
            if action == "resolve":
                a["status"] = "resolved"
            elif action == "escalate":
                a["status"] = "escalated"
            elif action == "assign":
                a["assignedTo"] = body.get("assignTo")
            updated.append(a["id"])
    return {"updated": updated, "failed": []}

@router.get("/deception/summary")
def deception_summary():
    traps = get_store("traps")
    triggered = [t for t in traps if t.get("status") == "triggered"]
    return {
        "activeTraps": len([t for t in traps if t.get("status") == "active"]),
        "triggeredToday": len(triggered),
        "attackerSessions": 2,
        "recentTriggers": triggered[:3],
    }


# ─────────────────────────────────────────────
# INCIDENTS
# ─────────────────────────────────────────────

@router.get("/incidents")
def list_incidents(
    q: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
    sortBy: str = "createdAt",
    sortOrder: str = "desc",
):
    items = list(get_store("incidents"))
    if q:
        items = [i for i in items if q.lower() in i.get("title", "").lower()]
    if severity:
        items = [i for i in items if i.get("severity") in severity.split(",")]
    if status:
        items = [i for i in items if i.get("status") in status.split(",")]
    if sortOrder == "desc":
        items = list(reversed(items))
    return paginate(items, page, pageSize)

@router.get("/incidents/{incident_id}")
def get_incident(incident_id: str):
    item = next((i for i in get_store("incidents") if i["id"] == incident_id), None)
    if not item:
        raise HTTPException(404, "Incident not found")
    return item

@router.post("/incidents")
def create_incident(body: dict):
    store = get_store("incidents")
    new_id = f"INC-{str(len(store) + 1).zfill(3)}"
    new_inc = {"id": new_id, "createdAt": datetime.datetime.utcnow().isoformat() + "Z",
               "status": "open", "stage": "Validate", "alertCount": 0, **body}
    store.insert(0, new_inc)
    return new_inc

@router.patch("/incidents/{incident_id}/status")
def update_incident_status(incident_id: str, body: dict):
    for i in get_store("incidents"):
        if i["id"] == incident_id:
            i["status"] = body.get("status", i["status"])
            return i
    raise HTTPException(404, "Incident not found")

@router.patch("/incidents/{incident_id}/assign")
def assign_incident(incident_id: str, body: dict):
    for i in get_store("incidents"):
        if i["id"] == incident_id:
            i["assignedTo"] = body.get("userId")
            return i
    raise HTTPException(404, "Incident not found")


# ─────────────────────────────────────────────
# CASES
# ─────────────────────────────────────────────

@router.get("/cases")
def list_cases(
    q: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
):
    items = list(get_store("cases"))
    if q:
        items = [c for c in items if q.lower() in c.get("name", "").lower()]
    if status:
        items = [c for c in items if c.get("status") in status.split(",")]
    return paginate(items, page, pageSize)

@router.get("/cases/{case_id}")
def get_case(case_id: str):
    item = next((c for c in get_store("cases") if c["id"] == case_id), None)
    if not item:
        raise HTTPException(404, "Case not found")
    return item

@router.post("/cases")
def create_case(body: dict):
    store = get_store("cases")
    new_id = f"CASE-{str(len(store) + 1).zfill(3)}"
    new_case = {"id": new_id, "createdAt": datetime.datetime.utcnow().isoformat() + "Z",
                "status": "open", "updates": [], **body}
    store.insert(0, new_case)
    return new_case

@router.patch("/cases/{case_id}/status")
def update_case_status(case_id: str, body: dict):
    for c in get_store("cases"):
        if c["id"] == case_id:
            c["status"] = body.get("status", c["status"])
            return c
    raise HTTPException(404, "Case not found")

@router.post("/cases/{case_id}/notes")
def add_case_note(case_id: str, body: dict):
    for c in get_store("cases"):
        if c["id"] == case_id:
            note = {"id": str(datetime.datetime.utcnow().timestamp()),
                    "content": body.get("content"), "authorId": "user-001",
                    "createdAt": datetime.datetime.utcnow().isoformat() + "Z"}
            c.setdefault("updates", []).append(note)
            return note
    raise HTTPException(404, "Case not found")


# ─────────────────────────────────────────────
# IDENTITY
# ─────────────────────────────────────────────

@router.get("/identity/users")
def list_users(
    q: Optional[str] = None,
    role: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(10, ge=1, le=100),
):
    items = list(get_store("users"))
    if q:
        items = [u for u in items if q.lower() in u.get("name", "").lower()
                 or q.lower() in u.get("email", "").lower()]
    if role:
        items = [u for u in items if u.get("role") in role.split(",")]
    if status:
        items = [u for u in items if u.get("status") in status.split(",")]
    return paginate(items, page, pageSize)

@router.get("/identity/users/{user_id}")
def get_user(user_id: str):
    item = next((u for u in get_store("users") if u["id"] == user_id), None)
    if not item:
        raise HTTPException(404, "User not found")
    return item

@router.patch("/identity/users/{user_id}/status")
def update_user_status(user_id: str, body: dict):
    for u in get_store("users"):
        if u["id"] == user_id:
            u["status"] = body.get("status", u["status"])
            return u
    raise HTTPException(404, "User not found")

@router.patch("/identity/users/{user_id}/role")
def update_user_role(user_id: str, body: dict):
    for u in get_store("users"):
        if u["id"] == user_id:
            u["role"] = body.get("role", u["role"])
            return u
    raise HTTPException(404, "User not found")


# ─────────────────────────────────────────────
# NOTIFICATIONS
# ─────────────────────────────────────────────

@router.get("/notifications")
def get_notifications():
    return get_store("notifications")

@router.patch("/notifications/read-all")
def mark_all_read():
    for n in get_store("notifications"):
        n["read"] = True
    return {"ok": True}


# ─────────────────────────────────────────────
# NERD
# ─────────────────────────────────────────────

@router.get("/nerd/ip/{ip}")
def nerd_check_ip(ip: str):
    from app.seeds import threat_intel
    result = next((r for r in threat_intel.NERD_RESULTS if r["ip"] == ip), None)
    if not result:
        return None
    return result

@router.post("/nerd/scan")
def nerd_scan(body: dict):
    from app.seeds import threat_intel
    ips = body.get("ips", [])
    return [r for r in threat_intel.NERD_RESULTS if r["ip"] in ips]


# ─────────────────────────────────────────────
# EYE AI (mock responses)
# ─────────────────────────────────────────────

@router.post("/ai/{action}")
async def ai_generate(action: str, body: dict):
    import asyncio
    await asyncio.sleep(1.2)  # simulate LLM latency
    responses = {
        "brief": "EYE AI analysis complete. 3 critical alerts require immediate attention. Lateral movement detected from WKSTN-042. Recommend: isolate host and review identity logs.",
        "triage": '{"verdict":"TRUE POSITIVE","urgency":"IMMEDIATE","killChainPhase":"Credential Access","blastRadius":"MEDIUM","recommendedAction":"Isolate host and reset credentials"}',
        "executive-summary": "The organisation faced 20 security alerts this period, with 4 classified as critical. Three active incidents remain under investigation.",
        "audit-anomaly": '{"anomalies":["User-003 denied 3 times in 8 minutes"],"risk":"MEDIUM"}',
        "asset-risk": "Asset shows elevated CPU usage. Two unpatched critical CVEs detected. Recommend immediate patch cycle.",
        "deception-profile": '{"ip":"185.220.101.45","reputation":"Known TOR exit node","ttps":["T1078","T1110"],"attribution":"APT Cluster"}',
        "deception-recommendations": "Deploy additional canary tokens in /etc/cron.d and database backup directories.",
        "chat": "I've analysed the current threat landscape. The coordinated credential attack on CoffeeCommerce-Web is the highest priority.",
    }
    return {
        "result": responses.get(action, f"EYE AI mock response for: {action}"),
        "provider": "EYE Local Engine (Mock)",
        "latencyMs": 1200,
    }


# ─────────────────────────────────────────────
# INTEL / THREAT INTEL
# ─────────────────────────────────────────────

@router.get("/intel/iocs")
def list_iocs(
    q: Optional[str] = None,
    type: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(15, ge=1, le=100),
):
    items = list(get_store("iocs"))
    if q:
        items = [i for i in items if q.lower() in i.get("indicator", "").lower()]
    if type:
        items = [i for i in items if i.get("type") == type]
    return paginate(items, page, pageSize)

@router.get("/intel/drp")
def list_drp(status: Optional[str] = None, limit: int = 20):
    items = list(get_store("drp_signals"))
    if status:
        statuses = status.split(",")
        items = [s for s in items if s.get("status") in statuses]
    return {"data": items[:limit]}

@router.patch("/intel/drp/{signal_id}")
def update_drp(signal_id: str, body: dict):
    for s in get_store("drp_signals"):
        if s["id"] == signal_id:
            s["status"] = body.get("status", s["status"])
            return s
    raise HTTPException(404, "Signal not found")

@router.get("/intel/threat-actors")
def list_threat_actors(page: int = 1, pageSize: int = 20):
    return paginate(get_store("threat_actors"), page, pageSize)

@router.get("/intel/cves")
def list_cves(severity: Optional[str] = None, page: int = 1, pageSize: int = 25):
    items = list(get_store("cves"))
    if severity:
        items = [c for c in items if c.get("severity", "").lower() in severity.lower()]
    return paginate(items, page, pageSize)

@router.post("/intel/iocs")
def create_ioc(body: dict):
    import uuid
    store = get_store("iocs")
    new_ioc = {"id": str(uuid.uuid4()), "addedAt": datetime.datetime.utcnow().isoformat() + "Z",
               "status": "ACTIVE", **body}
    store.insert(0, new_ioc)
    return new_ioc


# Add remaining routers following same pattern:
# /assets, /servers, /deception, /intruder/sessions
# /conversations, /calendar/events, /reports, /audit
# /files, /malwarelab, /forensics, /war-room
# Follow exact same GET/POST/PATCH pattern
# All use get_store() + paginate()
```

---

## Database seed — initial users

Create `migrations/seed_users.py`:

```python
"""
Run this after first migration to create the two default users.
python -m migrations.seed_users
"""
import asyncio
from app.database import AsyncSessionLocal, init_db
from app.users.models import User, ClearanceLevel, UserStatus
from app.auth.service import hash_password


async def seed():
    await init_db()
    async with AsyncSessionLocal() as db:
        users = [
            User(
                login_id="TS-0001",
                name="Abhinav Kadam",
                email="admin@eye.io",
                hashed_password=hash_password("demo1234"),
                clearance=ClearanceLevel.A,
                department="SOC",
                status=UserStatus.active,
                mfa_enabled=False,
            ),
            User(
                login_id="TS-0006",
                name="Analyst Account",
                email="analyst@eye.local",
                hashed_password=hash_password("EYE@Analyst"),
                clearance=ClearanceLevel.C,
                department="SOC",
                status=UserStatus.active,
                mfa_enabled=False,
            ),
        ]
        for user in users:
            db.add(user)
        await db.commit()
        print("Seeded 2 users successfully")


if __name__ == "__main__":
    asyncio.run(seed())
```

---

# PART 4 — CONNECT FRONTEND TO BACKEND

## Update frontend mockConfig.ts

Replace the two base URL constants:

```typescript
// src/utils/mockConfig.ts

// REMOVE these:
export const MOCK_BASE_URL = 'http://localhost:8001';
export const REAL_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// REPLACE with this — both point to backend, backend handles mock/real:
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Update getBaseURL — always returns same URL:
export const getBaseURL = (_page?: PageKey): string => API_BASE_URL;
```

The mock toggle now sends a header to the backend instead of switching URLs:

```typescript
export const apiFetch = async (page: PageKey, path: string, options?: RequestInit) => {
  const base = API_BASE_URL;
  const token = localStorage.getItem('eye_jwt');
  const mockEnabled = mockConfig.isEnabled(page);

  const res = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'X-Mock-Mode': mockEnabled ? 'true' : 'false',
      'X-Mock-Page': page,
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`API error: ${res.status} on ${path}`);
  return res.json();
};
```

## Update frontend .env

Create `frontend/.env`:
```env
VITE_API_URL=http://localhost:8000
```

---

## Setup commands

```bash
# 1. Navigate to backend folder
cd backend

# 2. Create virtual environment
python3 -m venv venv
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Copy .env.example to .env and fill in values
cp .env.example .env

# 5. Start PostgreSQL and Redis
docker-compose up postgres redis -d

# 6. Run database migrations
alembic upgrade head

# 7. Seed initial users
python -m migrations.seed_users

# 8. Start backend
uvicorn app.main:app --reload --port 8000

# 9. Verify
curl http://localhost:8000/health
curl http://localhost:8000/api/v1/alerts
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@eye.io","password":"demo1234"}'
```

---

## Part 4 Verification — Frontend connected to backend

- [ ] Frontend `.env` has `VITE_API_URL=http://localhost:8000`
- [ ] `mockConfig.ts` points all requests to port 8000
- [ ] `apiFetch` sends `X-Mock-Mode: true` header
- [ ] Dashboard loads from `localhost:8000/api/v1/dashboard/summary`
- [ ] Alerts page loads from `localhost:8000/api/v1/alerts`
- [ ] Login page calls `localhost:8000/api/v1/auth/login`
- [ ] Login with `admin@eye.io / demo1234` returns JWT
- [ ] JWT stored in `eye_jwt` localStorage key
- [ ] No more "Failed to load alerts" error
- [ ] Mock toggle still works — switches `X-Mock-Mode` header
- [ ] `eye-mock-engine` on port 8001 can now be stopped — no longer needed

---

## Full verification checklist

- [ ] `docker-compose up postgres redis -d` starts without errors
- [ ] `uvicorn app.main:app --reload --port 8000` starts without errors
- [ ] `GET /health` returns `{"status":"ok"}`
- [ ] `GET /api/v1/alerts` returns 15 alerts
- [ ] `GET /api/v1/dashboard/summary` returns threat score 73
- [ ] `GET /api/v1/incidents` returns 3 incidents
- [ ] `POST /api/v1/auth/login` with correct credentials returns token
- [ ] `POST /api/v1/auth/login` with wrong credentials returns 401
- [ ] `GET /api/v1/auth/me` with valid JWT returns user profile
- [ ] MFA setup: `POST /auth/mfa/setup` returns QR code base64
- [ ] MFA confirm: valid TOTP code enables MFA on user
- [ ] MFA login: password → mfaToken → TOTP code → full JWT
- [ ] Frontend loads without errors on localhost:5173
- [ ] All pages show data (from mock seeds via backend)
- [ ] Zero TypeScript errors in frontend
- [ ] `eye-mock-engine` (8001) retired — frontend no longer uses it

---
**PHASE 1 COMPLETE — Real backend running, auth + MFA working, all pages served from backend mock seeds**
**Next: Phase 2 — Real database routes for Alerts, Incidents, Cases**

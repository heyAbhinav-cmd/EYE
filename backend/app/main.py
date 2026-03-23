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
    await init_db()
    await init_redis()
    print(f"EYE Backend started on port {settings.app_port}")
    print(f"Mock mode default: {settings.mock_mode_default}")
    yield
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

app.include_router(auth_router, prefix="/api/v1/auth", tags=["Auth"])
app.include_router(users_router, prefix="/api/v1/users", tags=["Users"])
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
    return {
        "mockAvailable": True,
        "realBackendReady": False,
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

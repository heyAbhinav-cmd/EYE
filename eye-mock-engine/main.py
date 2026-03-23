from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os

load_dotenv()

from routers import (
    auth, dashboard, alerts, incidents, cases, intruder,
    threat_intel, malwarelab, forensics, assets, servers,
    deception, identity, collaboration, calendar, reports,
    audit, files, notifications, nerd, ai, org, settings
)

app = FastAPI(
    title="EYE Mock Engine",
    description="Mock data engine for EYE Security Operations Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("CORS_ORIGIN", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,          prefix="/api/v1/auth",          tags=["Auth"])
app.include_router(dashboard.router,     prefix="/api/v1/dashboard",     tags=["Dashboard"])
app.include_router(alerts.router,        prefix="/api/v1/alerts",        tags=["Alerts"])
app.include_router(incidents.router,     prefix="/api/v1/incidents",     tags=["Incidents"])
app.include_router(cases.router,         prefix="/api/v1/cases",         tags=["Cases"])
app.include_router(intruder.router,      prefix="/api/v1/intruder",      tags=["Intruder"])
app.include_router(threat_intel.router,  prefix="/api/v1/intel",         tags=["ThreatIntel"])
app.include_router(malwarelab.router,    prefix="/api/v1/malwarelab",    tags=["MalwareLab"])
app.include_router(forensics.router,     prefix="/api/v1/forensics",     tags=["Forensics"])
app.include_router(assets.router,        prefix="/api/v1/assets",        tags=["Assets"])
app.include_router(servers.router,       prefix="/api/v1/servers",       tags=["Servers"])
app.include_router(deception.router,     prefix="/api/v1/deception",     tags=["Deception"])
app.include_router(identity.router,      prefix="/api/v1/identity",      tags=["Identity"])
app.include_router(collaboration.router, prefix="/api/v1/conversations", tags=["Collaboration"])
app.include_router(calendar.router,      prefix="/api/v1/calendar",      tags=["Calendar"])
app.include_router(reports.router,       prefix="/api/v1/reports",       tags=["Reports"])
app.include_router(audit.router,         prefix="/api/v1/audit",         tags=["Audit"])
app.include_router(files.router,         prefix="/api/v1/files",         tags=["Files"])
app.include_router(notifications.router, prefix="/api/v1/notifications", tags=["Notifications"])
app.include_router(nerd.router,          prefix="/api/v1/nerd",          tags=["NERD"])
app.include_router(ai.router,            prefix="/api/v1/ai",            tags=["AI"])
app.include_router(org.router,           prefix="/api/v1/org",           tags=["Org"])
app.include_router(settings.router,      prefix="/api/v1/settings",      tags=["Settings"])


@app.get("/health")
def health():
    return {"status": "ok", "engine": "EYE Mock Engine", "version": "1.0.0"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=int(os.getenv("PORT", 8001)), reload=True)

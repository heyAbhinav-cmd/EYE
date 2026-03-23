# EYE — MOCK ENGINE SPRINT
**Status:** PENDING
**Scope:** 3 parts in order — do NOT start Part 2 until Part 1 is verified, do NOT start Part 3 until Part 2 is verified.
**Parts:**
- Part 1: Build Mock Engine (Python FastAPI on localhost:8001)
- Part 2: Update Frontend Toggle System + Service Files
- Part 3: Clean All Hardcoded Fake Data From Frontend

---

# PART 1 — MOCK ENGINE (Python FastAPI)

## Setup

Create a new folder at the same level as the frontend:
```
eye-mock-engine/
├── main.py
├── routers/
│   ├── __init__.py
│   ├── auth.py
│   ├── dashboard.py
│   ├── alerts.py
│   ├── incidents.py
│   ├── cases.py
│   ├── intruder.py
│   ├── threat_intel.py
│   ├── malwarelab.py
│   ├── forensics.py
│   ├── assets.py
│   ├── servers.py
│   ├── deception.py
│   ├── identity.py
│   ├── collaboration.py
│   ├── calendar.py
│   ├── reports.py
│   ├── audit.py
│   ├── files.py
│   ├── notifications.py
│   ├── nerd.py
│   ├── ai.py
│   ├── org.py
│   └── settings.py
├── data/
│   ├── __init__.py
│   ├── alerts.py
│   ├── incidents.py
│   ├── cases.py
│   ├── intruder.py
│   ├── threat_intel.py
│   ├── malwarelab.py
│   ├── forensics.py
│   ├── assets.py
│   ├── servers.py
│   ├── deception.py
│   ├── identity.py
│   ├── collaboration.py
│   ├── calendar.py
│   ├── reports.py
│   ├── audit.py
│   ├── files.py
│   ├── notifications.py
│   └── dashboard.py
├── requirements.txt
├── .env
└── README.md
```

## requirements.txt
```
fastapi==0.111.0
uvicorn[standard]==0.29.0
python-dotenv==1.0.1
pydantic==2.7.0
```

## .env
```
PORT=8001
CORS_ORIGIN=http://localhost:5173
```

## main.py
```python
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

# Mount all routers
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
```

---

## SEED DATA FILES

### data/alerts.py
Copy exact alert data from frontend `mockData.alerts` and `src/data/` files.
Every field must match the TypeScript model exactly:
- id (format: ALT-YYYY-NNNNN)
- timestamp (ISO string)
- severity (critical/high/medium/low/info)
- title
- description
- source (Suricata/Wazuh/Zeek/Decoy/Manual/DRP Monitor)
- asset
- status (new/triaged/escalated/resolved/false_positive)
- confidence (0-100)
- tags (list of strings)
- incidentId (optional)
- mitreTactics (list of strings)
- createdBy

```python
# data/alerts.py
ALERTS = [
    {
        "id": "ALT-2026-01001",
        "timestamp": "2026-03-05T09:58:00Z",
        "severity": "critical",
        "title": "Brute-force burst detected",
        "description": "1,847 failed login attempts from 185.231.44.11 in 60 seconds against CoffeeCommerce-Web.",
        "source": "Suricata",
        "asset": "CoffeeCommerce-Web",
        "status": "new",
        "confidence": 97,
        "tags": ["brute-force", "external", "web"],
        "incidentId": "INC-001",
        "mitreTactics": ["TA0006", "TA0001"],
        "createdBy": "user-001"
    },
    {
        "id": "ALT-2026-01002",
        "timestamp": "2026-03-05T09:55:00Z",
        "severity": "high",
        "title": "Credential stuffing attempt",
        "description": "Automated credential stuffing using known breached passwords targeting /api/auth/login.",
        "source": "Wazuh",
        "asset": "CoffeeCommerce-Web",
        "status": "triaged",
        "confidence": 89,
        "tags": ["credential-stuffing", "external"],
        "incidentId": "INC-001",
        "mitreTactics": ["TA0006"],
        "createdBy": "user-001"
    },
    {
        "id": "ALT-2026-01003",
        "timestamp": "2026-03-05T09:50:00Z",
        "severity": "critical",
        "title": "Mimikatz credential dump detected",
        "description": "Mimikatz execution detected on Auth-Server. LSASS memory access attempted.",
        "source": "Wazuh",
        "asset": "Auth-Server",
        "status": "escalated",
        "confidence": 95,
        "tags": ["mimikatz", "credential-dump", "lsass"],
        "incidentId": "INC-001",
        "mitreTactics": ["TA0006", "TA0004"],
        "createdBy": "user-001"
    },
    {
        "id": "ALT-2026-02001",
        "timestamp": "2026-03-05T09:45:00Z",
        "severity": "medium",
        "title": "Suspicious PowerShell execution",
        "description": "PowerShell launched with encoded command on LLM-Host. Possible fileless malware.",
        "source": "Zeek",
        "asset": "LLM-Host",
        "status": "new",
        "confidence": 76,
        "tags": ["powershell", "fileless", "suspicious"],
        "mitreTactics": ["TA0002"],
        "createdBy": "user-001"
    },
    {
        "id": "ALT-2026-02002",
        "timestamp": "2026-03-05T09:40:00Z",
        "severity": "low",
        "title": "Decoy FTP login triggered",
        "description": "Login attempt to decoy FTP server Decoy-FTP-01 from 185.220.101.45.",
        "source": "Decoy",
        "asset": "Decoy-FTP-01",
        "status": "new",
        "confidence": 99,
        "tags": ["decoy", "ftp", "honeypot"],
        "mitreTactics": ["TA0001"],
        "createdBy": "user-001"
    },
    {
        "id": "ALT-2026-03001",
        "timestamp": "2026-03-05T09:35:00Z",
        "severity": "high",
        "title": "SQL injection pattern in API traffic",
        "description": "SQL injection signatures detected in POST /api/products on DB-Primary.",
        "source": "Suricata",
        "asset": "DB-Primary",
        "status": "new",
        "confidence": 91,
        "tags": ["sql-injection", "api", "web"],
        "mitreTactics": ["TA0001", "TA0009"],
        "createdBy": "user-001"
    },
    {
        "id": "ALT-2026-03002",
        "timestamp": "2026-03-05T09:30:00Z",
        "severity": "critical",
        "title": "LDAP enumeration from workstation",
        "description": "Bulk LDAP enumeration from DC-01 workstation. Possible Active Directory reconnaissance.",
        "source": "Zeek",
        "asset": "DC-01",
        "status": "new",
        "confidence": 88,
        "tags": ["ldap", "enumeration", "active-directory"],
        "mitreTactics": ["TA0007"],
        "createdBy": "user-001"
    },
    {
        "id": "ALT-2026-03003",
        "timestamp": "2026-03-05T09:25:00Z",
        "severity": "high",
        "title": "Exfiltration attempt — large DNS transfer",
        "description": "Abnormally large DNS TXT record queries to cdn-static-content.net. Possible DNS tunnelling.",
        "source": "Suricata",
        "asset": "DB-Primary",
        "status": "triaged",
        "confidence": 84,
        "tags": ["dns-tunnelling", "exfiltration"],
        "incidentId": "INC-003",
        "mitreTactics": ["TA0010"],
        "createdBy": "user-001"
    },
    {
        "id": "ALT-2026-03004",
        "timestamp": "2026-03-05T09:20:00Z",
        "severity": "medium",
        "title": "Unusual cron job added",
        "description": "New cron entry added to /etc/cron.d on DevOps-Host by svc-backup. Executes every hour.",
        "source": "Wazuh",
        "asset": "DevOps-Host",
        "status": "triaged",
        "confidence": 72,
        "tags": ["persistence", "cron", "suspicious"],
        "mitreTactics": ["TA0003"],
        "createdBy": "user-001"
    },
    {
        "id": "ALT-2026-03005",
        "timestamp": "2026-03-05T09:15:00Z",
        "severity": "low",
        "title": "SSH honeypot contact",
        "description": "SSH connection attempt to Decoy-SSH-03 from 45.153.160.2.",
        "source": "Decoy",
        "asset": "Decoy-SSH-03",
        "status": "new",
        "confidence": 99,
        "tags": ["decoy", "ssh", "honeypot"],
        "mitreTactics": ["TA0001"],
        "createdBy": "user-001"
    },
    # Add remaining 5 alerts to reach 15 total
    # Copy remaining from frontend mockData.alerts exactly
]
```

### data/incidents.py
```python
INCIDENTS = [
    {
        "id": "INC-001",
        "severity": "critical",
        "title": "Coordinated Credential Attack — CoffeeCommerce-Web",
        "description": "Multiple correlated alerts indicate a coordinated brute-force + credential stuffing campaign targeting the web application layer.",
        "status": "investigating",
        "stage": "Investigate",
        "alertCount": 4,
        "alertIds": ["ALT-2026-01001", "ALT-2026-01002", "ALT-2026-01003", "ALT-2026-03009"],
        "assignedTo": "user-001",
        "mitreTags": ["TA0001", "TA0006", "TA0040"],
        "createdAt": "2026-03-05T09:50:00Z",
        "updatedAt": "2026-03-05T10:01:00Z"
    },
    {
        "id": "INC-002",
        "severity": "high",
        "title": "Lateral Movement — LLM-Host",
        "description": "Suspicious lateral movement detected from LLM-Host to internal segments.",
        "status": "open",
        "stage": "Validate",
        "alertCount": 2,
        "alertIds": ["ALT-2026-02001"],
        "assignedTo": None,
        "mitreTags": ["TA0008"],
        "createdAt": "2026-03-05T09:45:00Z",
        "updatedAt": "2026-03-05T09:45:00Z"
    },
    {
        "id": "INC-003",
        "severity": "high",
        "title": "DNS Exfiltration — DB-Primary",
        "description": "Large volume DNS transfers indicating possible data exfiltration via DNS tunnelling.",
        "status": "open",
        "stage": "Validate",
        "alertCount": 1,
        "alertIds": ["ALT-2026-03003"],
        "assignedTo": None,
        "mitreTags": ["TA0010"],
        "createdAt": "2026-03-05T09:25:00Z",
        "updatedAt": "2026-03-05T09:25:00Z"
    }
]
```

### data/users.py
```python
USERS = [
    {"id": "user-001", "name": "Abhinav Kadam", "email": "admin@eye.io",   "role": "A", "department": "SOC",          "status": "active",   "mfaEnabled": True,  "lastLogin": "2026-03-21T12:37:00Z", "loginId": "TS-0001"},
    {"id": "user-002", "name": "Fatima Al-Hassan","email": "fatima@eye.io", "role": "B", "department": "Threat Intel", "status": "active",   "mfaEnabled": True,  "lastLogin": "2026-03-21T11:00:00Z", "loginId": "TS-0002"},
    {"id": "user-003", "name": "Priya Sharma",    "email": "priya@eye.io",  "role": "B", "department": "IR",           "status": "active",   "mfaEnabled": True,  "lastLogin": "2026-03-21T12:00:00Z", "loginId": "TS-0003"},
    {"id": "user-004", "name": "Sarah Chen",      "email": "sarah@eye.io",  "role": "B", "department": "SOC",          "status": "active",   "mfaEnabled": True,  "lastLogin": "2026-03-21T10:00:00Z", "loginId": "TS-0004"},
    {"id": "user-005", "name": "James Okafor",    "email": "james@eye.io",  "role": "C", "department": "Compliance",   "status": "locked",   "mfaEnabled": False, "lastLogin": "2026-03-09T08:00:00Z", "loginId": "TS-0005"},
    {"id": "user-006", "name": "Marcus Rowe",     "email": "marcus@eye.io", "role": "C", "department": "SOC",          "status": "active",   "mfaEnabled": False, "lastLogin": "2026-03-21T10:00:00Z", "loginId": "TS-0006"},
    {"id": "user-007", "name": "Diego Reyes",     "email": "diego@eye.io",  "role": "D", "department": "IT",           "status": "disabled", "mfaEnabled": False, "lastLogin": "2026-03-05T08:00:00Z", "loginId": "TS-0007"},
    {"id": "user-008", "name": "Li Wei",          "email": "liwei@eye.io",  "role": "D", "department": "Legal",        "status": "active",   "mfaEnabled": False, "lastLogin": "2026-03-08T09:00:00Z", "loginId": "TS-0008"},
]
```

> For all other data files (cases, intruder, threat_intel, malwarelab, forensics, assets, servers, deception, collaboration, calendar, reports, audit, files, notifications, dashboard) — **read the exact values from the frontend source files** in `src/data/`, `src/mocks/`, and inline component data. Copy them exactly into Python dicts. Field names must match TypeScript models exactly (camelCase).

---

## ROUTER FILES

Each router follows this exact pattern. Build all 23 routers:

### routers/alerts.py (example — follow this pattern for all routers)
```python
from fastapi import APIRouter, Query
from typing import Optional
import copy
from data.alerts import ALERTS

router = APIRouter()

# In-memory mutable store (resets on server restart)
_alerts = copy.deepcopy(ALERTS)

def _paginate(items, page, page_size):
    total = len(items)
    start = (page - 1) * page_size
    end = start + page_size
    return {
        "data": items[start:end],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": max(1, -(-total // page_size))
        }
    }

@router.get("")
def list_alerts(
    q: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    source: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=100),
    sortBy: str = "timestamp",
    sortOrder: str = "desc"
):
    items = list(_alerts)
    if q:
        items = [a for a in items if q.lower() in a["title"].lower() or q.lower() in a["description"].lower()]
    if severity:
        sevs = severity.split(",")
        items = [a for a in items if a["severity"] in sevs]
    if status:
        statuses = status.split(",")
        items = [a for a in items if a["status"] in statuses]
    if source:
        items = [a for a in items if a["source"] == source]
    if sortOrder == "desc":
        items = list(reversed(items))
    return _paginate(items, page, pageSize)

@router.get("/sources")
def get_sources():
    return list(set(a["source"] for a in _alerts))

@router.get("/{alert_id}")
def get_alert(alert_id: str):
    alert = next((a for a in _alerts if a["id"] == alert_id), None)
    if not alert:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Alert not found")
    return alert

@router.post("")
def create_alert(body: dict):
    import datetime
    new_alert = {
        "id": f"ALT-{datetime.datetime.now().year}-{str(len(_alerts) + 1).zfill(5)}",
        "timestamp": datetime.datetime.utcnow().isoformat() + "Z",
        "status": "new",
        "confidence": body.get("confidence", 80),
        **body
    }
    _alerts.insert(0, new_alert)
    return new_alert

@router.patch("/{alert_id}/status")
def update_alert_status(alert_id: str, body: dict):
    for alert in _alerts:
        if alert["id"] == alert_id:
            alert["status"] = body["status"]
            return alert
    from fastapi import HTTPException
    raise HTTPException(status_code=404, detail="Alert not found")

@router.post("/bulk")
def bulk_action(body: dict):
    ids = body.get("ids", [])
    action = body.get("action")
    updated = []
    for alert in _alerts:
        if alert["id"] in ids:
            if action == "resolve":
                alert["status"] = "resolved"
            elif action == "escalate":
                alert["status"] = "escalated"
            elif action == "assign":
                alert["assignedTo"] = body.get("assignTo")
            updated.append(alert["id"])
    return {"updated": updated, "failed": []}
```

> Build the same pattern for every router. GET list with filters + pagination, GET by ID, POST create, PATCH update. Each router uses its own in-memory copy of seed data. Mutations persist until server restarts.

---

## SPECIAL ROUTERS

### routers/auth.py
```python
from fastapi import APIRouter, HTTPException
router = APIRouter()

MOCK_CREDENTIALS = {
    "admin@eye.io": {"password": "demo1234", "token": "eye-jwt-level-A", "userId": "user-001"},
    "analyst@eye.local": {"password": "EYE@Analyst", "token": "eye-jwt-analyst-C", "userId": "user-006"},
}

@router.post("/login")
def login(body: dict):
    email = body.get("email")
    password = body.get("password")
    cred = MOCK_CREDENTIALS.get(email)
    if not cred or cred["password"] != password:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {
        "token": cred["token"],
        "mfaRequired": True,
        "mfaToken": f"mfa-temp-{cred['userId']}",
        "user": {"id": cred["userId"], "email": email}
    }

@router.post("/mfa/verify")
def verify_mfa(body: dict):
    # Mock: any 6-digit code passes
    code = body.get("code", "")
    if len(code) == 6 and code.isdigit():
        mfa_token = body.get("mfaToken", "")
        user_id = mfa_token.replace("mfa-temp-", "")
        token_map = {
            "user-001": "eye-jwt-level-A",
            "user-006": "eye-jwt-analyst-C",
        }
        return {
            "token": token_map.get(user_id, "eye-jwt-level-A"),
            "expiresAt": "2026-12-31T23:59:59Z"
        }
    raise HTTPException(status_code=401, detail="Invalid MFA code")

@router.post("/logout")
def logout():
    return {"ok": True}

@router.post("/refresh")
def refresh(body: dict):
    return {"token": "eye-jwt-level-A", "expiresAt": "2026-12-31T23:59:59Z"}
```

### routers/ai.py
```python
from fastapi import APIRouter
import asyncio
router = APIRouter()

MOCK_RESPONSES = {
    "brief": "EYE AI analysis complete. 3 critical alerts require immediate attention. Lateral movement detected from WKSTN-042. Suricata flagged port scan from 192.168.1.104. Recommend: isolate host and review identity logs.",
    "triage": '{"verdict": "TRUE POSITIVE", "urgency": "IMMEDIATE", "killChainPhase": "Credential Access", "blastRadius": "MEDIUM", "recommendedAction": "Isolate affected host and reset all credentials"}',
    "executive-summary": "The organisation faced 20 security alerts this period, with 4 classified as critical. Three active incidents remain under investigation, with the coordinated credential attack on CoffeeCommerce-Web posing the highest risk. Immediate containment of lateral movement from LLM-Host is recommended.",
    "audit-anomaly": '{"anomalies": ["User-003 denied 3 times in 8 minutes", "Off-hours access from Level B user"], "risk": "MEDIUM"}',
    "asset-risk": "Asset shows elevated CPU usage consistent with crypto-mining or data staging activity. Two unpatched critical CVEs detected. Recommend immediate patch cycle and process audit.",
    "deception-profile": '{"ip": "185.220.101.45", "reputation": "Known TOR exit node", "ttps": ["T1078", "T1110"], "attribution": "APT Cluster", "goal": "Credential theft"}',
}

@router.post("/{action}")
async def ai_generate(action: str, body: dict):
    await asyncio.sleep(1.5)  # simulate LLM latency
    response = MOCK_RESPONSES.get(action, f"[EYE AI Mock] Analysis complete for {action}.")
    return {"result": response, "provider": "EYE Local Engine (Mock)", "latencyMs": 1500}
```

### routers/dashboard.py
```python
from fastapi import APIRouter
router = APIRouter()

@router.get("/summary")
def get_summary():
    return {
        "threatScore": 73,
        "threatScoreTrend": "up",
        "criticalAlerts": 7,
        "totalAlerts24h": 142,
        "openIncidents": 3,
        "openCases": 3,
        "sensorsOnline": 14,
        "sensorsTotal": 16,
        "sensorHealth": [
            {"name": "Suricata-Edge",  "type": "IDS", "status": "online",   "lastEvent": "12s ago"},
            {"name": "Zeek-Core",      "type": "IDS", "status": "online",   "lastEvent": "1m ago"},
            {"name": "Wazuh-Agent-01", "type": "EDR", "status": "online",   "lastEvent": "3m ago"},
            {"name": "Wazuh-Agent-02", "type": "EDR", "status": "online",   "lastEvent": "2m ago"},
            {"name": "Decoy-FTP-01",   "type": "DECOY","status": "online",  "lastEvent": "5m ago"},
            {"name": "Decoy-RDP-02",   "type": "DECOY","status": "degraded","lastEvent": "8m ago"},
            {"name": "Palo-FW-Border", "type": "FW",  "status": "online",   "lastEvent": "1m ago"},
        ],
        "alertsTimeline": [
            {"hour": "00:00", "critical": 1, "high": 2, "medium": 3, "low": 1},
            {"hour": "01:00", "critical": 0, "high": 1, "medium": 2, "low": 2},
            {"hour": "02:00", "critical": 2, "high": 3, "medium": 1, "low": 0},
            {"hour": "03:00", "critical": 1, "high": 2, "medium": 4, "low": 1},
            {"hour": "04:00", "critical": 3, "high": 4, "medium": 2, "low": 2},
            {"hour": "05:00", "critical": 2, "high": 3, "medium": 3, "low": 1},
            {"hour": "06:00", "critical": 1, "high": 2, "medium": 2, "low": 3},
            {"hour": "07:00", "critical": 4, "high": 5, "medium": 3, "low": 2},
            {"hour": "08:00", "critical": 3, "high": 6, "medium": 4, "low": 1},
            {"hour": "09:00", "critical": 7, "high": 8, "medium": 5, "low": 3},
            {"hour": "10:00", "critical": 5, "high": 7, "medium": 6, "low": 2},
            {"hour": "11:00", "critical": 4, "high": 6, "medium": 4, "low": 2},
            {"hour": "12:00", "critical": 6, "high": 9, "medium": 7, "low": 4},
        ]
    }
```

### routers/notifications.py
```python
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
import asyncio, json
router = APIRouter()

MOCK_NOTIFICATIONS = [
    {"id": "notif-001", "type": "ALERT",    "title": "Critical Alert: Brute Force on WEB-01",       "message": "Suricata detected 1,847 failed logins",    "timestamp": "2026-03-21T12:35:00Z", "read": False, "targetId": "ALT-2026-01001"},
    {"id": "notif-002", "type": "ALERT",    "title": "New login from unknown IP: 185.220.x.x",       "message": "Login attempt outside known locations",     "timestamp": "2026-03-21T12:29:00Z", "read": False, "targetId": None},
    {"id": "notif-003", "type": "INCIDENT", "title": "DECOY-02 Honeypot triggered",                  "message": "Canary token accessed from 185.220.101.45", "timestamp": "2026-03-21T12:22:00Z", "read": False, "targetId": "INC-001"},
    {"id": "notif-004", "type": "SYSTEM",   "title": "FW-01 rule updated by Admin",                  "message": "Firewall policy updated",                   "timestamp": "2026-03-21T11:37:00Z", "read": True,  "targetId": None},
]

@router.get("")
def get_notifications():
    return MOCK_NOTIFICATIONS

@router.patch("/read-all")
def mark_all_read():
    for n in MOCK_NOTIFICATIONS:
        n["read"] = True
    return {"ok": True}

@router.websocket("/stream")
async def notifications_stream(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            # Push a mock notification every 30 seconds
            await asyncio.sleep(30)
            await websocket.send_json({
                "id": f"notif-live-{id(websocket)}",
                "type": "ALERT",
                "title": "Mock Engine: New alert detected",
                "message": "Simulated real-time notification from Mock Engine",
                "timestamp": "2026-03-21T12:00:00Z",
                "read": False
            })
    except WebSocketDisconnect:
        pass
```

---

## README.md for Mock Engine
```markdown
# EYE Mock Engine

Standalone mock data service for EYE Security Operations Platform.
Runs on localhost:8001. Serves all frontend API calls when Mock Mode is ON.

## Setup
pip install -r requirements.txt

## Run
python main.py
# OR
uvicorn main:app --reload --port 8001

## Health check
curl http://localhost:8001/health

## Notes
- Data resets on every server restart (in-memory only)
- Any 6-digit code works for MFA verification in mock mode
- Mock credentials: admin@eye.io / demo1234
- All mutations (create/update) work and persist until restart
```

---

## Part 1 Verification

Before moving to Part 2, verify:
- [ ] `python main.py` starts without errors on port 8001
- [ ] `GET http://localhost:8001/health` returns `{"status": "ok"}`
- [ ] `GET http://localhost:8001/api/v1/alerts` returns 15 alerts with correct fields
- [ ] `GET http://localhost:8001/api/v1/dashboard/summary` returns threat score 73
- [ ] `POST http://localhost:8001/api/v1/auth/login` with `admin@eye.io/demo1234` returns token
- [ ] `POST http://localhost:8001/api/v1/auth/mfa/verify` with any 6-digit code returns JWT
- [ ] All 23 routers respond without 500 errors
- [ ] CORS allows requests from `http://localhost:5173`

---

# PART 2 — FRONTEND TOGGLE SYSTEM + SERVICE FILES

## Step 1 — Create Mock Config Utility

Create `src/utils/mockConfig.ts`:

```typescript
// src/utils/mockConfig.ts

export type PageKey =
  | 'dashboard' | 'alerts' | 'incidents' | 'cases' | 'intruder'
  | 'threat-intel' | 'malwarelab' | 'forensics' | 'assets' | 'servers'
  | 'deception' | 'identity' | 'collaboration' | 'calendar' | 'reports'
  | 'audit' | 'files' | 'notifications' | 'settings';

interface MockConfig {
  global: boolean;
  pages: Record<PageKey, boolean>;
}

const ALL_PAGES: PageKey[] = [
  'dashboard', 'alerts', 'incidents', 'cases', 'intruder',
  'threat-intel', 'malwarelab', 'forensics', 'assets', 'servers',
  'deception', 'identity', 'collaboration', 'calendar', 'reports',
  'audit', 'files', 'notifications', 'settings'
];

const DEFAULT_CONFIG: MockConfig = {
  global: true,
  pages: Object.fromEntries(ALL_PAGES.map(p => [p, true])) as Record<PageKey, boolean>
};

export const mockConfig = {
  get: (): MockConfig => {
    try {
      const stored = localStorage.getItem('eye_mock_config');
      return stored ? { ...DEFAULT_CONFIG, ...JSON.parse(stored) } : DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  },

  set: (config: Partial<MockConfig>) => {
    const current = mockConfig.get();
    localStorage.setItem('eye_mock_config', JSON.stringify({ ...current, ...config }));
    window.dispatchEvent(new CustomEvent('eye_mock_config_changed'));
  },

  isEnabled: (page: PageKey): boolean => {
    const config = mockConfig.get();
    if (!config.global) return false;
    return config.pages[page] !== false;
  },

  setGlobal: (enabled: boolean) => {
    mockConfig.set({
      global: enabled,
      pages: Object.fromEntries(ALL_PAGES.map(p => [p, enabled])) as Record<PageKey, boolean>
    });
  },

  setPage: (page: PageKey, enabled: boolean) => {
    const current = mockConfig.get();
    mockConfig.set({
      pages: { ...current.pages, [page]: enabled }
    });
  },
};

export const MOCK_BASE_URL = 'http://localhost:8001';
export const REAL_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export const getBaseURL = (page: PageKey): string =>
  mockConfig.isEnabled(page) ? MOCK_BASE_URL : REAL_BASE_URL;

// Standard fetch wrapper used by all service files
export const apiFetch = async (page: PageKey, path: string, options?: RequestInit) => {
  const base = getBaseURL(page);
  const token = localStorage.getItem('eye_jwt');
  const res = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
};
```

---

## Step 2 — Update MockToggle Component

Replace the existing `MockToggle` component in `src/components/ui/MockToggle.tsx`:

```typescript
// src/components/ui/MockToggle.tsx
import { useState, useEffect } from 'react';
import { mockConfig, PageKey } from '../../utils/mockConfig';

interface MockToggleProps {
  page: PageKey;
  onToggle?: (enabled: boolean) => void;
}

export const MockToggle = ({ page, onToggle }: MockToggleProps) => {
  const [enabled, setEnabled] = useState(() => mockConfig.isEnabled(page));
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    const handler = () => setEnabled(mockConfig.isEnabled(page));
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, [page]);

  const handleToggle = () => {
    if (enabled) {
      // Turning OFF — show confirm dialog
      setShowConfirm(true);
    } else {
      // Turning ON — no dialog needed
      mockConfig.setPage(page, true);
      onToggle?.(true);
    }
  };

  const handleConfirmThisPage = () => {
    mockConfig.setPage(page, false);
    setEnabled(false);
    setShowConfirm(false);
    onToggle?.(false);
  };

  const handleConfirmAllPages = () => {
    mockConfig.setGlobal(false);
    setEnabled(false);
    setShowConfirm(false);
    onToggle?.(false);
  };

  return (
    <>
      {/* Toggle button */}
      <div className="flex items-center gap-2">
        <span className={`text-[10px] font-semibold ${enabled ? 'text-cyan-400' : 'text-zinc-600'}`}>
          {enabled ? '● MOCK' : '○ LIVE'}
        </span>
        <button
          onClick={handleToggle}
          className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${
            enabled ? 'bg-cyan-600' : 'bg-zinc-700'
          }`}
        >
          <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${
            enabled ? 'translate-x-5' : 'translate-x-0.5'
          }`} />
        </button>
      </div>

      {/* Confirm dialog — only shown when turning OFF */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[9999]">
          <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl">
            <h3 className="text-white font-semibold mb-2">Turn off mock data?</h3>
            <p className="text-zinc-400 text-sm mb-6">
              Do you want to turn off mock data for this page only, or for all pages?
              Turning off will use the real backend (must be running on port 8000).
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={handleConfirmThisPage}
                className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-sm font-medium transition"
              >
                This page only ({page})
              </button>
              <button
                onClick={handleConfirmAllPages}
                className="w-full py-2 bg-red-900/60 hover:bg-red-900 text-red-300 border border-red-500/40 rounded-lg text-sm font-medium transition"
              >
                All pages
              </button>
              <button
                onClick={() => setShowConfirm(false)}
                className="w-full py-2 text-zinc-500 hover:text-zinc-300 text-sm transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
```

---

## Step 3 — Update Dashboard Global Toggle

On the Dashboard page, the MockToggle is the global one.
When turned ON it enables all pages. When turned OFF it asks same confirm dialog.

Update the Dashboard MockToggle to pass `page="dashboard"` and also wire it to global state:

```typescript
// In Dashboard.tsx — replace existing MockToggle usage
<MockToggle
  page="dashboard"
  onToggle={(enabled) => {
    if (enabled) mockConfig.setGlobal(true);
    // Turning off handled inside MockToggle component
  }}
/>
```

---

## Step 4 — Update All Service Files

For every service file in `src/services/`, replace the mock data return pattern with `apiFetch()`.

### Pattern to follow (example: alertService.ts):

```typescript
// BEFORE (delete this pattern):
import { mockData } from '../data/mock-data';
list: (filters) => {
  let results = [...mockData.alerts];
  // filtering logic...
  return results;
}

// AFTER (replace with this pattern):
import { apiFetch, PageKey } from '../utils/mockConfig';

const PAGE: PageKey = 'alerts';

export const alertService = {
  list: async (filters?: AlertFilters) => {
    const params = new URLSearchParams();
    if (filters?.q) params.set('q', filters.q);
    if (filters?.severity) params.set('severity', filters.severity);
    if (filters?.status) params.set('status', filters.status);
    if (filters?.source) params.set('source', filters.source);
    if (filters?.page) params.set('page', String(filters.page));
    return apiFetch(PAGE, `/api/v1/alerts?${params}`);
  },

  getById: async (id: string) => {
    return apiFetch(PAGE, `/api/v1/alerts/${id}`);
  },

  createAlert: async (alert: CreateAlertPayload) => {
    return apiFetch(PAGE, '/api/v1/alerts', {
      method: 'POST',
      body: JSON.stringify(alert),
    });
  },

  updateStatus: async (id: string, status: string) => {
    return apiFetch(PAGE, `/api/v1/alerts/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  bulkAction: async (ids: string[], action: string, assignTo?: string) => {
    return apiFetch(PAGE, '/api/v1/alerts/bulk', {
      method: 'POST',
      body: JSON.stringify({ ids, action, assignTo }),
    });
  },
};
```

Apply this exact pattern to every service file:
- `alertService.ts` → PAGE = 'alerts'
- `incidentService.ts` → PAGE = 'incidents'
- `caseService.ts` → PAGE = 'cases'
- `intruderService.ts` → PAGE = 'intruder'
- `threatIntelService.ts` → PAGE = 'threat-intel'
- `malwareService.ts` → PAGE = 'malwarelab'
- `forensicsService.ts` → PAGE = 'forensics'
- `assetService.ts` → PAGE = 'assets'
- `serverService.ts` → PAGE = 'servers'
- `deceptionService.ts` → PAGE = 'deception'
- `identityService.ts` → PAGE = 'identity'
- `auditService.ts` → PAGE = 'audit'
- `reportService.ts` → PAGE = 'reports'
- `notificationService.ts` → PAGE = 'notifications'
- `nerdService.ts` → PAGE = 'threat-intel'
- `llmService.ts` → PAGE = 'dashboard' (global)
- `orgConfigService.ts` → PAGE = 'settings'

---

## Part 2 Verification

Before moving to Part 3, verify:
- [ ] `eye_mock_config` key exists in localStorage after first page load
- [ ] Dashboard MockToggle shows MOCK/LIVE state correctly
- [ ] Turning OFF on any page shows confirm dialog with two options
- [ ] "This page only" — only that page switches to real backend
- [ ] "All pages" — all pages switch to real backend
- [ ] Turning ON — no dialog, switches immediately
- [ ] All service files call `apiFetch()` — no more direct mock data imports
- [ ] Dashboard loads data from `http://localhost:8001/api/v1/dashboard/summary`
- [ ] Alerts page loads from `http://localhost:8001/api/v1/alerts`
- [ ] Creating an alert via the modal calls Mock Engine and shows the new alert in the list
- [ ] No TypeScript errors
- [ ] No console errors

---

# PART 3 — FRONTEND CLEANUP

## Remove All Hardcoded Fake Data

After Part 2 is verified working, delete all of the following:

### Delete entire files:
```
src/data/mock-data.json          (or mock-data.ts — main mock data file)
src/data/mockAlerts.ts           (if exists separately)
src/data/mockIncidents.ts
src/data/mockCases.ts
src/data/mockDRPFeeds.ts
src/data/mockToolStatus.ts
src/data/mockUsers.ts
src/mocks/messages-calendar-store.tsx   (replace with real API calls)
```

> Before deleting each file — confirm it is no longer imported anywhere.
> Search for the filename across all .ts and .tsx files.
> If still imported somewhere, that import must be removed first.

### Remove inline hardcoded data from components:

Search every component for these patterns and remove them:
```
const MOCK_
const TOP_THREATS = [
const MOCK_SESSIONS = [
const MOCK_BLOCKED = [
const MOCK_COMMANDS = [
const MOCK_NETWORK = [
const MOCK_FILES = [
const MOCK_CASES = [
const MOCK_EVIDENCE = [
const MOCK_MALWARE_RESULTS = [
const MOCK_FORENSICS_RESULTS = [
const BASE_CVES = [
const THREAT_ACTORS = [
```

Replace every usage of these inline arrays with the corresponding service call.

### Remove stale localStorage key:
```typescript
// Find and rename this stale key everywhere it appears:
sessionStorage.getItem('ts_login_at')
// Replace with:
sessionStorage.getItem('eye_login_at')
```

### Final verification searches (all must return 0 results):
```bash
grep -r "mockData\." src/ --include="*.ts" --include="*.tsx"
grep -r "MOCK_ALERTS\|MOCK_INCIDENTS\|MOCK_CASES" src/ --include="*.ts" --include="*.tsx"
grep -r "mock-data" src/ --include="*.ts" --include="*.tsx"
grep -r "mockDRPFeeds\|mockToolStatus" src/ --include="*.ts" --include="*.tsx"
grep -r "ts_login_at" src/ --include="*.ts" --include="*.tsx"
grep -r "localhost:11434" src/ --include="*.ts" --include="*.tsx"
```

---

## Part 3 Verification

- [ ] All mock data files deleted
- [ ] All inline MOCK_ constants removed from components
- [ ] All grep searches return 0 results
- [ ] App loads without console errors
- [ ] All pages show data from Mock Engine (port 8001)
- [ ] Creating/updating data works and persists until Mock Engine restart
- [ ] MockToggle still works correctly
- [ ] Build is clean — no TypeScript errors
- [ ] No broken imports anywhere

---

## Final State After This Sprint

```
Frontend:     Zero hardcoded fake data. All data from API calls.
Mock Engine:  Running on localhost:8001. All 23 routers serving exact frontend data.
Toggle:       Global + per-page control. Confirm dialog on turn-off.
Real Backend: Not built yet — toggle pointing to localhost:8000 (future)
```

When real backend (Phase 1-4) is ready:
→ Turn off mock toggle
→ Frontend automatically calls localhost:8000
→ Real data flows in
→ Zero frontend code changes needed

---
**MOCK ENGINE SPRINT COMPLETE**

"""
Mock router — serves all page data from seed files.
Every endpoint here matches EXACTLY what the frontend service files expect.
"""
from fastapi import APIRouter, Query, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from typing import Optional
import datetime
import copy
import uuid
from app.mock.service import get_store, paginate


def is_mock_mode(request: Request) -> bool:
    return request.headers.get("X-Mock-Mode", "true").lower() == "true"


def empty_paginated(page: int = 1, page_size: int = 25) -> dict:
    return {
        "data": [],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": 0,
            "totalPages": 0,
        },
    }


def live_empty_response(request: Request):
    path = request.url.path
    page = int(request.query_params.get("page", "1") or "1")
    page_size = int(request.query_params.get("pageSize", "25") or "25")

    if path in {
        "/api/v1/alerts",
        "/api/v1/incidents",
        "/api/v1/cases",
        "/api/v1/identity/users",
        "/api/v1/assets",
        "/api/v1/servers",
        "/api/v1/deception/traps",
        "/api/v1/intruder/sessions",
        "/api/v1/intel/iocs",
        "/api/v1/intel/threat-actors",
        "/api/v1/intel/cves",
        "/api/v1/reports",
        "/api/v1/audit",
        "/api/v1/files",
        "/api/v1/malwarelab/jobs",
        "/api/v1/forensics",
        "/api/v1/forensics/history",
    }:
        return empty_paginated(page, page_size)

    if path in {
        "/api/v1/dashboard/timeline",
        "/api/v1/integrations/status",
        "/api/v1/alerts/sources",
        "/api/v1/notifications",
        "/api/v1/collaboration/conversations",
        "/api/v1/calendar/events",
    }:
        return []

    if path == "/api/v1/threat-intel/top-threats":
        return {"data": []}

    if path.startswith("/api/v1/collaboration/messages/"):
        return []

    if path == "/api/v1/dashboard/summary":
        return {
            "threatScore": 0,
            "threatScoreTrend": "stable",
            "criticalAlerts": 0,
            "totalAlerts24h": 0,
            "openIncidents": 0,
            "openCases": 0,
            "sensorsOnline": 0,
            "sensorsTotal": 0,
            "sensorHealth": [],
            "alertsTimeline": [],
            "toolStatus": [],
        }

    if path == "/api/v1/dashboard/network":
        return {
            "packetsAnalysed": 0,
            "anomaliesDetected": 0,
            "activeConnections": 0,
            "trafficData": [],
        }

    if path == "/api/v1/deception/summary":
        return {
            "activeTraps": 0,
            "triggeredToday": 0,
            "attackerSessions": 0,
            "recentTraps": [],
        }

    if path == "/api/v1/nerd":
        return {"status": "ready", "capabilities": [], "engine": "NERD v1.0"}

    if path.startswith("/api/v1/nerd/ip/"):
        return None

    if path == "/api/v1/nerd/scan":
        return {"results": [], "scannedAt": datetime.datetime.utcnow().isoformat() + "Z"}

    if path == "/api/v1/nerd/whois":
        return {
            "target": "",
            "registrar": "",
            "registeredAt": "",
            "expiresAt": "",
            "nameservers": [],
            "country": "",
            "org": "",
        }

    if path == "/api/v1/nerd/dns":
        return {"target": "", "records": []}

    if path.startswith("/api/v1/ai/"):
        return {"result": "", "provider": "EYE Local Engine (Mock)", "latencyMs": 0}

    if path == "/api/v1/reports/kpis":
        return {
            "totalAlerts": 0,
            "criticalAlerts": 0,
            "activeIncidents": 0,
            "openCases": 0,
            "resolvedAlerts": 0,
            "iocCount": 0,
            "honeypotTriggers": 0,
            "topThreatActors": [],
            "alertsBySeverity": {"critical": 0, "high": 0, "medium": 0, "low": 0, "info": 0},
            "incidentsByStatus": {},
            "casesByStatus": {},
        }

    if path == "/api/v1/reports/history":
        return empty_paginated(page, page_size)

    if path == "/api/v1/reports/summary":
        return {
            "period": "",
            "generated": "",
            "totalAlerts": 0,
            "criticalAlerts": 0,
            "activeIncidents": 0,
            "openCases": 0,
        }

    if path in {
        "/api/v1/forensics/timeline",
        "/api/v1/forensics/artifacts",
        "/api/v1/forensics/detections",
        "/api/v1/forensics/custody",
        "/api/v1/forensics/cases",
        "/api/v1/intruder/blocked",
    }:
        return {"data": []}

    if path == "/api/v1/intruder/session-data":
        return {"data": {"commands": [], "network": [], "files": []}}

    if path.endswith("/evidence") or path.endswith("/timeline") or path.endswith("/notes") or path.endswith("/tasks") or path.endswith("/assets") or path.endswith("/malware-results") or path.endswith("/forensics-results"):
        return {"data": []}

    if request.method == "POST":
        return {}

    return {}


class MockModeRoute(APIRoute):
    def get_route_handler(self):
        original_handler = super().get_route_handler()

        async def custom_handler(request: Request):
            if not is_mock_mode(request):
                return JSONResponse(content=live_empty_response(request))
            return await original_handler(request)

        return custom_handler


router = APIRouter(route_class=MockModeRoute)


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

@router.get("/dashboard/network")
def dashboard_network():
    return {
        "packetsAnalysed": 2841203,
        "anomaliesDetected": 47,
        "activeConnections": 1203,
        "trafficData": [
            {"time": "00:00", "packets": 120, "anomalies": 3},
            {"time": "01:00", "packets": 145, "anomalies": 5},
            {"time": "02:00", "packets": 132, "anomalies": 4},
            {"time": "03:00", "packets": 158, "anomalies": 6},
            {"time": "04:00", "packets": 174, "anomalies": 4},
            {"time": "05:00", "packets": 168, "anomalies": 3},
            {"time": "06:00", "packets": 182, "anomalies": 5},
            {"time": "07:00", "packets": 205, "anomalies": 6},
            {"time": "08:00", "packets": 224, "anomalies": 4},
            {"time": "09:00", "packets": 248, "anomalies": 3},
            {"time": "10:00", "packets": 237, "anomalies": 2},
            {"time": "11:00", "packets": 226, "anomalies": 1},
            {"time": "12:00", "packets": 214, "anomalies": 1},
        ],
    }

@router.get("/integrations/status")
def integrations_status():
    from app.seeds.dashboard import TOOL_STATUS
    return TOOL_STATUS

@router.get("/threat-intel/top-threats")
def top_threats():
    return {
        "data": [
            {"sourceIp": "192.168.1.104", "destination": "10.0.0.15", "protocol": "TCP", "severity": "critical", "time": "3m ago"},
            {"sourceIp": "10.10.5.23", "destination": "172.16.0.0", "protocol": "UDP", "severity": "high", "time": "8m ago"},
            {"sourceIp": "203.0.113.45", "destination": "10.0.0.1", "protocol": "ICMP", "severity": "medium", "time": "12m ago"},
            {"sourceIp": "192.168.2.58", "destination": "10.0.0.26", "protocol": "HTTP", "severity": "low", "time": "19m ago"},
            {"sourceIp": "10.5.1.99", "destination": "10.0.0.5", "protocol": "DNS", "severity": "medium", "time": "25m ago"},
        ]
    }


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
    pageSize: int = Query(25, ge=1, le=500),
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


# ─────────────────────────────────────────────
# INCIDENTS
# ─────────────────────────────────────────────

@router.get("/incidents")
def list_incidents(
    q: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=500),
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
    pageSize: int = Query(25, ge=1, le=500),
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
    pageSize: int = Query(10, ge=1, le=500),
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
def get_user_mock(user_id: str):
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
# ASSETS
# ─────────────────────────────────────────────

@router.get("/assets")
def list_assets(
    q: Optional[str] = None,
    type: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=500),
):
    items = list(get_store("assets"))
    if q:
        items = [a for a in items if q.lower() in a.get("name", "").lower()
                 or q.lower() in a.get("ip", "").lower()]
    if type:
        items = [a for a in items if a.get("type") == type]
    if status:
        items = [a for a in items if a.get("status") == status]
    return paginate(items, page, pageSize)

@router.get("/assets/{asset_id}")
def get_asset(asset_id: str):
    item = next((a for a in get_store("assets") if a["id"] == asset_id), None)
    if not item:
        raise HTTPException(404, "Asset not found")
    return item


# ─────────────────────────────────────────────
# SERVERS
# ─────────────────────────────────────────────

@router.get("/servers")
def list_servers(
    q: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=500),
):
    items = list(get_store("servers"))
    if q:
        items = [s for s in items if q.lower() in s.get("name", "").lower()]
    if status:
        items = [s for s in items if s.get("status") == status]
    return paginate(items, page, pageSize)

@router.get("/servers/{server_id}")
def get_server(server_id: str):
    item = next((s for s in get_store("servers") if s["id"] == server_id), None)
    if not item:
        raise HTTPException(404, "Server not found")
    return item


# ─────────────────────────────────────────────
# DECEPTION
# ─────────────────────────────────────────────

@router.get("/deception/traps")
def list_traps(
    status: Optional[str] = None,
    type: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=500),
):
    items = list(get_store("traps"))
    if status:
        items = [t for t in items if t.get("status") == status]
    if type:
        items = [t for t in items if t.get("type") == type]
    return paginate(items, page, pageSize)

@router.get("/deception/traps/{trap_id}")
def get_trap(trap_id: str):
    item = next((t for t in get_store("traps") if t["id"] == trap_id), None)
    if not item:
        raise HTTPException(404, "Trap not found")
    return item

@router.patch("/deception/traps/{trap_id}/status")
def update_trap_status(trap_id: str, body: dict):
    for t in get_store("traps"):
        if t["id"] == trap_id:
            t["status"] = body.get("status", t["status"])
            return t
    raise HTTPException(404, "Trap not found")

@router.post("/deception/traps")
def create_trap(body: dict):
    store = get_store("traps")
    new_trap = {"id": f"TRAP-{str(uuid.uuid4())[:8]}",
                "createdAt": datetime.datetime.utcnow().isoformat() + "Z",
                "status": "active", "triggerCount": 0, **body}
    store.insert(0, new_trap)
    return new_trap

@router.get("/deception/summary")
def deception_summary():
    traps = get_store("traps")
    triggered = [t for t in traps if t.get("status") == "triggered"]
    return {
        "activeTraps": len([t for t in traps if t.get("status") == "active"]),
        "triggeredToday": len(triggered),
        "attackerSessions": 2,
        "recentTraps": [
            {
                "trap": t.get("name", ""),
                "type": t.get("type", ""),
                "ip": (t.get("triggers") or [{}])[-1].get("sourceIp", ""),
                "time": (t.get("triggers") or [{}])[-1].get("timestamp", ""),
            }
            for t in triggered[:3]
        ],
    }


# ─────────────────────────────────────────────
# INTRUDER / SESSIONS
# ─────────────────────────────────────────────

@router.get("/intruder/sessions")
def list_sessions(
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=500),
):
    items = list(get_store("sessions"))
    if status:
        items = [s for s in items if s.get("status") == status]
    return paginate(items, page, pageSize)

@router.get("/intruder/sessions/{session_id}")
def get_session(session_id: str):
    item = next((s for s in get_store("sessions") if s["id"] == session_id), None)
    if not item:
        raise HTTPException(404, "Session not found")
    return item

@router.post("/intruder/sessions/{session_id}/kill")
def kill_session(session_id: str):
    for s in get_store("sessions"):
        if s["id"] == session_id:
            s["status"] = "killed"
            return {"ok": True}
    raise HTTPException(404, "Session not found")


# ─────────────────────────────────────────────
# THREAT INTEL
# ─────────────────────────────────────────────

@router.get("/intel/iocs")
def list_iocs(
    q: Optional[str] = None,
    type: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(15, ge=1, le=500),
):
    items = list(get_store("iocs"))
    if q:
        items = [i for i in items if q.lower() in i.get("indicator", "").lower()]
    if type:
        items = [i for i in items if i.get("type") == type]
    return paginate(items, page, pageSize)

@router.post("/intel/iocs")
def create_ioc(body: dict):
    store = get_store("iocs")
    new_ioc = {"id": str(uuid.uuid4()), "addedAt": datetime.datetime.utcnow().isoformat() + "Z",
               "status": "ACTIVE", **body}
    store.insert(0, new_ioc)
    return new_ioc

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

@router.get("/nerd")
def nerd_status():
    return {"status": "ready", "capabilities": ["scan", "whois", "dns"], "engine": "NERD v1.0"}

@router.get("/nerd/ip/{ip}")
def nerd_check_ip(ip: str):
    from app.seeds import threat_intel
    result = next((r for r in threat_intel.NERD_RESULTS if r["ip"] == ip), None)
    return result

@router.post("/nerd/scan")
def nerd_scan(body: dict):
    targets = body.get("targets", [])
    results = []
    for t in targets:
        results.append({
            "target": t,
            "openPorts": [22, 80, 443, 8080],
            "services": ["SSH", "HTTP", "HTTPS", "HTTP-Alt"],
            "os": "Linux 5.x",
            "riskFlags": ["Port 8080 open", "SSH default port"],
            "isOurIP": t.startswith("10.") or t.startswith("192.168."),
        })
    return {"results": results, "scannedAt": datetime.datetime.utcnow().isoformat() + "Z"}

@router.post("/nerd/whois")
def nerd_whois(body: dict):
    target = body.get("target", "")
    return {
        "target": target,
        "registrar": "NameCheap, Inc.",
        "registeredAt": "2020-01-15T00:00:00Z",
        "expiresAt": "2027-01-15T00:00:00Z",
        "nameservers": ["ns1.example.com", "ns2.example.com"],
        "country": "US",
        "org": "Coffee Commercial LLC",
    }

@router.post("/nerd/dns")
def nerd_dns(body: dict):
    target = body.get("target", "")
    return {
        "target": target,
        "records": [
            {"type": "A", "value": "203.0.113.10", "ttl": 300},
            {"type": "MX", "value": "mail.coffeecommercial.com", "ttl": 3600},
            {"type": "TXT", "value": "v=spf1 include:_spf.google.com ~all", "ttl": 3600},
        ],
    }


# ─────────────────────────────────────────────
# EYE AI (mock responses)
# ─────────────────────────────────────────────

@router.post("/ai/{action}")
async def ai_generate(action: str, body: dict):
    import asyncio
    await asyncio.sleep(1.2)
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
# COLLABORATION
# ─────────────────────────────────────────────

@router.get("/collaboration/conversations")
def list_conversations():
    return get_store("conversations")

@router.get("/collaboration/messages/{conversation_id}")
def get_messages(conversation_id: str):
    all_messages = get_store("messages")
    return [m for m in all_messages if m.get("conversationId") == conversation_id]

@router.post("/collaboration/messages")
def post_message(body: dict):
    store = get_store("messages")
    new_msg = {
        "id": str(uuid.uuid4()),
        "timestamp": datetime.datetime.utcnow().isoformat() + "Z",
        "authorId": "user-001",
        **body,
    }
    store.append(new_msg)
    return new_msg


# ─────────────────────────────────────────────
# CALENDAR
# ─────────────────────────────────────────────

@router.get("/calendar/events")
def list_events(date: Optional[str] = None):
    items = list(get_store("events"))
    if date:
        items = [e for e in items if e.get("date", "").startswith(date)]
    return items

@router.post("/calendar/events")
def create_event(body: dict):
    store = get_store("events")
    new_event = {"id": str(uuid.uuid4()),
                 "createdAt": datetime.datetime.utcnow().isoformat() + "Z", **body}
    store.append(new_event)
    return new_event


# ─────────────────────────────────────────────
# REPORTS
# ─────────────────────────────────────────────

@router.get("/reports")
def list_reports(page: int = 1, pageSize: int = 10):
    return paginate(get_store("reports"), page, pageSize)

@router.post("/reports")
def create_report(body: dict):
    store = get_store("reports")
    new_report = {"id": str(uuid.uuid4()),
                  "generatedAt": datetime.datetime.utcnow().isoformat() + "Z",
                  "status": "draft", **body}
    store.insert(0, new_report)
    return new_report


# ─────────────────────────────────────────────
# AUDIT
# ─────────────────────────────────────────────

@router.get("/audit")
def list_audit(
    q: Optional[str] = None,
    action: Optional[str] = None,
    page: int = Query(1, ge=1),
    pageSize: int = Query(25, ge=1, le=500),
):
    items = list(get_store("audit_logs"))
    if q:
        items = [a for a in items if q.lower() in a.get("action", "").lower()
                 or q.lower() in a.get("actor", "").lower()]
    if action:
        items = [a for a in items if a.get("action") == action]
    return paginate(items, page, pageSize)

@router.post("/audit")
def create_audit_log(body: dict):
    store = get_store("audit_logs")
    new_log = {
        "id": str(uuid.uuid4()),
        "timestamp": datetime.datetime.utcnow().isoformat() + "Z",
        **body,
    }
    store.insert(0, new_log)
    return new_log


# ─────────────────────────────────────────────
# FILES
# ─────────────────────────────────────────────

@router.get("/files")
def list_files(page: int = 1, pageSize: int = 20):
    from app.seeds.files import FILE_CATEGORIES
    return {
        "data": FILE_CATEGORIES,
        "pagination": {
            "page": page,
            "pageSize": pageSize,
            "total": len(FILE_CATEGORIES),
            "totalPages": 1,
        },
    }


# ─────────────────────────────────────────────
# MALWARE LAB
# ─────────────────────────────────────────────

@router.get("/malwarelab/jobs")
def list_malware_jobs(page: int = 1, pageSize: int = 20):
    return paginate(get_store("malware_jobs"), page, pageSize)

@router.post("/malwarelab/jobs")
def create_malware_job(body: dict):
    store = get_store("malware_jobs")
    new_job = {"id": str(uuid.uuid4()),
               "submittedAt": datetime.datetime.utcnow().isoformat() + "Z",
               "status": "pending", **body}
    store.insert(0, new_job)
    return new_job


# ─────────────────────────────────────────────
# FORENSICS
# ─────────────────────────────────────────────

@router.get("/forensics")
def list_forensic_jobs(page: int = 1, pageSize: int = 20):
    return paginate(get_store("forensic_jobs"), page, pageSize)

@router.post("/forensics")
def create_forensic_job(body: dict):
    store = get_store("forensic_jobs")
    new_job = {"id": str(uuid.uuid4()),
               "uploadedAt": datetime.datetime.utcnow().isoformat() + "Z",
               "status": "processing", **body}
    store.insert(0, new_job)
    return new_job


# ─────────────────────────────────────────────
# FIX 14 — FORENSICS SUB-RESOURCES
# ─────────────────────────────────────────────

@router.get("/forensics/history")
def forensics_history():
    from app.seeds.forensics import FORENSICS_HISTORY
    return {"data": FORENSICS_HISTORY, "pagination": {"page": 1, "pageSize": 25, "total": len(FORENSICS_HISTORY), "totalPages": 1}}

@router.get("/forensics/timeline")
def forensics_timeline():
    return {"data": [
        {"timestamp": "2026-03-15T09:00:00Z", "event": "Memory dump acquired from WS-003", "type": "acquisition"},
        {"timestamp": "2026-03-15T09:05:00Z", "event": "Volatility analysis started", "type": "analysis"},
        {"timestamp": "2026-03-15T09:12:00Z", "event": "Mimikatz artefacts found in memory", "type": "finding"},
        {"timestamp": "2026-03-15T09:15:00Z", "event": "Analysis complete", "type": "complete"},
    ]}

@router.get("/forensics/artifacts")
def forensics_artifacts():
    return {"data": [
        {"id": "ART-001", "name": "lsass.dmp", "type": "Memory", "size": "45MB", "hash": "a3f5e2c1d8b74f6a9e0c1b2d3e4f5678", "status": "analysed"},
        {"id": "ART-002", "name": "powershell_history.txt", "type": "Log", "size": "12KB", "hash": "b4e6d3c2a1f8e7d6c5b4a3f2e1d0c9b8", "status": "analysed"},
    ]}

@router.get("/forensics/detections")
def forensics_detections():
    return {"data": [
        {"id": "DET-001", "rule": "Mimikatz LSASS Access", "severity": "critical", "confidence": 97, "technique": "T1003"},
        {"id": "DET-002", "rule": "Encoded PowerShell Command", "severity": "high", "confidence": 84, "technique": "T1059.001"},
    ]}

@router.get("/forensics/custody")
def forensics_custody():
    return {"data": [
        {"action": "Acquired", "by": "user-001", "timestamp": "2026-03-15T09:00:00Z", "hash": "a3f5e2..."},
        {"action": "Analysed", "by": "user-003", "timestamp": "2026-03-15T09:05:00Z", "hash": "a3f5e2..."},
    ]}

@router.get("/forensics/cases")
def forensics_cases():
    from app.seeds.cases import CASES
    return {"data": CASES}


# ─────────────────────────────────────────────
# FIX 15 — REPORTS SUB-RESOURCES
# ─────────────────────────────────────────────

@router.get("/reports/kpis")
def reports_kpis():
    return {
        "totalAlerts": 20,
        "criticalAlerts": 7,
        "activeIncidents": 3,
        "openCases": 3,
        "resolvedAlerts": 2,
        "iocCount": 15,
        "honeypotTriggers": 6,
        "topThreatActors": [
            {"name": "APT28", "confidence": 85, "ttps": ["T1078", "T1003"]},
            {"name": "Lazarus Group", "confidence": 72, "ttps": ["T1059", "T1486"]},
            {"name": "BlackCat", "confidence": 68, "ttps": ["T1486", "T1490"]},
        ],
        "alertsBySeverity": {
            "critical": 7, "high": 6, "medium": 4, "low": 2, "info": 1
        },
        "incidentsByStatus": {"investigating": 1, "open": 2},
        "casesByStatus": {"in_progress": 2, "open": 1},
    }

@router.get("/reports/history")
def reports_history():
    from app.seeds.reports import REPORTS
    return {"data": REPORTS, "pagination": {"page": 1, "pageSize": 20, "total": len(REPORTS), "totalPages": 1}}

@router.get("/reports/summary")
def reports_summary():
    return {
        "period": "2026-03-01 to 2026-03-22",
        "generated": "2026-03-22T18:00:00Z",
        "totalAlerts": 20,
        "criticalAlerts": 7,
        "activeIncidents": 3,
        "openCases": 3,
    }


# ─────────────────────────────────────────────
# FIX 16 — CASE DETAIL SUB-RESOURCES
# ─────────────────────────────────────────────

@router.get("/cases/{case_id}/evidence")
def case_evidence(case_id: str):
    return {"data": [
        {"id": "EV-001", "name": "network-capture.pcap", "type": "PCAP", "size": "2.4MB", "hash": "d41d8cd98f00b204e9800998ecf8427e", "hashVerified": True, "analyst": "user-001", "ts": "2026-03-05T10:05:00Z"},
        {"id": "EV-002", "name": "mimikatz-screenshot.png", "type": "IMAGE", "size": "340KB", "hash": "a87ff679a2f3e71d9181a67b7542122c", "hashVerified": True, "analyst": "user-003", "ts": "2026-03-05T10:10:00Z"},
    ]}

@router.get("/cases/{case_id}/timeline")
def case_timeline(case_id: str):
    return {"data": [
        {"timestamp": "2026-03-05T10:00:00Z", "type": "status_change", "actorId": "user-001", "detail": "Case opened"},
        {"timestamp": "2026-03-05T10:05:00Z", "type": "comment", "actorId": "user-001", "detail": "Correlated incidents attached. Beginning forensic review."},
        {"timestamp": "2026-03-05T10:10:00Z", "type": "alert_added", "actorId": "user-001", "detail": "Alert AL-1001 linked"},
    ]}

@router.get("/cases/{case_id}/notes")
def case_notes(case_id: str):
    item = next((c for c in get_store("cases") if c["id"] == case_id), None)
    if not item:
        return {"data": []}
    return {"data": item.get("updates", [])}

@router.get("/cases/{case_id}/malware-results")
def case_malware(case_id: str):
    from app.seeds.malwarelab import JOBS
    return {"data": JOBS[:2]}

@router.get("/cases/{case_id}/forensics-results")
def case_forensics(case_id: str):
    from app.seeds.forensics import JOBS
    return {"data": JOBS[:2]}


# ─────────────────────────────────────────────
# FIX 17 — INTRUDER MISSING ENDPOINTS
# ─────────────────────────────────────────────

@router.get("/intruder/blocked")
def intruder_blocked():
    return {"data": [
        {"ip": "185.220.101.45", "reason": "Known TOR exit node", "blockedAt": "2026-03-05T09:00:00Z", "blockedBy": "user-001"},
        {"ip": "45.153.160.2", "reason": "Port scan detected", "blockedAt": "2026-03-05T08:00:00Z", "blockedBy": "user-002"},
        {"ip": "192.168.1.104", "reason": "Brute force attempt", "blockedAt": "2026-03-05T07:00:00Z", "blockedBy": "user-001"},
    ]}

@router.get("/intruder/session-data")
def intruder_session_data():
    return {"data": {
        "commands": [
            {"timestamp": "2026-03-05T09:00:00Z", "command": "whoami", "output": "NT AUTHORITY\\SYSTEM"},
            {"timestamp": "2026-03-05T09:01:00Z", "command": "net user", "output": "Administrator  Guest  user-001"},
            {"timestamp": "2026-03-05T09:02:00Z", "command": "mimikatz.exe", "output": "Credentials dumped"},
        ],
        "network": [
            {"src": "10.0.0.5:4444", "dst": "185.220.101.45:443", "protocol": "TCP", "bytes": 45678},
            {"src": "10.0.0.5:4445", "dst": "185.220.101.45:80", "protocol": "TCP", "bytes": 12345},
        ],
        "files": [
            {"path": "C:\\Windows\\Temp\\mimikatz.exe", "action": "create", "user": "SYSTEM", "timestamp": "2026-03-05T09:01:00Z"},
            {"path": "C:\\Users\\Administrator\\creds.txt", "action": "create", "user": "SYSTEM", "timestamp": "2026-03-05T09:02:00Z"},
        ],
    }}


# ─────────────────────────────────────────────
# FIX 18 — IDENTITY CLEARANCE ENDPOINT
# ─────────────────────────────────────────────

@router.patch("/identity/users/{user_id}/clearance")
def update_user_clearance(user_id: str, body: dict):
    for u in get_store("users"):
        if u["id"] == user_id:
            u["role"] = body.get("clearance", u["role"])
            return u
    raise HTTPException(404, "User not found")


# ─────────────────────────────────────────────
# FIX 19 — MISSING IOC ENDPOINTS
# ─────────────────────────────────────────────

@router.get("/intel/iocs/{ioc_id}")
def get_ioc(ioc_id: str):
    item = next((i for i in get_store("iocs") if i["id"] == ioc_id), None)
    if not item:
        raise HTTPException(404, "IOC not found")
    return item

@router.post("/intel/iocs/{ioc_id}/tags")
def add_ioc_tag(ioc_id: str, body: dict):
    for i in get_store("iocs"):
        if i["id"] == ioc_id:
            i.setdefault("tags", []).append(body.get("tag"))
            return i
    raise HTTPException(404, "IOC not found")


# ─────────────────────────────────────────────
# FIX 20 — INCIDENT DETAIL SUB-RESOURCES
# ─────────────────────────────────────────────

@router.get("/incidents/{incident_id}/assets")
def incident_assets(incident_id: str):
    from app.seeds.assets import ASSETS
    return {"data": ASSETS[:2]}

@router.get("/incidents/{incident_id}/evidence")
def incident_evidence(incident_id: str):
    return {"data": [
        {"id": "EV-001", "name": "network-capture.pcap", "type": "PCAP", "size": "2.4MB", "analyst": "user-001", "ts": "2026-03-05T10:05:00Z"},
    ]}

@router.get("/incidents/{incident_id}/notes")
def incident_notes(incident_id: str):
    return {"data": [
        {"id": "NOTE-001", "content": "Opened case. Correlated incidents attached.", "authorId": "user-001", "createdAt": "2026-03-05T10:05:00Z"},
    ]}

@router.get("/incidents/{incident_id}/tasks")
def incident_tasks(incident_id: str):
    return {"data": [
        {"id": "TASK-001", "title": "Isolate affected hosts", "status": "done", "assignedTo": "user-003"},
        {"id": "TASK-002", "title": "Reset all credentials", "status": "in_progress", "assignedTo": "user-001"},
        {"id": "TASK-003", "title": "Submit forensic report", "status": "todo", "assignedTo": None},
    ]}

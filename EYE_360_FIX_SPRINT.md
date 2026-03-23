# EYE — 360° AUDIT FIX SPRINT
**Status:** PENDING
**Source:** EYE_360_AUDIT.md
**Rules:** Fix ONLY what is listed. Do not change layouts, component structure, or add features.
**Order:** P0 first (broken now), then P1 (hardcoded), then P2 (missing endpoints), then P3 (architecture)

---

# P0 — PATH MISMATCHES (fix these first — pages broken right now)

## Fix 1 — deceptionService.ts

File: `src/services/deceptionService.ts`

```
Line 18: /api/v1/deception          → /api/v1/deception/traps
Line 23: /api/v1/deception/{id}     → /api/v1/deception/traps/{id}
Line 43: POST /api/v1/deception     → POST /api/v1/deception/traps
```

## Fix 2 — identityService.ts

File: `src/services/identityService.ts`

```
Line 16: /api/v1/identity           → /api/v1/identity/users
Line 33: /api/v1/identity/{id}/lock → /api/v1/identity/users/{id}/status  body: { status: 'locked' }
Line 49: /api/v1/identity/{id}/lock → /api/v1/identity/users/{id}/status  body: { status: 'locked' }
Line 61: /api/v1/identity/{id}/lock → /api/v1/identity/users/{id}/status  body: { status: 'active' }
Line 73: /api/v1/identity/{id}/clearance → /api/v1/identity/users/{id}/role
```

## Fix 3 — DRP path in Dashboard + ThreatIntel + dashboardService

Files:
- `src/pages/Dashboard.tsx` line 50
- `src/pages/ThreatIntel.tsx` lines 855, 908
- `src/services/dashboardService.ts` line 23

```
/api/v1/threat-intel/drp  →  /api/v1/intel/drp
```

## Fix 4 — threatIntelService.ts IOC paths

File: `src/services/threatIntelService.ts`

```
Line 15: GET /api/v1/intel          → GET /api/v1/intel/iocs
Line 67: POST /api/v1/intel         → POST /api/v1/intel/iocs
```

Add missing endpoints to the service:
```typescript
getById: async (id: string) => {
  return apiFetch('threat-intel', `/api/v1/intel/iocs/${id}`);
},
addTag: async (id: string, tag: string) => {
  return apiFetch('threat-intel', `/api/v1/intel/iocs/${id}/tags`, {
    method: 'POST',
    body: JSON.stringify({ tag }),
  });
},
```

## Fix 5 — caseService.ts update path

File: `src/services/caseService.ts`

```
Line 56: POST /api/v1/cases/{id}/updates  →  POST /api/v1/cases/{id}/notes
```

## Fix 6 — nerdService.ts path

File: `src/services/nerdService.ts`

```
Line 24: /api/v1/nerd/{ip}  →  /api/v1/nerd/ip/{ip}
```

---

# P1 — WIRE HARDCODED PAGES TO BACKEND

## Fix 7 — Wire Login.tsx to real backend auth

File: `src/pages/Login.tsx`

Remove the `setTimeout` mock auth (lines 24–37).

Replace with real API call:
```typescript
const handleLogin = async (email: string, password: string) => {
  setLoading(true);
  setError('');
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Invalid credentials');
    }

    const data = await res.json();

    if (data.mfaRequired) {
      // Store mfa token and show MFA screen
      localStorage.setItem('eye_mfa_token', data.mfaToken);
      setShowMFA(true);
      return;
    }

    // No MFA — store JWT and navigate
    localStorage.setItem('eye_jwt', data.token);
    navigate('/dashboard');
  } catch (err: any) {
    setError(err.message || 'Login failed');
  } finally {
    setLoading(false);
  }
};
```

Import `API_BASE_URL` from `../utils/mockConfig`.

## Fix 8 — Wire Assets.tsx to backend

File: `src/pages/Assets.tsx`

Remove `ASSETS_DATA` constant (lines 45–53).

Add at top of component:
```typescript
import { apiFetch } from '../utils/mockConfig';

const [assets, setAssets] = useState([]);
const [loading, setLoading] = useState(true);

useEffect(() => {
  apiFetch('assets', '/api/v1/assets')
    .then((r: any) => setAssets(r.data || []))
    .catch(() => setAssets([]))
    .finally(() => setLoading(false));

  const handler = () => {
    apiFetch('assets', '/api/v1/assets')
      .then((r: any) => setAssets(r.data || []))
      .catch(() => setAssets([]));
  };
  window.addEventListener('eye_mock_config_changed', handler);
  return () => window.removeEventListener('eye_mock_config_changed', handler);
}, []);
```

Replace all references to `ASSETS_DATA` with `assets`.

## Fix 9 — Wire AssetDetail.tsx to backend

File: `src/pages/AssetDetail.tsx`

Remove `MOCK_ASSETS` constant (lines 12–45).

```typescript
const { id } = useParams();
const [asset, setAsset] = useState(null);

useEffect(() => {
  if (!id) return;
  apiFetch('assets', `/api/v1/assets/${id}`)
    .then(setAsset)
    .catch(() => setAsset(null));
}, [id]);
```

## Fix 10 — Wire MalwareLab.tsx to backend

File: `src/pages/MalwareLab.tsx`

Remove hardcoded constants: `SANDBOX_NETWORK`, `MOCK_FS`, `MOCK_REG`, `MOCK_DNS`, `MOCK_IOCS`, `MOCK_YARA`, `MOCK_HISTORY` (lines 22–99).

Replace history with API call:
```typescript
const [history, setHistory] = useState([]);

useEffect(() => {
  apiFetch('malwarelab', '/api/v1/malwarelab/jobs')
    .then((r: any) => setHistory(r.data || []))
    .catch(() => setHistory([]));

  const handler = () => {
    apiFetch('malwarelab', '/api/v1/malwarelab/jobs')
      .then((r: any) => setHistory(r.data || []))
      .catch(() => setHistory([]));
  };
  window.addEventListener('eye_mock_config_changed', handler);
  return () => window.removeEventListener('eye_mock_config_changed', handler);
}, []);
```

For the sandbox detail panels (network, files, registry, DNS, IOCs, YARA) — when no job is selected, show empty arrays. When a job is selected from history, populate from job data.

## Fix 11 — Wire Calendar.tsx to backend

File: `src/pages/Calendar.tsx`

Remove `buildEvents()` function and hardcoded event generation.

```typescript
const [events, setEvents] = useState([]);

useEffect(() => {
  apiFetch('calendar', '/api/v1/calendar/events')
    .then((r: any) => setEvents(Array.isArray(r) ? r : r.data || []))
    .catch(() => setEvents([]));

  const handler = () => {
    apiFetch('calendar', '/api/v1/calendar/events')
      .then((r: any) => setEvents(Array.isArray(r) ? r : r.data || []))
      .catch(() => setEvents([]));
  };
  window.addEventListener('eye_mock_config_changed', handler);
  return () => window.removeEventListener('eye_mock_config_changed', handler);
}, []);
```

## Fix 12 — Wire Files.tsx to backend

File: `src/pages/Files.tsx`

Remove hardcoded `CATEGORIES` constant with embedded file arrays.

```typescript
const [files, setFiles] = useState([]);

useEffect(() => {
  apiFetch('files', '/api/v1/files')
    .then((r: any) => setFiles(r.data || []))
    .catch(() => setFiles([]));

  const handler = () => {
    apiFetch('files', '/api/v1/files')
      .then((r: any) => setFiles(r.data || []))
      .catch(() => setFiles([]));
  };
  window.addEventListener('eye_mock_config_changed', handler);
  return () => window.removeEventListener('eye_mock_config_changed', handler);
}, []);
```

## Fix 13 — Wire Messages.tsx to backend

File: `src/pages/Messages.tsx`

Remove `useMessagesCalendar` store import and replace with API calls:

```typescript
const [conversations, setConversations] = useState([]);
const [messages, setMessages] = useState([]);
const [activeConvId, setActiveConvId] = useState(null);

useEffect(() => {
  apiFetch('collaboration', '/api/v1/collaboration/conversations')
    .then((r: any) => {
      const convs = Array.isArray(r) ? r : r.data || [];
      setConversations(convs);
      if (convs.length > 0) setActiveConvId(convs[0].id);
    })
    .catch(() => setConversations([]));
}, []);

useEffect(() => {
  if (!activeConvId) return;
  apiFetch('collaboration', `/api/v1/collaboration/messages/${activeConvId}`)
    .then((r: any) => setMessages(Array.isArray(r) ? r : r.data || []))
    .catch(() => setMessages([]));
}, [activeConvId]);

const sendMessage = async (content: string) => {
  await apiFetch('collaboration', '/api/v1/collaboration/messages', {
    method: 'POST',
    body: JSON.stringify({ conversationId: activeConvId, content, type: 'analyst' }),
  });
  // Reload messages
  apiFetch('collaboration', `/api/v1/collaboration/messages/${activeConvId}`)
    .then((r: any) => setMessages(Array.isArray(r) ? r : r.data || []))
    .catch(() => {});
};
```

---

# P2 — ADD MISSING BACKEND ENDPOINTS

File: `backend/app/mock/router.py`

Add these endpoints at the end of the file:

## Fix 14 — ForensicsLab sub-resources

```python
@router.get("/forensics/history")
def forensics_history():
    from app.seeds.forensics import JOBS
    return {"data": JOBS, "pagination": {"page": 1, "pageSize": 25, "total": len(JOBS), "totalPages": 1}}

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
```

## Fix 15 — Reports sub-resources

```python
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
```

## Fix 16 — CaseDetail sub-resources

```python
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

@router.get("/cases/{case_id}/malware-results")
def case_malware(case_id: str):
    from app.seeds.malwarelab import JOBS
    return {"data": JOBS[:2]}

@router.get("/cases/{case_id}/forensics-results")
def case_forensics(case_id: str):
    from app.seeds.forensics import JOBS
    return {"data": JOBS[:2]}
```

## Fix 17 — Intruder missing endpoints

```python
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
```

## Fix 18 — Add clearance endpoint for identity

```python
@router.patch("/identity/users/{user_id}/clearance")
def update_user_clearance(user_id: str, body: dict):
    for u in get_store("users"):
        if u["id"] == user_id:
            u["role"] = body.get("clearance", u["role"])
            return u
    raise HTTPException(404, "User not found")
```

## Fix 19 — Add missing IOC endpoints

```python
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
```

---

# P3 — ARCHITECTURE FIXES

## Fix 20 — Wire IncidentDetail.tsx to backend

File: `src/pages/IncidentDetail.tsx`

Remove `MOCK_INCIDENTS` array (lines 14–50).

```typescript
const { id } = useParams();
const [incident, setIncident] = useState(null);
const [assets, setAssets] = useState([]);
const [evidence, setEvidence] = useState([]);
const [notes, setNotes] = useState([]);
const [tasks, setTasks] = useState([]);

useEffect(() => {
  if (!id) return;
  apiFetch('incidents', `/api/v1/incidents/${id}`).then(setIncident).catch(() => setIncident(null));
  apiFetch('incidents', `/api/v1/incidents/${id}/assets`).then((r: any) => setAssets(r.data || [])).catch(() => setAssets([]));
  apiFetch('incidents', `/api/v1/incidents/${id}/evidence`).then((r: any) => setEvidence(r.data || [])).catch(() => setEvidence([]));
  apiFetch('incidents', `/api/v1/incidents/${id}/notes`).then((r: any) => setNotes(r.data || [])).catch(() => setNotes([]));
  apiFetch('incidents', `/api/v1/incidents/${id}/tasks`).then((r: any) => setTasks(r.data || [])).catch(() => setTasks([]));
}, [id]);
```

Add these missing endpoints to backend mock router:

```python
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
```

## Fix 21 — Fix Incidents.tsx CreateIncidentModal to call backend

File: `src/pages/Incidents.tsx`

In `CreateIncidentModal` submit handler (lines 35–54):

```typescript
// Replace local object creation with:
const handleCreateIncident = async (form: any) => {
  try {
    const newInc = await apiFetch('incidents', '/api/v1/incidents', {
      method: 'POST',
      body: JSON.stringify({
        title: form.title,
        severity: form.severity,
        description: form.description,
        alertIds: form.alertIds || [],
        assignedTo: form.assignedTo || null,
      }),
    });
    onCreated(newInc);
    onClose();
  } catch (err) {
    toast.error('Failed to create incident');
  }
};
```

## Fix 22 — Fix intruderService.ts wrong paths

File: `src/services/intruderService.ts`

```
/api/v1/sessions              →  /api/v1/intruder/sessions
/api/v1/sessions/{id}         →  /api/v1/intruder/sessions/{id}
/api/v1/sessions/{id}/terminate → /api/v1/intruder/sessions/{id}/kill
```

---

# FINAL VERIFICATION

After all fixes, run in backend terminal:
```bash
curl http://localhost:8000/api/v1/deception/traps
curl http://localhost:8000/api/v1/identity/users
curl http://localhost:8000/api/v1/intel/iocs
curl http://localhost:8000/api/v1/reports/kpis
curl http://localhost:8000/api/v1/forensics/history
```
All must return data, not 404.

Run in frontend:
```bash
npx tsc --noEmit
```
Must return zero errors.

Manual check — with MOCK ON, every page must show data:
- [ ] Dashboard — threat score, incidents, sensor health, DRP widget
- [ ] Alerts — 20 alerts
- [ ] Incidents — 3 incidents
- [ ] Cases — 3 cases
- [ ] Intruder Live — 12 sessions
- [ ] Threat Intel — 15 IOCs, DRP signals, threat actors, CVEs
- [ ] Assets — 7 assets
- [ ] Deception — 8 traps
- [ ] Identity — 8 users
- [ ] MalwareLab — analysis history
- [ ] Forensics — investigation history
- [ ] Reports — KPIs + charts
- [ ] Audit Log — 15 entries
- [ ] Files — file list
- [ ] Calendar — 4 events
- [ ] Messages — conversations

With MOCK OFF (LIVE):
- [ ] Every page shows clean empty state or "No live data" message
- [ ] No old hardcoded data shows anywhere

---
**360° AUDIT FIX SPRINT COMPLETE**

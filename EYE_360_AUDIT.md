# EYE — 360° AUDIT REPORT
**Date:** 2026-03-22
**Auditor:** Claude Code

---

## 1. FRONTEND STATUS

### Dashboard.tsx
- **Data source:** dashboardService → apiFetch + direct apiFetch for DRP widget
- **Endpoints called:**
  - `GET /api/v1/dashboard/summary`
  - `GET /api/v1/dashboard/timeline` (via dashboardService.getTimeline — called in service but not in page)
  - `GET /api/v1/integrations/status` (via dashboardService.getToolStatus — called in service, not wired in page)
  - `GET /api/v1/threat-intel/top-threats` (via dashboardService.getTopThreats — not wired in page)
  - `GET /api/v1/threat-intel/drp` (direct apiFetch in DRPWidget, line 50)
  - `GET /api/v1/nerd/{ip}` (via nerdService.scanOrganisationIPs)
- **Mock data remaining:** Network Monitor widget uses hardcoded `generateTrafficData()` (lines 125–137). Packet/anomaly/connection count stats are hardcoded strings (lines 181–184). `topThreats` is pulled from `data?.topThreats` but the dashboard summary seed must include this field.
- **Mock toggle listener:** YES — `window.addEventListener('eye_mock_config_changed', handler)` at line 348 and in DRPWidget at line 58
- **Status:** ⚠️ PARTIAL — DRP widget calls `/api/v1/threat-intel/drp` but backend route is `/api/v1/intel/drp`. NetworkMonitor stats are hardcoded. `dashboardService.getTimeline`, `getToolStatus`, `getTopThreats` are defined in service but not called by the page.

---

### Alerts.tsx
- **Data source:** alertService → apiFetch
- **Endpoints called:**
  - `GET /api/v1/alerts` (with query params)
  - `GET /api/v1/alerts/sources`
  - `GET /api/v1/alerts/{id}/status` PATCH
  - `POST /api/v1/alerts` (bulk via alertService; also bulk action via `apiFetch` in page)
  - `GET /api/v1/deception/summary` (DeceptionSection component, line 65)
- **Mock data remaining:** None — all loaded from API.
- **Mock toggle listener:** YES — line 183
- **Status:** ✅ WIRED — All alert endpoints exist in backend. DeceptionSection also wired to existing `/deception/summary` endpoint.

---

### Incidents.tsx
- **Data source:** incidentService → apiFetch
- **Endpoints called:**
  - `GET /api/v1/incidents` (with filters)
  - `POST /api/v1/incidents` (CreateIncidentModal — note: modal builds a local `newInc` object and calls `onCreated` directly, does NOT call `incidentService.create`. No API POST is fired for the Create Incident modal)
  - `PATCH /api/v1/incidents/{id}/status`
  - `PATCH /api/v1/incidents/{id}/assign`
- **Mock data remaining:** CreateIncidentModal at line 35–54 constructs the incident locally with `Date.now()` id — does not POST to backend.
- **Mock toggle listener:** YES — MockToggle present; page uses service so toggle affects API_BASE_URL
- **Status:** ⚠️ PARTIAL — Create Incident modal does not call the backend; it only fires `onCreated` with a locally constructed object. The list/status/assign flows are wired.

---

### IncidentDetail.tsx
- **Data source:** HARDCODED — `MOCK_INCIDENTS` array (lines 14–50)
- **Endpoints called:** None (no apiFetch, no service import)
- **Mock data remaining:** Entire page is hardcoded mock data — 5 incidents, timeline, notes, evidence
- **Mock toggle listener:** NO — MockToggle not present, no event listener
- **Status:** 🔴 HARDCODED — Completely disconnected from backend. No service calls.

---

### Cases.tsx
- **Data source:** caseService → apiFetch; plus direct `apiFetch` call to `/api/v1/incidents` for incident selector (line 127)
- **Endpoints called:**
  - `GET /api/v1/cases` (with filters)
  - `POST /api/v1/cases`
  - `PATCH /api/v1/cases/{id}/status`
  - `POST /api/v1/cases/{id}/updates` (note: caseService calls `/cases/{id}/updates` but backend has `/cases/{case_id}/notes`)
  - `GET /api/v1/incidents?pageSize=200` (for incident selector, line 127)
- **Mock data remaining:** None in the list view.
- **Mock toggle listener:** YES — MockToggle present; `eye_mock_config_changed` listener
- **Status:** ⚠️ PARTIAL — `caseService.addUpdate()` POSTs to `/api/v1/cases/{id}/updates` but backend endpoint is `/api/v1/cases/{case_id}/notes`. This will 404 in mock mode.

---

### CaseDetail.tsx
- **Data source:** caseService (getById) + direct apiFetch for sub-resources
- **Endpoints called:**
  - `GET /api/v1/cases/{id}` (via caseService.getById)
  - `GET /api/v1/cases/{id}/evidence` (line 96)
  - `GET /api/v1/cases/{id}/timeline` (line 97)
  - `GET /api/v1/cases/{id}/notes` (line 98)
  - `GET /api/v1/cases/{id}/malware-results` (line 99)
  - `GET /api/v1/cases/{id}/forensics-results` (line 100)
- **Mock data remaining:** Analyst options are hardcoded at line 35
- **Mock toggle listener:** No explicit listener visible; uses `apiFetch` which respects mock headers
- **Status:** ⚠️ PARTIAL — Sub-resource endpoints (`/evidence`, `/timeline`, `/malware-results`, `/forensics-results`) do NOT exist in backend mock router. Only `/notes` exists. These calls will silently return empty state via `apiFetch`'s 404 fallback.

---

### ThreatIntel.tsx
- **Data source:** threatIntelService → apiFetch; direct apiFetch for DRP; nerdService for IP lookups
- **Endpoints called:**
  - `GET /api/v1/intel/iocs` (via threatIntelService.list — note: service calls `/api/v1/intel` not `/api/v1/intel/iocs`)
  - `POST /api/v1/intel` (addIOC via service, line 67)
  - `GET /api/v1/intel/{id}` (getById — no backend endpoint exists)
  - `POST /api/v1/intel/{id}/tags` (addTag — no backend endpoint exists)
  - `GET /api/v1/threat-intel/drp` (direct apiFetch lines 855, 908 — WRONG path, backend is `/api/v1/intel/drp`)
  - `GET /api/v1/intel/threat-actors`
  - `GET /api/v1/intel/cves`
  - `GET /api/v1/nerd/{ip}` (via nerdService.checkIP)
- **Mock data remaining:** None.
- **Mock toggle listener:** YES — line 863
- **Status:** ⚠️ PARTIAL — Three path mismatches: (1) `/api/v1/threat-intel/drp` vs correct `/api/v1/intel/drp`; (2) `/api/v1/intel/{id}` not in backend; (3) `/api/v1/intel/{id}/tags` not in backend. Service also calls `/api/v1/intel` (list) but backend has `/api/v1/intel/iocs`.

---

### Deception.tsx
- **Data source:** deceptionService → apiFetch
- **Endpoints called:**
  - `GET /api/v1/deception` (deceptionService.list — backend has `/deception/traps`, not `/deception`)
  - `GET /api/v1/deception/{id}` (deceptionService.getById — backend has `/deception/traps/{trap_id}`)
  - `POST /api/v1/deception` (deceptionService.deploy — backend has `POST /deception/traps`)
  - `GET /api/v1/deception/summary` (called from Alerts.tsx DeceptionSection)
- **Mock data remaining:** DeceptionMap uses hardcoded `realAssets` positions (lines 52–57)
- **Mock toggle listener:** YES — MockToggle present
- **Status:** ❌ BROKEN — All deceptionService paths are mismatched. Service uses `/api/v1/deception`, `/api/v1/deception/{id}` but backend uses `/deception/traps`, `/deception/traps/{trap_id}`. Every list/get/create call will fail or return empty.

---

### Identity.tsx
- **Data source:** identityService → apiFetch
- **Endpoints called:**
  - `GET /api/v1/identity` (identityService.list — backend has `/identity/users`)
  - `PATCH /api/v1/identity/{id}/lock` (toggleLock, lockUser, unlockUser — backend has `/identity/users/{user_id}/status`)
  - `PATCH /api/v1/identity/{id}/clearance` (setUserClearance — no backend endpoint exists)
- **Mock data remaining:** `generateAccessId()` and `generateTempPassword()` are local helpers (lines 55–64), not API-sourced
- **Mock toggle listener:** YES — MockToggle present
- **Status:** ❌ BROKEN — Service paths are all mismatched. `/api/v1/identity` → backend is `/api/v1/identity/users`. `/api/v1/identity/{id}/lock` → backend is `/api/v1/identity/users/{user_id}/status`. No endpoint exists for `/clearance`.

---

### IntruderLive.tsx
- **Data source:** direct apiFetch (bypasses intruderService)
- **Endpoints called:**
  - `GET /api/v1/intruder/sessions` (line 399 — backend has this)
  - `GET /api/v1/intruder/blocked` (line 400 — NOT in backend mock router)
  - `GET /api/v1/intruder/session-data` (line 401 — NOT in backend mock router)
  - `POST /api/v1/intruder/sessions/{id}/kill` (handleKill — backend has this)
  - Note: intruderService.ts calls `/api/v1/sessions` (not `/api/v1/intruder/sessions`) and `/api/v1/sessions/{id}/terminate` but the page bypasses intruderService entirely
- **Mock data remaining:** AttackMap uses hardcoded `ENDPOINTS_MAP` positions. Command/network/file detail panels show empty state when `session-data` endpoint missing.
- **Mock toggle listener:** YES — line 416
- **Status:** ⚠️ PARTIAL — Sessions list and kill work. Blocked IPs and session detail data endpoints missing. intruderService has wrong paths (`/api/v1/sessions` instead of `/api/v1/intruder/sessions`) but the page doesn't use intruderService.

---

### Assets.tsx
- **Data source:** HARDCODED — `ASSETS_DATA` constant array (lines 45–53)
- **Endpoints called:** None (no apiFetch, no service import for asset data)
- **Mock data remaining:** Entire asset list is hardcoded mock data
- **Mock toggle listener:** YES — MockToggle present, but no data fetching is triggered by it
- **Status:** 🔴 HARDCODED — Page has `assetService` available in backend but does not use it. All data is local constants.

---

### AssetDetail.tsx
- **Data source:** HARDCODED — `MOCK_ASSETS` array (lines 12–45)
- **Endpoints called:** None
- **Mock data remaining:** All asset details hardcoded
- **Mock toggle listener:** NO — MockToggle not present
- **Status:** 🔴 HARDCODED

---

### Servers.tsx
- **Data source:** serverService → apiFetch
- **Endpoints called:**
  - `GET /api/v1/servers` (with filters)
  - `GET /api/v1/servers/{id}`
- **Mock data remaining:** CPU/memory chart data (`CPU_MEM_DATA`, lines 73–80) is hardcoded mock. Chart data for specific server metrics also hardcoded.
- **Mock toggle listener:** YES — MockToggle present
- **Status:** ⚠️ PARTIAL — Server list is properly wired. Chart/metrics data is hardcoded.

---

### MalwareLab.tsx
- **Data source:** HARDCODED — multiple const arrays: `SANDBOX_NETWORK`, `MOCK_FS`, `MOCK_REG`, `MOCK_DNS`, `MOCK_IOCS`, `MOCK_YARA`, `MOCK_HISTORY` (lines 22–99+)
- **Endpoints called:** `auditService.emit()` for audit log only (no data-fetch API calls for malware jobs)
- **Mock data remaining:** All analysis data is hardcoded
- **Mock toggle listener:** YES — MockToggle present but doesn't affect data
- **Status:** 🔴 HARDCODED — Backend has `/api/v1/malwarelab/jobs` with seed data, but page never calls it.

---

### ForensicsLab.tsx
- **Data source:** Mixed — some hardcoded const arrays, some direct apiFetch calls that will return empty
- **Endpoints called:**
  - `GET /api/v1/forensics/timeline` (line 169 — NOT in backend router)
  - `GET /api/v1/forensics/artifacts` (line 170 — NOT in backend router)
  - `GET /api/v1/forensics/detections` (line 171 — NOT in backend router)
  - `GET /api/v1/forensics/custody` (line 172 — NOT in backend router)
  - `GET /api/v1/forensics/history` (line 173 — NOT in backend router)
  - `GET /api/v1/forensics/cases` (line 174 — NOT in backend router)
- **Mock data remaining:** `MOCK_TIMELINE`, `MOCK_ARTIFACTS`, `MOCK_DETECTIONS`, `MOCK_CUSTODY`, `MOCK_HISTORY` (lines 22–99) serve as fallback when API returns empty
- **Mock toggle listener:** YES — line in load effect
- **Status:** ❌ BROKEN — All forensics sub-resource endpoints missing from backend. Backend only has `GET /forensics` and `POST /forensics` (job list). Page calls 6 non-existent endpoints; will always fall back to hardcoded mock data.

---

### Reports.tsx
- **Data source:** direct apiFetch + reportService
- **Endpoints called:**
  - `GET /api/v1/reports/summary` (line 94 — NOT in backend router)
  - `POST /api/v1/reports` (via reportService.queueReport)
  - `GET /api/v1/reports` (via reportService.getQueue)
  - `GET /api/v1/reports/kpis` (via reportService.getKPIs — NOT in backend router)
  - `GET /api/v1/reports/history` (via reportService.getHistory — NOT in backend router)
- **Mock data remaining:** `EMPTY_DATA` used as fallback; pie chart/bar chart renders from empty arrays
- **Mock toggle listener:** YES — line 105
- **Status:** ❌ BROKEN — `/api/v1/reports/summary`, `/api/v1/reports/kpis`, `/api/v1/reports/history` not in backend. Only `GET /reports` (paginated list) and `POST /reports` exist. Reports page will always show empty charts.

---

### AuditLogs.tsx
- **Data source:** auditService → apiFetch
- **Endpoints called:**
  - `GET /api/v1/audit` (with filters)
  - `POST /api/v1/audit` (via auditService.emit)
- **Mock data remaining:** `ACTION_OPTIONS` and `ACTOR_OPTIONS` are hardcoded filter lists (lines 19–37) but these are UI elements, not data fetching
- **Mock toggle listener:** YES — MockToggle present
- **Status:** ✅ WIRED

---

### Messages.tsx
- **Data source:** `useMessagesCalendar` hook → in-memory store (`/mocks/messages-calendar-store`)
- **Endpoints called:** None (no apiFetch)
- **Mock data remaining:** Entire messages/conversations store is in-memory mock (`/mocks/messages-calendar-store`)
- **Mock toggle listener:** YES — MockToggle present (cosmetic only, data not re-fetched)
- **Status:** 🔴 HARDCODED — Uses local Zustand/hook store, never calls backend collaboration endpoints

---

### Calendar.tsx
- **Data source:** HARDCODED — `buildEvents()` function generates events from hardcoded logic (lines 28–99+)
- **Endpoints called:** None
- **Mock data remaining:** All calendar events are generated locally
- **Mock toggle listener:** YES — MockToggle present (cosmetic only)
- **Status:** 🔴 HARDCODED — Backend has `/api/v1/calendar/events` endpoints but page never calls them

---

### Files.tsx
- **Data source:** HARDCODED — `CATEGORIES` constant with embedded `FileEntry` arrays (lines 25–99+); exports from `exportedFilesStore` added dynamically
- **Endpoints called:** None (no apiFetch for file listing)
- **Mock data remaining:** All file categories/entries hardcoded
- **Mock toggle listener:** YES — MockToggle present (cosmetic only)
- **Status:** 🔴 HARDCODED — Backend has `GET /api/v1/files` but page never calls it

---

### Login.tsx
- **Data source:** HARDCODED mock auth — `setTimeout` with hardcoded credential check (lines 26–37)
- **Endpoints called:** None — comment on line 25 says "replace with real API call to POST /api/v1/auth/login"
- **Mock data remaining:** Entire auth is mocked locally
- **Mock toggle listener:** NO — not applicable on login page
- **Status:** 🔴 HARDCODED — Real backend auth router (`POST /api/v1/auth/login`) exists but Login.tsx does not call it

---

### SetupWizard.tsx
- **Data source:** orgConfigService → localStorage
- **Endpoints called:** None (saves to localStorage only)
- **Mock data remaining:** OrgConfig saved locally
- **Mock toggle listener:** NO — not applicable
- **Status:** ⚠️ PARTIAL — Functional but config is local only; no backend persistence

---

---

## 2. BACKEND STATUS

### Available Routers/Files
- `backend/app/auth/router.py` — Real auth with DB + Redis
- `backend/app/users/router.py` — Real users (GET /me only)
- `backend/app/mock/router.py` — All mock data endpoints (prefix: `/api/v1`)
- `backend/app/mock/service.py` — In-memory store manager
- `backend/app/seeds/` — 18 seed data files

### Endpoint Inventory

| Method | Path | File | Has Seed Data? |
|--------|------|------|----------------|
| POST | /api/v1/auth/login | auth/router.py | No (real DB) |
| POST | /api/v1/auth/mfa/verify | auth/router.py | No (real DB) |
| POST | /api/v1/auth/mfa/setup | auth/router.py | No (real DB) |
| POST | /api/v1/auth/mfa/confirm | auth/router.py | No (real DB) |
| POST | /api/v1/auth/mfa/disable | auth/router.py | No (real DB) |
| POST | /api/v1/auth/refresh | auth/router.py | No (real DB) |
| POST | /api/v1/auth/logout | auth/router.py | No (real DB) |
| GET | /api/v1/auth/me | auth/router.py | No (real DB) |
| GET | /api/v1/users/me | users/router.py | No (real DB) |
| GET | /api/v1/dashboard/summary | mock/router.py | YES — seeds/dashboard.py |
| GET | /api/v1/dashboard/timeline | mock/router.py | YES — seeds/dashboard.py |
| GET | /api/v1/integrations/status | mock/router.py | YES — seeds/dashboard.py |
| GET | /api/v1/threat-intel/top-threats | mock/router.py | YES — seeds/dashboard.py |
| GET | /api/v1/alerts | mock/router.py | YES — seeds/alerts.py |
| GET | /api/v1/alerts/sources | mock/router.py | YES — seeds/alerts.py |
| GET | /api/v1/alerts/{alert_id} | mock/router.py | YES |
| POST | /api/v1/alerts | mock/router.py | YES |
| PATCH | /api/v1/alerts/{alert_id}/status | mock/router.py | YES |
| POST | /api/v1/alerts/bulk | mock/router.py | YES |
| GET | /api/v1/incidents | mock/router.py | YES — seeds/incidents.py |
| GET | /api/v1/incidents/{incident_id} | mock/router.py | YES |
| POST | /api/v1/incidents | mock/router.py | YES |
| PATCH | /api/v1/incidents/{incident_id}/status | mock/router.py | YES |
| PATCH | /api/v1/incidents/{incident_id}/assign | mock/router.py | YES |
| GET | /api/v1/cases | mock/router.py | YES — seeds/cases.py |
| GET | /api/v1/cases/{case_id} | mock/router.py | YES |
| POST | /api/v1/cases | mock/router.py | YES |
| PATCH | /api/v1/cases/{case_id}/status | mock/router.py | YES |
| POST | /api/v1/cases/{case_id}/notes | mock/router.py | YES |
| GET | /api/v1/identity/users | mock/router.py | YES — seeds/users.py |
| GET | /api/v1/identity/users/{user_id} | mock/router.py | YES |
| PATCH | /api/v1/identity/users/{user_id}/status | mock/router.py | YES |
| PATCH | /api/v1/identity/users/{user_id}/role | mock/router.py | YES |
| GET | /api/v1/assets | mock/router.py | YES — seeds/assets.py |
| GET | /api/v1/assets/{asset_id} | mock/router.py | YES |
| GET | /api/v1/servers | mock/router.py | YES — seeds/servers.py |
| GET | /api/v1/servers/{server_id} | mock/router.py | YES |
| GET | /api/v1/deception/traps | mock/router.py | YES — seeds/deception.py |
| GET | /api/v1/deception/traps/{trap_id} | mock/router.py | YES |
| PATCH | /api/v1/deception/traps/{trap_id}/status | mock/router.py | YES |
| POST | /api/v1/deception/traps | mock/router.py | YES |
| GET | /api/v1/deception/summary | mock/router.py | YES (computed) |
| GET | /api/v1/intruder/sessions | mock/router.py | YES — seeds/intruder.py |
| GET | /api/v1/intruder/sessions/{session_id} | mock/router.py | YES |
| POST | /api/v1/intruder/sessions/{session_id}/kill | mock/router.py | YES |
| GET | /api/v1/intel/iocs | mock/router.py | YES — seeds/threat_intel.py |
| POST | /api/v1/intel/iocs | mock/router.py | YES |
| GET | /api/v1/intel/drp | mock/router.py | YES — seeds/threat_intel.py |
| PATCH | /api/v1/intel/drp/{signal_id} | mock/router.py | YES |
| GET | /api/v1/intel/threat-actors | mock/router.py | YES |
| GET | /api/v1/intel/cves | mock/router.py | YES |
| GET | /api/v1/notifications | mock/router.py | YES — seeds/notifications.py |
| PATCH | /api/v1/notifications/read-all | mock/router.py | YES |
| GET | /api/v1/nerd | mock/router.py | NO (static) |
| GET | /api/v1/nerd/ip/{ip} | mock/router.py | YES — seeds/threat_intel.py |
| POST | /api/v1/nerd/scan | mock/router.py | NO (computed) |
| POST | /api/v1/nerd/whois | mock/router.py | NO (static) |
| POST | /api/v1/nerd/dns | mock/router.py | NO (static) |
| POST | /api/v1/ai/{action} | mock/router.py | NO (hardcoded responses) |
| GET | /api/v1/collaboration/conversations | mock/router.py | YES — seeds/collaboration.py |
| GET | /api/v1/collaboration/messages/{conversation_id} | mock/router.py | YES |
| POST | /api/v1/collaboration/messages | mock/router.py | YES |
| GET | /api/v1/calendar/events | mock/router.py | YES — seeds/calendar.py |
| POST | /api/v1/calendar/events | mock/router.py | YES |
| GET | /api/v1/reports | mock/router.py | YES — seeds/reports.py |
| POST | /api/v1/reports | mock/router.py | YES |
| GET | /api/v1/audit | mock/router.py | YES — seeds/audit.py |
| POST | /api/v1/audit | mock/router.py | YES |
| GET | /api/v1/files | mock/router.py | YES — seeds/files.py |
| GET | /api/v1/malwarelab/jobs | mock/router.py | YES — seeds/malwarelab.py |
| POST | /api/v1/malwarelab/jobs | mock/router.py | YES |
| GET | /api/v1/forensics | mock/router.py | YES — seeds/forensics.py |
| POST | /api/v1/forensics | mock/router.py | YES |
| GET | /health | main.py | NO (static) |
| GET | /api/v1/mock/status | main.py | NO (static) |

### Missing Endpoints (frontend calls but backend lacks)

- `GET /api/v1/threat-intel/drp` — frontend calls this in Dashboard.tsx (line 50) and ThreatIntel.tsx (lines 855, 908). Backend route is `/api/v1/intel/drp` (different prefix).
- `GET /api/v1/intel` (bare) — threatIntelService.ts calls `/api/v1/intel?...` but backend is `/api/v1/intel/iocs`
- `GET /api/v1/intel/{id}` — threatIntelService.getById calls this; not in backend
- `POST /api/v1/intel/{id}/tags` — threatIntelService.addTag calls this; not in backend
- `GET /api/v1/intel` with POST — threatIntelService.addIOC calls `POST /api/v1/intel`; backend is `POST /api/v1/intel/iocs`
- `GET /api/v1/deception` — deceptionService.list calls this; backend is `GET /api/v1/deception/traps`
- `GET /api/v1/deception/{id}` — deceptionService.getById; backend is `/deception/traps/{trap_id}`
- `POST /api/v1/deception` — deceptionService.deploy; backend is `POST /deception/traps`
- `GET /api/v1/identity` — identityService.list; backend is `GET /identity/users`
- `PATCH /api/v1/identity/{id}/lock` — identityService toggleLock/lockUser/unlockUser; backend is `PATCH /identity/users/{user_id}/status`
- `PATCH /api/v1/identity/{id}/clearance` — identityService.setUserClearance; no backend endpoint
- `GET /api/v1/sessions` — intruderService.list calls this (bypassed by page); backend is `/intruder/sessions`
- `POST /api/v1/sessions/{id}/terminate` — intruderService.terminate; backend is `POST /intruder/sessions/{session_id}/kill`
- `GET /api/v1/intruder/blocked` — IntruderLive.tsx line 400; not in backend
- `GET /api/v1/intruder/session-data` — IntruderLive.tsx line 401; not in backend
- `POST /api/v1/cases/{id}/updates` — caseService.addUpdate; backend has `POST /cases/{case_id}/notes`
- `GET /api/v1/cases/{id}/evidence` — CaseDetail.tsx line 96; not in backend
- `GET /api/v1/cases/{id}/timeline` — CaseDetail.tsx line 97; not in backend
- `GET /api/v1/cases/{id}/malware-results` — CaseDetail.tsx line 99; not in backend
- `GET /api/v1/cases/{id}/forensics-results` — CaseDetail.tsx line 100; not in backend
- `GET /api/v1/forensics/timeline` — ForensicsLab.tsx line 169; not in backend
- `GET /api/v1/forensics/artifacts` — ForensicsLab.tsx line 170; not in backend
- `GET /api/v1/forensics/detections` — ForensicsLab.tsx line 171; not in backend
- `GET /api/v1/forensics/custody` — ForensicsLab.tsx line 172; not in backend
- `GET /api/v1/forensics/history` — ForensicsLab.tsx line 173; not in backend
- `GET /api/v1/forensics/cases` — ForensicsLab.tsx line 174; not in backend
- `GET /api/v1/reports/summary` — Reports.tsx line 94; not in backend
- `GET /api/v1/reports/kpis` — reportService.getKPIs; not in backend
- `GET /api/v1/reports/history` — reportService.getHistory; not in backend
- `GET /api/v1/nerd/{ip}` — nerdService calls this path; backend router is `GET /nerd/ip/{ip}` (different sub-path)

---

## 3. EYE-MOCK-ENGINE STATUS

**What it contains:**
The eye-mock-engine is a standalone FastAPI server (port 8001) with full parallel router/data structure mirroring the backend mock router. It covers all 22 feature areas: auth, dashboard, alerts, incidents, cases, intruder, threat_intel, malwarelab, forensics, assets, servers, deception, identity, collaboration, calendar, reports, audit, files, notifications, nerd, ai, org, settings.

**Is it still needed?**
No. The backend (`backend/app/mock/router.py`) has replicated all eye-mock-engine functionality and is wired as the primary API at port 8000. The eye-mock-engine at port 8001 is now superseded. The frontend's `API_BASE_URL` points to port 8000.

**What does backend replace?**
Everything. The backend mock router (`/api/v1/...`) serves the same seed data as the eye-mock-engine did. The eye-mock-engine can be retired unless kept as a standalone offline fallback for demos without the full backend stack.

**Key differences:**
- eye-mock-engine router prefix for collaboration is `/api/v1/conversations`; backend is `/api/v1/collaboration/conversations` — this is a divergence
- eye-mock-engine has `routers/org.py` and `routers/settings.py`; backend mock router has no `/org` or `/settings` endpoints

---

## 4. DATA FLOW CHAINS

### Dashboard
```
Dashboard.tsx → dashboardService.getSummary() → apiFetch('dashboard', '/api/v1/dashboard/summary') → Backend GET /api/v1/dashboard/summary → seeds/dashboard.py SUMMARY
```
Status: ✅ All links intact

```
DRPWidget → apiFetch('dashboard', '/api/v1/threat-intel/drp') → Backend GET ???
```
Status: ❌ BROKEN — Frontend calls `/threat-intel/drp`; backend route is `/intel/drp`

### Alerts
```
Alerts.tsx → alertService.list() → apiFetch('alerts', '/api/v1/alerts') → Backend GET /api/v1/alerts → seeds/alerts.py ALERTS
```
Status: ✅ All links intact

### Incidents
```
Incidents.tsx → incidentService.list() → apiFetch('incidents', '/api/v1/incidents') → Backend GET /api/v1/incidents → seeds/incidents.py INCIDENTS
```
Status: ✅ All links intact

### Cases
```
Cases.tsx → caseService.list() → apiFetch('cases', '/api/v1/cases') → Backend GET /api/v1/cases → seeds/cases.py CASES
```
Status: ✅ All links intact

```
CaseDetail.tsx → caseService.addUpdate() → apiFetch → POST /api/v1/cases/{id}/updates → Backend ???
```
Status: ❌ BROKEN — Backend endpoint is `/cases/{id}/notes`

### Threat Intel (IOCs)
```
ThreatIntel.tsx → threatIntelService.list() → apiFetch → GET /api/v1/intel → Backend ???
```
Status: ❌ BROKEN — Backend route is `/api/v1/intel/iocs`

### Deception
```
Deception.tsx → deceptionService.list() → apiFetch → GET /api/v1/deception → Backend ???
```
Status: ❌ BROKEN — Backend route is `/api/v1/deception/traps`

### Identity
```
Identity.tsx → identityService.list() → apiFetch → GET /api/v1/identity → Backend ???
```
Status: ❌ BROKEN — Backend route is `/api/v1/identity/users`

### Intruder
```
IntruderLive.tsx → apiFetch → GET /api/v1/intruder/sessions → Backend GET /api/v1/intruder/sessions → seeds/intruder.py SESSIONS
```
Status: ✅ Sessions list intact

```
IntruderLive.tsx → apiFetch → GET /api/v1/intruder/blocked → Backend ???
```
Status: ❌ BROKEN — Endpoint does not exist

### Servers
```
Servers.tsx → serverService.list() → apiFetch → GET /api/v1/servers → Backend GET /api/v1/servers → seeds/servers.py SERVERS
```
Status: ✅ All links intact

### Assets
```
Assets.tsx → HARDCODED ASSETS_DATA → no backend call
```
Status: ❌ DISCONNECTED — Backend has seeded assets at `/api/v1/assets` but page never calls it

### Reports
```
Reports.tsx → apiFetch → GET /api/v1/reports/summary → Backend ???
```
Status: ❌ BROKEN — Endpoint does not exist; backend only has `GET /api/v1/reports` (list)

### Forensics
```
ForensicsLab.tsx → apiFetch → GET /api/v1/forensics/timeline → Backend ???
```
Status: ❌ BROKEN — All 6 sub-resource endpoints missing; only `GET /forensics` (job list) exists

### Audit
```
AuditLogs.tsx → auditService.list() → apiFetch → GET /api/v1/audit → Backend GET /api/v1/audit → seeds/audit.py AUDIT_LOGS
```
Status: ✅ All links intact

### Login
```
Login.tsx → hardcoded setTimeout mock → no backend call
```
Status: ❌ DISCONNECTED — Real auth at `POST /api/v1/auth/login` never called

---

## 5. TOGGLE STATUS

- **MockToggle component** (`/components/ui/MockToggle.tsx`): Present and functional. Uses `mockConfig.isEnabled(page)` to read state and `mockConfig.setGlobal(!enabled)` to toggle. Toggle affects ALL pages globally (not per-page), despite accepting a `page` prop.

- **Global sync event:** `eye_mock_config_changed` CustomEvent is dispatched by `mockConfig.set()` in `mockConfig.ts` (line 37). This is the correct mechanism.

- **Per-page listeners:** Present on:
  - Dashboard.tsx (line 348, DRPWidget line 58)
  - Alerts.tsx (line 183)
  - Cases.tsx (present)
  - ThreatIntel.tsx (line 863)
  - ForensicsLab.tsx (in load effect)
  - Reports.tsx (line 105)
  - IntruderLive.tsx (line 416)
  - AuditLogs.tsx (via MockToggle)

  Missing on:
  - IncidentDetail.tsx (no MockToggle, no listener)
  - AssetDetail.tsx (no MockToggle, no listener)
  - Messages.tsx (MockToggle cosmetic only)
  - Calendar.tsx (MockToggle cosmetic only)
  - Files.tsx (MockToggle cosmetic only)
  - MalwareLab.tsx (MockToggle present but data not re-fetched on toggle)

- **Critical issue:** `MockToggle.handleToggle()` calls `mockConfig.setGlobal(!enabled)` which sets ALL pages to the same value. The `page` prop passed to MockToggle is only used to display the current state — toggling always affects globally. This means toggling mock on Dashboard also toggles it for Alerts, Incidents, etc.

- **Styling:** Toggle uses red for MOCK ON (`bg-red-900/60 border-red-500/40 bg-red-400`) and dark grey for LIVE (`bg-zinc-800 border-zinc-700 bg-zinc-600`). Functional and visually correct.

---

## 6. DELETED FILES IMPACT

**Grep results for deleted file patterns:**
- `mock-data`: No matches found — no imports of any deleted mock-data module
- `mockDRPFeeds`: No matches found — no broken references
- `mockToolStatus`: No matches found — no broken references

**Conclusion:** No broken imports from deleted files. Any previously-used mock data modules have been cleanly removed and replaced with API calls (or the pages are simply using hardcoded constants instead).

**Note:** `authService.ts` uses a `MOCK_TOKEN_MAP` with hardcoded JWT strings. This is intentional for demo mode but will need replacement when real JWT auth is wired.

---

## 7. TYPESCRIPT ERRORS

No errors — `npx tsc --noEmit` returned no output (exit 0, zero errors).

---

## 8. MISSING CONNECTIONS

### Frontend calls with no backend endpoint:

1. `GET /api/v1/threat-intel/drp` — called from Dashboard.tsx (line 50) and ThreatIntel.tsx (lines 855, 908). Backend has `/api/v1/intel/drp`.
2. `GET /api/v1/intel` (list IOCs) — threatIntelService.ts line 15. Backend has `/api/v1/intel/iocs`.
3. `GET /api/v1/intel/{id}` — threatIntelService.getById line 20. Not in backend.
4. `POST /api/v1/intel/{id}/tags` — threatIntelService.addTag line 40. Not in backend.
5. `POST /api/v1/intel` (add IOC) — threatIntelService.addIOC line 67. Backend has `POST /api/v1/intel/iocs`.
6. `GET /api/v1/deception` — deceptionService.list line 18. Backend has `/api/v1/deception/traps`.
7. `GET /api/v1/deception/{id}` — deceptionService.getById line 23. Backend has `/api/v1/deception/traps/{trap_id}`.
8. `POST /api/v1/deception` — deceptionService.deploy line 43. Backend has `POST /api/v1/deception/traps`.
9. `GET /api/v1/identity` — identityService.list line 16. Backend has `/api/v1/identity/users`.
10. `PATCH /api/v1/identity/{id}/lock` — identityService lines 33, 49, 61. Backend has `PATCH /api/v1/identity/users/{user_id}/status`.
11. `PATCH /api/v1/identity/{id}/clearance` — identityService line 73. No backend endpoint.
12. `GET /api/v1/sessions` — intruderService.ts line 16 (service not used by page). Backend has `/api/v1/intruder/sessions`.
13. `POST /api/v1/sessions/{id}/terminate` — intruderService.ts line 33. Backend has `POST /api/v1/intruder/sessions/{session_id}/kill`.
14. `GET /api/v1/intruder/blocked` — IntruderLive.tsx line 400. Not in backend.
15. `GET /api/v1/intruder/session-data` — IntruderLive.tsx line 401. Not in backend.
16. `POST /api/v1/cases/{id}/updates` — caseService.addUpdate line 56. Backend has `/cases/{case_id}/notes`.
17. `GET /api/v1/cases/{id}/evidence` — CaseDetail.tsx line 96. Not in backend.
18. `GET /api/v1/cases/{id}/timeline` — CaseDetail.tsx line 97. Not in backend.
19. `GET /api/v1/cases/{id}/malware-results` — CaseDetail.tsx line 99. Not in backend.
20. `GET /api/v1/cases/{id}/forensics-results` — CaseDetail.tsx line 100. Not in backend.
21. `GET /api/v1/forensics/timeline` — ForensicsLab.tsx line 169. Not in backend.
22. `GET /api/v1/forensics/artifacts` — ForensicsLab.tsx line 170. Not in backend.
23. `GET /api/v1/forensics/detections` — ForensicsLab.tsx line 171. Not in backend.
24. `GET /api/v1/forensics/custody` — ForensicsLab.tsx line 172. Not in backend.
25. `GET /api/v1/forensics/history` — ForensicsLab.tsx line 173. Not in backend.
26. `GET /api/v1/forensics/cases` — ForensicsLab.tsx line 174. Not in backend.
27. `GET /api/v1/reports/summary` — Reports.tsx line 94. Not in backend.
28. `GET /api/v1/reports/kpis` — reportService.ts line 63. Not in backend.
29. `GET /api/v1/reports/history` — reportService.ts line 67. Not in backend.
30. `GET /api/v1/nerd/{ip}` — nerdService.ts line 24. Backend route is `GET /api/v1/nerd/ip/{ip}`.

### Backend endpoints with no frontend caller:

1. `GET /api/v1/integrations/status` — dashboardService.getToolStatus() exists but is never called in Dashboard.tsx
2. `GET /api/v1/dashboard/timeline` — dashboardService.getTimeline() exists but is never called in Dashboard.tsx
3. `GET /api/v1/threat-intel/top-threats` — dashboardService.getTopThreats() exists but never called (topThreats comes from summary data instead)
4. `GET /api/v1/assets` — Assets.tsx uses hardcoded data, never calls this
5. `GET /api/v1/assets/{asset_id}` — AssetDetail.tsx uses hardcoded data, never calls this
6. `GET /api/v1/malwarelab/jobs` — MalwareLab.tsx uses hardcoded data, never calls this
7. `POST /api/v1/malwarelab/jobs` — MalwareLab.tsx never calls backend
8. `GET /api/v1/calendar/events` — Calendar.tsx uses hardcoded generation, never calls this
9. `POST /api/v1/calendar/events` — Calendar.tsx never calls backend
10. `GET /api/v1/files` — Files.tsx uses hardcoded CATEGORIES, never calls this
11. `GET /api/v1/collaboration/conversations` — Messages.tsx uses in-memory store, never calls this
12. `GET /api/v1/collaboration/messages/{conversation_id}` — Messages.tsx never calls backend
13. `POST /api/v1/collaboration/messages` — Messages.tsx never calls backend
14. `GET /api/v1/intel/iocs` — frontend calls `/api/v1/intel` (wrong path)
15. `POST /api/v1/intel/iocs` — frontend calls `POST /api/v1/intel` (wrong path)
16. `GET /api/v1/deception/traps` — frontend calls `/api/v1/deception` (wrong path)
17. `POST /api/v1/deception/traps` — frontend calls `POST /api/v1/deception` (wrong path)
18. `GET /api/v1/identity/users` — frontend calls `/api/v1/identity` (wrong path)
19. `PATCH /api/v1/identity/users/{user_id}/status` — frontend calls `/identity/{id}/status` (wrong path)
20. `PATCH /api/v1/identity/users/{user_id}/role` — no frontend caller
21. `POST /api/v1/cases/{case_id}/notes` — frontend calls `/cases/{id}/updates` (wrong path)
22. `GET /api/v1/intruder/sessions/{session_id}` — IntruderLive.tsx never fetches individual session detail
23. `GET /api/v1/forensics` — ForensicsLab.tsx never fetches the jobs list
24. `POST /api/v1/forensics` — ForensicsLab.tsx never creates forensics jobs via API
25. `GET /api/v1/reports/kpis` via `GET /api/v1/reports` (list) — reportService.getQueue calls `/reports` but service also defines getKPIs/getHistory pointing to non-existent paths
26. `PATCH /api/v1/intel/drp/{signal_id}` — ThreatIntel.tsx handles dismiss/escalate locally in state only, never PATCHes backend
27. `GET /api/v1/nerd/ip/{ip}` — nerdService calls `/api/v1/nerd/{ip}` (missing `/ip/` segment)
28. `POST /api/v1/nerd/scan`, `POST /api/v1/nerd/whois`, `POST /api/v1/nerd/dns` — ThreatIntel.tsx NERD tab uses nerdService.checkIP only, does not call scan/whois/dns
29. `POST /api/v1/ai/{action}` — called from various places via llmService but llmService uses its own direct fetch logic in mock mode, bypassing the mock backend's `/ai` endpoint
30. `GET /api/v1/notifications` — no visible notifications page or panel wired to this

---

## 9. PRIORITY FIXES

### P0 — Path Mismatches (pages are broken RIGHT NOW in mock mode)

1. **Fix deceptionService.ts paths** (`/Users/abhinavmac/Downloads/threatsaga/frontend/src/services/deceptionService.ts`):
   - Change `/api/v1/deception` → `/api/v1/deception/traps` (list, line 18)
   - Change `/api/v1/deception/{id}` → `/api/v1/deception/traps/{id}` (getById, line 23)
   - Change `POST /api/v1/deception` → `POST /api/v1/deception/traps` (deploy, line 43)
   **Impact:** Deception page is completely dark — list, detail, and create all 404.

2. **Fix identityService.ts paths** (`/Users/abhinavmac/Downloads/threatsaga/frontend/src/services/identityService.ts`):
   - Change `/api/v1/identity` → `/api/v1/identity/users` (list, line 16)
   - Change `/api/v1/identity/{id}/lock` → `/api/v1/identity/users/{id}/status` (lines 33, 49, 61)
   **Impact:** Identity page shows no users and lock/unlock actions silently fail.

3. **Fix DRP endpoint path** in Dashboard.tsx (line 50), ThreatIntel.tsx (lines 855, 908), and dashboardService.ts (line 23):
   - Change `/api/v1/threat-intel/drp` → `/api/v1/intel/drp`
   **Impact:** DRP widget on Dashboard and entire Digital Risk tab on ThreatIntel are empty.

4. **Fix threatIntelService.ts IOC paths**:
   - Change `GET /api/v1/intel` → `GET /api/v1/intel/iocs` (list, line 15)
   - Change `POST /api/v1/intel` → `POST /api/v1/intel/iocs` (addIOC, line 67)
   **Impact:** IOC list on ThreatIntel shows empty; adding IOCs silently fails.

5. **Fix caseService.ts update path** (`/api/v1/cases/{id}/updates` → `/api/v1/cases/{id}/notes`, line 56):
   **Impact:** Adding notes to cases 404s in mock mode.

6. **Fix nerdService.ts path** (`/api/v1/nerd/{ip}` → `/api/v1/nerd/ip/{ip}`, line 24):
   **Impact:** NERD IP lookups always fall through to real NERD API (which requires API key).

### P1 — Hardcoded Pages That Have Backend Data Available

7. **Wire Assets.tsx to assetService** — Remove `ASSETS_DATA` constant; call `GET /api/v1/assets`. Backend seed data exists. (`/Users/abhinavmac/Downloads/threatsaga/frontend/src/pages/Assets.tsx` lines 45–53)

8. **Wire AssetDetail.tsx to assetService** — Remove `MOCK_ASSETS`; call `GET /api/v1/assets/{id}`. (`/Users/abhinavmac/Downloads/threatsaga/frontend/src/pages/AssetDetail.tsx` lines 12–45)

9. **Wire Login.tsx to real auth** — Remove `setTimeout` mock; call `POST /api/v1/auth/login`. Real backend auth router is complete. (`/Users/abhinavmac/Downloads/threatsaga/frontend/src/pages/Login.tsx` lines 24–37)

10. **Wire Messages.tsx to backend collaboration** — Replace `useMessagesCalendar` store with API calls to `/api/v1/collaboration/conversations` and `/api/v1/collaboration/messages/{id}`.

11. **Wire Calendar.tsx to backend** — Replace `buildEvents()` with API call to `GET /api/v1/calendar/events`.

12. **Wire Files.tsx to backend** — Replace `CATEGORIES` constant with `GET /api/v1/files`.

13. **Wire MalwareLab.tsx to backend** — Replace hardcoded analysis constants with `GET /api/v1/malwarelab/jobs`.

### P2 — Missing Backend Endpoints for Existing Frontend Calls

14. **Add backend endpoints for ForensicsLab sub-resources**: Add `GET /forensics/timeline`, `GET /forensics/artifacts`, `GET /forensics/detections`, `GET /forensics/custody`, `GET /forensics/history`, `GET /forensics/cases` to `backend/app/mock/router.py` with data from `seeds/forensics.py`.

15. **Add backend endpoints for Reports**: Add `GET /reports/summary`, `GET /reports/kpis`, `GET /reports/history` to `backend/app/mock/router.py`.

16. **Add backend endpoints for CaseDetail sub-resources**: Add `GET /cases/{case_id}/evidence`, `GET /cases/{case_id}/timeline`, `GET /cases/{case_id}/malware-results`, `GET /cases/{case_id}/forensics-results`.

17. **Add intruder endpoints**: Add `GET /intruder/blocked` and `GET /intruder/session-data` to the mock router.

18. **Add `PATCH /api/v1/identity/users/{id}/clearance`** — identityService.setUserClearance has no backend counterpart.

### P3 — Service/Architecture Issues

19. **Fix IncidentDetail.tsx** — Completely hardcoded with `MOCK_INCIDENTS` (lines 14–50). Wire to `GET /api/v1/incidents/{id}` via incidentService.

20. **Fix intruderService.ts wrong paths** — Service uses `/api/v1/sessions` and `/api/v1/sessions/{id}/terminate` but IntruderLive.tsx bypasses the service and calls correct paths directly. Either fix the service and use it, or remove the unused service methods.

21. **Fix Incidents.tsx CreateIncidentModal** — Modal creates incident locally without calling backend (lines 35–54). Should call `POST /api/v1/incidents`.

22. **Fix MockToggle per-page toggle** — `handleToggle()` calls `mockConfig.setGlobal()` which toggles ALL pages. If per-page mock control is needed, should call `mockConfig.setPage(page, !enabled)` instead.

23. **Add DRP PATCH wiring** — ThreatIntel.tsx handles dismiss/escalate/review locally in state but never PATCHes `PATCH /api/v1/intel/drp/{signal_id}`. Backend endpoint exists.

24. **Retire eye-mock-engine** — Now fully superseded by `backend/app/mock/router.py`. Remove from project or document as optional standalone demo server.

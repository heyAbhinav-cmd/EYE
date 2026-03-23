# EYE — COMPLETE ALIGNMENT SPRINT
**Status:** PENDING
**Goal:** Fix ALL crashes permanently. One pass. No more whack-a-mole.
**Approach:** Align seed data → wire stabiliser → verify every page

---

## RULES FOR THIS SPRINT

1. Read BOTH sides before changing ANYTHING — seed data AND page expectations
2. Fix seed data to match frontend first
3. Then wire stabiliser into every service file
4. Then fix every direct apiFetch call in pages
5. After EVERY file change — run npx tsc --noEmit before moving to next file
6. Do NOT change any component layouts or UI structure
7. Do NOT remove any features
8. If a crash requires understanding the component — read it fully first

---

# PHASE 1 — READ EVERYTHING FIRST

Before writing a single line of code, read ALL of these:

## Read all seed files:
```
backend/app/seeds/alerts.py
backend/app/seeds/incidents.py
backend/app/seeds/cases.py
backend/app/seeds/assets.py
backend/app/seeds/users.py
backend/app/seeds/deception.py
backend/app/seeds/intruder.py
backend/app/seeds/threat_intel.py
backend/app/seeds/servers.py
backend/app/seeds/dashboard.py
backend/app/seeds/audit.py
backend/app/seeds/notifications.py
backend/app/seeds/collaboration.py
backend/app/seeds/calendar.py
backend/app/seeds/files.py
backend/app/seeds/reports.py
backend/app/seeds/malwarelab.py
backend/app/seeds/forensics.py
```

## Read all page files:
```
frontend/src/pages/Dashboard.tsx
frontend/src/pages/Alerts.tsx
frontend/src/pages/Incidents.tsx
frontend/src/pages/Cases.tsx
frontend/src/pages/IntruderLive.tsx
frontend/src/pages/ThreatIntel.tsx
frontend/src/pages/Assets.tsx
frontend/src/pages/Deception.tsx
frontend/src/pages/Identity.tsx
frontend/src/pages/Servers.tsx
frontend/src/pages/MalwareLab.tsx
frontend/src/pages/ForensicsLab.tsx
frontend/src/pages/Reports.tsx
frontend/src/pages/AuditLogs.tsx
frontend/src/pages/Calendar.tsx
frontend/src/pages/Files.tsx
frontend/src/pages/Messages.tsx (or Collaboration.tsx)
```

## Read all service files:
```
frontend/src/services/alertService.ts
frontend/src/services/incidentService.ts
frontend/src/services/caseService.ts
frontend/src/services/assetService.ts
frontend/src/services/identityService.ts
frontend/src/services/deceptionService.ts
frontend/src/services/intruderService.ts
frontend/src/services/threatIntelService.ts
frontend/src/services/serverService.ts
frontend/src/services/auditService.ts
frontend/src/services/reportService.ts
frontend/src/services/dashboardService.ts
frontend/src/services/nerdService.ts
```

## Read stabiliser files:
```
frontend/src/utils/stabiliser/index.ts
frontend/src/utils/stabiliser/base.ts
frontend/src/utils/stabiliser/alerts.ts
frontend/src/utils/stabiliser/assets.ts
frontend/src/utils/stabiliser/users.ts
frontend/src/utils/stabiliser/incidents.ts
(and any others that exist)
```

## Read component files that are crashing:
```
frontend/src/components/ContextDrawer.tsx
frontend/src/components/CreateCaseModal.tsx
frontend/src/pages/CaseDetail.tsx
frontend/src/pages/IncidentDetail.tsx
```

---

# PHASE 2 — BUILD ALIGNMENT MAP

After reading everything, create a mental map:

For EACH model, document:
- What field names does the PAGE expect?
- What field names does the SEED DATA have?
- What are the mismatches?
- What values does the PAGE accept for enums (status, severity, riskLevel)?
- What values does the SEED DATA have for those enums?

Example alignment issues to look for:
```
Asset.status:    page expects "Online"  seed has "online"    → MISMATCH
Asset.riskLevel: page expects "High"    seed has "Critical"  → MISMATCH
Session.entryPoint: page calls .toLowerCase()  seed has undefined → MISMATCH
Calendar.date:   page calls .startsWith()  seed has wrong format → MISMATCH
Deception.triggers: page calls .length  seed has undefined field → MISMATCH
ContextDrawer:   expects conversation.members[]  seed has participants[] → MISMATCH
```

---

# PHASE 3 — FIX SEED DATA

Fix backend seed files to match EXACTLY what frontend expects.

## Rules for seed data fixes:
- Field names must be EXACTLY camelCase as frontend expects
- Status values must be EXACTLY the casing frontend expects
- All array fields must be present — never undefined or missing
- All required fields must have values — never null unless nullable
- Enum values must exactly match what the frontend style maps contain

## Fix backend/app/seeds/assets.py:
- status values: "Online", "Degraded", "Offline" (capitalised)
- riskLevel values: "Critical", "High", "Medium", "Low", "Normal" (capitalised)
- All assets must have: id, name, ip, type, os, status, riskLevel, cpu, memory, disk, alerts, network, tags, lastSeen

## Fix backend/app/seeds/deception.py:
- Every trap must have: id, name, type, status, ip, triggeredBy, triggeredAt, strategy, triggers (array, never undefined)
- triggers field must be present on every trap as an array

## Fix backend/app/seeds/calendar.py:
- Every event must have: id, title, type, date (YYYY-MM-DD string), startTime (HH:MM string), endTime, durationMinutes, attendeeIds (array), platform, meetLink, status, severity, createdBy
- date field must be a string in YYYY-MM-DD format — never a Date object

## Fix backend/app/seeds/collaboration.py:
- Every conversation must have: id, type, name, description, participants (array of user ids), lastMessage, lastMessageAt, unreadCount
- members field: if ContextDrawer expects members[] — add it to seed as alias for participants
- Every message must have: id, conversationId, type, authorId, content, timestamp, mentions (array, never undefined)

## Fix backend/app/seeds/files.py:
- Every file must have: id, name, uploadedBy, date, size, clearance, category, isNew
- The FILES list must have a files array — check what shape Files.tsx expects

## Fix ALL other seed files:
- Read what the page expects, make seed match exactly
- No field should ever be undefined when frontend accesses it

---

# PHASE 4 — COMPLETE THE STABILISER ENGINE

Check which stabiliser files already exist. Create any that are missing.

## Files that MUST exist in src/utils/stabiliser/:

### base.ts — must have:
- extractArray<T>(response) — handles { data: [] } and plain []
- extractObject<T>(response, fallback) 
- capitalise(str) — "online" → "Online"
- safeStr(val, fallback) — never undefined
- safeNum(val, fallback) — never NaN
- safeArr<T>(val) — never undefined
- safeBool(val, fallback) — never undefined
- normaliseSeverity(val) — any input → 'critical'|'high'|'medium'|'low'|'info'
- normaliseStatus(val, accepted[], fallback) — maps any casing
- normaliseDate(val) — any input → ISO string
- normalisePagination(response) — always returns pagination object

### alerts.ts — must have:
- normaliseAlert(raw) — guaranteed Alert object
- normaliseAlertList(response) — { data: Alert[], pagination }

### incidents.ts — must have:
- normaliseIncident(raw)
- normaliseIncidentList(response)

### cases.ts — must have:
- normaliseCase(raw)
- normaliseCaseList(response)

### assets.ts — must have:
- normaliseAsset(raw) — handles online→Online, critical→Critical
- normaliseAssetList(response)

### users.ts — must have:
- normaliseUser(raw)
- normaliseUserList(response)

### deception.ts — must have:
- normaliseTrap(raw) — guarantees triggers[] exists
- normaliseTrapList(response)

### intruder.ts — must have:
- normaliseSession(raw) — guarantees entryPoint is always a string
- normaliseSessionList(response)

### intel.ts — must have:
- normaliseIOC(raw)
- normaliseIOCList(response)
- normaliseDRP(raw)
- normaliseDRPList(response)
- normaliseCVE(raw)
- normaliseCVEList(response)

### servers.ts — must have:
- normaliseServer(raw)
- normaliseServerList(response)

### collaboration.ts — must have:
- normaliseConversation(raw) — guarantees participants[], members[] both present
- normaliseMessage(raw) — guarantees mentions[] exists, content is string

### calendar.ts — must have:
- normaliseEvent(raw) — guarantees date is YYYY-MM-DD string, startTime is HH:MM string

### files.ts — must have:
- normaliseFile(raw) — guarantees all fields present
- normaliseFileList(response) — handles { data: [] } and { categories: [] } shapes

### dashboard.ts — must have:
- normaliseDashboard(raw) — guarantees sensorHealth[], alertsTimeline[] exist

### audit.ts — must have:
- normaliseAuditLog(raw)
- normaliseAuditList(response)

### notifications.ts — must have:
- normaliseNotification(raw)

### reports.ts — must have:
- normaliseReport(raw)
- normaliseReportKPIs(raw) — guarantees all chart arrays exist

### index.ts — must export everything from all files above

---

# PHASE 5 — WIRE STABILISER INTO ALL SERVICE FILES

For EVERY service file, wrap API responses with stabiliser.

## Pattern to apply to EVERY service:

```typescript
// BEFORE (broken):
list: async (filters) => {
  return apiFetch('alerts', `/api/v1/alerts`);
}

// AFTER (stabilised):
import { normaliseAlertList } from '../utils/stabiliser';

list: async (filters) => {
  const res = await apiFetch('alerts', `/api/v1/alerts`);
  return normaliseAlertList(res);
}
```

## Apply to each service file:

### alertService.ts
- list() → normaliseAlertList(res)
- getById() → normaliseAlert(res)
- createAlert() → normaliseAlert(res)

### incidentService.ts
- list() → normaliseIncidentList(res)
- getById() → normaliseIncident(res)
- create() → normaliseIncident(res)

### caseService.ts
- list() → normaliseCaseList(res)
- getById() → normaliseCase(res)
- create() → normaliseCase(res)

### assetService.ts
- list() → normaliseAssetList(res)
- getById() → normaliseAsset(res)

### identityService.ts
- list() → normaliseUserList(res)
- getById() → normaliseUser(res)

### deceptionService.ts
- list() → normaliseTrapList(res)
- getById() → normaliseTrap(res)

### intruderService.ts
- list() → normaliseSessionList(res)
- getById() → normaliseSession(res)

### threatIntelService.ts
- list() → normaliseIOCList(res)
- listDRP() → normaliseDRPList(res)
- listCVEs() → normaliseCVEList(res)

### serverService.ts
- list() → normaliseServerList(res)
- getById() → normaliseServer(res)

### auditService.ts
- list() → normaliseAuditList(res)

### reportService.ts
- getKPIs() → normaliseReportKPIs(res)
- getHistory() → normaliseReportList(res)

### dashboardService.ts
- getSummary() → normaliseDashboard(res)

---

# PHASE 6 — FIX DIRECT apiFetch CALLS IN PAGES

Some pages call apiFetch directly without going through a service.
Find ALL of them and wrap with stabiliser.

## Pages with direct apiFetch calls to fix:

### Dashboard.tsx
```typescript
// DRP widget direct call:
apiFetch('dashboard', '/api/v1/intel/drp')
  .then(res => setSignals(normaliseDRPList(res).data))
```

### Calendar.tsx
```typescript
apiFetch('calendar', '/api/v1/calendar/events')
  .then(res => setEvents(normaliseEventList(res).data))
```

### Files.tsx
```typescript
apiFetch('files', '/api/v1/files')
  .then(res => setFiles(normaliseFileList(res).data))
```

### Messages.tsx
```typescript
apiFetch('collaboration', '/api/v1/collaboration/conversations')
  .then(res => setConversations(
    extractArray(res).map(normaliseConversation)
  ))

apiFetch('collaboration', `/api/v1/collaboration/messages/${id}`)
  .then(res => setMessages(
    extractArray(res).map(normaliseMessage)
  ))
```

### MalwareLab.tsx
```typescript
apiFetch('malwarelab', '/api/v1/malwarelab/jobs')
  .then(res => setHistory(extractArray(res).map(normaliseJob)))
```

### CaseDetail.tsx
Wrap all sub-resource apiFetch calls with appropriate stabilisers.

### IncidentDetail.tsx
Wrap all sub-resource apiFetch calls with appropriate stabilisers.

### ForensicsLab.tsx
Wrap all apiFetch calls with stabiliser.

---

# PHASE 7 — FIX COMPONENT CRASHES

These component-level crashes need targeted fixes:

## ContextDrawer.tsx
Read the component fully. Find every prop it receives that calls .map().
Add || [] to each:
```typescript
// Every array prop access:
(props.members || []).map(...)
(props.alerts || []).map(...)
(props.participants || []).map(...)
// etc.
```

## CreateCaseModal.tsx
Fix incidents dropdown — render strings not objects:
```typescript
// incidents selector:
{incidents.map(inc => (
  <option key={inc.id} value={inc.id}>{inc.title || inc.name || inc.id}</option>
))}
```

## ForensicsLab.tsx — caseOptions dropdown
Fix setCaseOptions to store strings:
```typescript
setCaseOptions(['None', ...cases.map((c: any) => c.name || c.id || c)])
```

---

# PHASE 8 — FINAL VERIFICATION

After all phases complete:

## TypeScript check:
```bash
cd frontend && npx tsc --noEmit
```
Must return zero errors. If errors exist — fix them before proceeding.

## Manual page verification:
Open browser at localhost:5173 with MOCK ON.
Click every page. Confirm:

- [ ] Dashboard — loads, threat score 73, incidents showing, sensor health showing
- [ ] Alerts — 20 alerts in table, no crash
- [ ] Incidents — 3 incidents showing, no crash
- [ ] Cases — 3 cases showing, dropdown working
- [ ] Intruder Live — sessions table showing, no toLowerCase crash
- [ ] Threat Intel — IOC list showing, DRP tab showing, CVEs showing
- [ ] Assets — asset cards/table showing, no .bg crash, no .dot crash
- [ ] Deception — traps showing, no .length crash
- [ ] Identity — 8 users in table, no crash
- [ ] Servers — servers showing
- [ ] MalwareLab — history showing, no crash
- [ ] Forensics Lab — no crash
- [ ] Reports — KPIs showing, charts rendering
- [ ] Audit Log — entries showing
- [ ] Calendar — events showing in calendar, no .startsWith crash
- [ ] Files — file list showing, no .length crash
- [ ] Collaboration — conversations showing, context drawer visible, messages loading
- [ ] Settings — loads without crash

## With MOCK OFF (LIVE):
- [ ] Every page shows clean empty state
- [ ] No black screens
- [ ] No crashes

---

# PHASE 9 — GIT COMMIT

After all pages verified working:

```bash
cd /Users/abhinavmac/Downloads/threatsaga

# Initialise git if not done
git init
git add .
git commit -m "feat: stabiliser engine + mock engine wiring complete

- Stabiliser engine normalises all API responses
- All service files wired through stabiliser  
- Seed data aligned with frontend expectations
- All pages load without crashes
- Mock/Live toggle working correctly
- Data Hub plugs ready for real sensor integration"
```

This creates the first clean commit so we can always roll back to this working state.

---

## WHAT SUCCESS LOOKS LIKE

```
MOCK ON  → Every page shows data → No black screens → No crashes
MOCK OFF → Every page shows empty state cleanly → No crashes
Toggle   → Switches instantly between modes
Future   → Add real sensor → Update stabiliser normaliser → Works everywhere
```

---
**THIS IS THE FINAL FIX SPRINT. ONE PASS. ALL PAGES. NO MORE WHACK-A-MOLE.**

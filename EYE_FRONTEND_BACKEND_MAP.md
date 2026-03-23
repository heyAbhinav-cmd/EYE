# EYE Security Operations Platform — Frontend → Backend Mapping Document

**Platform:** EYE (Enterprise Your Environment) Security Operations Platform
**AI Engine:** EYE AI (powered by EYE Local Engine / Ollama, OpenAI, Anthropic, Mistral, Groq, or Google Gemini)
**Auth email domain:** `@eye.io`
**localStorage key prefix:** `eye_`
**Clearance levels:** A (SOC Lead / Admin) > B (Senior Analyst) > C (Analyst) > D (Read-Only) > E (Guest)
**Architecture:** React 18 + TypeScript SPA (Vite), Recharts, Framer Motion, TailwindCSS, React Router v6

---

## SECTION 1 — PER-PAGE API MAPPING

Every page in EYE currently uses in-memory mock services that include the comment "replace with fetch() when backend ships." This section maps each page to the exact API calls it will need.

---

### 1.1 Dashboard (`/dashboard`)

**Component:** `src/pages/Dashboard.tsx`
**Min clearance:** E (visible to all authenticated users)
**RBAC gates:**
- Incidents list widget: `hasMinimumRole('D')`
- "Create Incident" button: `hasMinimumRole('D')`
- Alerts Timeline + Sensor Health panel: `hasMinimumRole('C')`
- DRP Widget: `hasMinimumRole('C')`

**Mock data consumed:**
- `mockData.dashboard` → `DashboardSummary` (threatScore, threatScoreTrend, activeIncidents, criticalAlerts, totalAlerts24h, sensorHealth[7], alertsTimeline[13 hourly points])
- `mockData.incidents` → top 3 active incidents
- `MOCK_DRP_SIGNALS` from `src/data/mockDRPFeeds.ts` → 6 DRP signals
- `nerdService.scanOrganisationIPs()` → NERD reputation results for org public IPs
- `TOOL_STATUS` from `src/data/mockToolStatus.ts` → 7 tool integration health entries
- Hardcoded `TOP_THREATS` array (5 rows): inline in component, never backed by service

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/dashboard/summary` | — | `DashboardSummary` | C+ |
| GET | `/api/v1/incidents?status=open,investigating&limit=5&sortBy=createdAt&sortOrder=desc` | — | `IncidentListResponse` | D+ |
| GET | `/api/v1/drp/signals?status=new,reviewed&limit=10` | — | `DRPSignalListResponse` | C+ |
| GET | `/api/v1/integrations/status` | — | `ToolStatus[]` | C+ |
| POST | `/api/v1/nerd/scan` | `{ ips: string[] }` | `NERDScanResult[]` | C+ |
| POST | `/api/v1/ai/brief` | `{ contextType: "dashboard", data: {...} }` | `{ brief: string }` | C+ |

**Notes:**
- `DashboardSummary.sensorHealth` should be computed server-side from telemetry pipeline
- `alertsTimeline` should come from a time-series aggregation query (last 24h, 1h buckets)
- `TOP_THREATS` network threat table needs a real endpoint: `GET /api/v1/threat-intel/top-threats?limit=5`
- NERD scan should be proxied server-side to avoid CORS and key exposure

---

### 1.2 Alerts (`/alerts`)

**Component:** `src/pages/Alerts.tsx`
**Min clearance:** E (visible, but create/modify require C+)
**RBAC gates:**
- List: `hasMinimumRole('C')` enforced in `alertService.list()`
- Create: `hasMinimumRole('D')` enforced in `alertService.createAlert()`
- Status change: `hasMinimumRole('C')` enforced in `alertService.updateStatus()`
- Bulk actions (resolve/escalate/assign/export): `hasMinimumRole('C')`

**Mock data consumed:**
- `alertService.list(filters)` ← seeds from `mockData.alerts` (15 entries, AL-1001 to AL-3015)
- `alertService.getSources()` ← distinct source values from mock alerts (Suricata, Wazuh, Zeek, Decoy)
- `alertService.createAlert()` ← pushes to in-memory array
- `alertService.updateStatus()` ← mutates in-memory entries
- Inline `DeceptionSection` component: hardcoded (8 active traps, 3 triggered today, 2 attacker sessions, 3-row trap table) — NOT backed by any service

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/alerts` | `?q=&severity=&status=&source=&page=1&pageSize=25&sortBy=timestamp&sortOrder=desc` | `AlertListResponse` | C+ |
| GET | `/api/v1/alerts/sources` | — | `string[]` | C+ |
| GET | `/api/v1/alerts/:id` | — | `Alert` | C+ |
| POST | `/api/v1/alerts` | `{ title, description, severity, source, asset, confidence, tags, mitreTactics? }` | `Alert` | D+ |
| PATCH | `/api/v1/alerts/:id/status` | `{ status: 'new'\|'triaged'\|'escalated'\|'resolved'\|'false_positive' }` | `Alert` | C+ |
| POST | `/api/v1/alerts/bulk` | `{ ids: string[], action: 'resolve'\|'escalate'\|'assign'\|'export', assignTo?: string }` | `{ updated: string[], failed: string[] }` | C+ |
| GET | `/api/v1/deception/summary` | — | `DeceptionSummaryStats` | C+ |

**Alert model fields (exact TypeScript match):**
`id`, `timestamp`, `severity` (critical/high/medium/low/info), `title`, `description`, `source`, `asset`, `status` (new/triaged/escalated/resolved/false_positive), `confidence` (0–100), `tags` (string[]), `incidentId?`, `mitreTactics?` (string[])

**Notes:**
- Alert IDs use format `ALT-YYYY-NNNNN` (generated in `CreateAlertModal`: `ALT-${year}-${counter}`)
- Bulk export action should generate a downloadable CSV server-side
- The `DeceptionSection` inline mock needs to be replaced by `GET /api/v1/deception/summary`

---

### 1.3 Incidents (`/incidents`)

**Component:** `src/pages/Incidents.tsx`
**Min clearance:** D
**RBAC gates:**
- List: `hasMinimumRole('C')` in `incidentService.list()`
- Status change: `hasMinimumRole('B')` in `incidentService.updateStatus()`
- Assign: `hasMinimumRole('B')` in `incidentService.assign()`
- Create: `hasMinimumRole('B')`

**URL params:** `?create=true` (opens modal), `?alertId=` (pre-fills from alert escalation)

**Mock data consumed:**
- `incidentService.list(filters)` ← seeds from `mockData.incidents` (3 entries: INC-001, INC-002, INC-003)
- `incidentService.getUsers()` ← static list for assignment dropdown

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/incidents` | `?q=&severity=&status=&page=1&pageSize=25&sortBy=createdAt&sortOrder=desc` | `IncidentListResponse` | C+ |
| GET | `/api/v1/incidents/:id` | — | `Incident` | C+ |
| POST | `/api/v1/incidents` | `{ title, severity, description, alertIds?, assignedTo? }` | `Incident` | B+ |
| PATCH | `/api/v1/incidents/:id/status` | `{ status: 'open'\|'investigating'\|'contained'\|'resolved'\|'closed' }` | `Incident` | B+ |
| PATCH | `/api/v1/incidents/:id/assign` | `{ userId: string }` | `Incident` | B+ |
| GET | `/api/v1/users?role=A,B,C` | — | `UserAccount[]` | C+ |

**Incident model fields (exact TypeScript match):**
`id`, `createdAt`, `severity` (critical/high/medium/low), `title`, `description`, `alertCount`, `alertIds` (string[]), `status` (open/investigating/contained/resolved/closed), `assignedTo?`, `timeline` (TimelineEvent[])

**TimelineEvent fields:** `timestamp`, `type` (alert_added/status_change/comment/assignment/action), `actorId`, `detail`

---

### 1.4 Incident Detail (`/incidents/:id`)

**Component:** `src/pages/IncidentDetail.tsx`
**Min clearance:** C

**Mock data:**
`MOCK_INCIDENTS` (5 entries), `MOCK_ASSETS_DEFAULT`, `MOCK_EVIDENCE_DEFAULT`, `MOCK_TIMELINE` (8 events), `MOCK_NOTES_DEFAULT` (2), `DEFAULT_TASKS` (7)

**Tabs:** Overview, Assets, Evidence, Timeline, Notes, Tasks
**Actions:** Start War Room (`startWarRoom`), Change Status, Add Evidence (upload), Add Note, Add/Remove Tasks (with owner assignment), Link Asset

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/incidents/:id` | — | `Incident` (with full timeline) | C+ |
| GET | `/api/v1/incidents/:id/assets` | — | `Asset[]` | C+ |
| GET | `/api/v1/incidents/:id/evidence` | — | `Evidence[]` | C+ |
| GET | `/api/v1/incidents/:id/notes` | — | `IncidentNote[]` | C+ |
| GET | `/api/v1/incidents/:id/tasks` | — | `IncidentTask[]` | C+ |
| POST | `/api/v1/incidents/:id/notes` | `{ content: string }` | `IncidentNote` | C+ |
| POST | `/api/v1/incidents/:id/tasks` | `{ title, assignedTo?, dueDate? }` | `IncidentTask` | C+ |
| PATCH | `/api/v1/incidents/:id/tasks/:taskId` | `{ status: 'todo'\|'in_progress'\|'done' }` | `IncidentTask` | C+ |
| POST | `/api/v1/incidents/:id/evidence` | `FormData` (multipart) | `Evidence` | B+ |
| POST | `/api/v1/incidents/:id/assets` | `{ assetId: string }` | `{ ok: boolean }` | B+ |
| POST | `/api/v1/war-room/start` | `{ incidentId, title, participantCount }` | `WarRoomSession` | B+ |

**MITRE ATT&CK tags** are displayed on the incident detail — needs `mitre` field (string[]) on the `Incident` model.

---

### 1.5 Cases (`/cases`)

**Component:** `src/pages/Cases.tsx`
**Min clearance:** C
**RBAC gates:**
- Level C sees own assigned cases only (enforced in `caseService.list()`)
- Create: `hasMinimumRole('B')` in `caseService.create()`

**Mock data:** `caseService.list()` ← `mockData.cases` (3 entries: CASE-001, CASE-002, CASE-003)

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/cases` | `?q=&status=&page=1&pageSize=25&sortBy=updatedAt&sortOrder=desc` | `CaseListResponse` | C+ (self-filter at C) |
| POST | `/api/v1/cases` | `{ name, description, assignee, incidentIds }` | `Case` | B+ |

**Case model fields (exact TypeScript match):**
`id`, `name`, `description`, `status` (open/in_progress/pending_review/closed), `assignee` (userId), `createdAt`, `updatedAt`, `incidentIds` (string[]), `updates` (CaseUpdate[]), `evidenceLinks` (string[])

**CaseUpdate fields:** `timestamp`, `authorId`, `content`

---

### 1.6 Case Detail (`/cases/:id`)

**Component:** `src/pages/CaseDetail.tsx`
**Min clearance:** C

**Mock data:** `MOCK_CASES` (3 entries), `MOCK_EVIDENCE_DEFAULT` (with hash verification), `MOCK_MALWARE_RESULTS`, `MOCK_FORENSICS_RESULTS`

**Tabs:** Summary, Evidence, Analysis, Timeline, Team, Notes
**Actions:** Export case report (`addExport`), Add evidence, Add note, Change status, Add team member

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/cases/:id` | — | `Case` | C+ |
| GET | `/api/v1/cases/:id/evidence` | — | `CaseEvidence[]` | C+ |
| GET | `/api/v1/cases/:id/timeline` | — | `CaseTimelineEvent[]` | C+ |
| GET | `/api/v1/cases/:id/notes` | — | `CaseNote[]` | C+ |
| PATCH | `/api/v1/cases/:id/status` | `{ status: CaseStatus }` | `Case` | B+ |
| POST | `/api/v1/cases/:id/notes` | `{ content: string }` | `CaseNote` | C+ |
| POST | `/api/v1/cases/:id/team` | `{ userId: string }` | `{ ok: boolean }` | B+ |
| POST | `/api/v1/cases/:id/evidence` | `FormData` (file upload + metadata) | `CaseEvidence` | B+ |
| POST | `/api/v1/cases/:id/export` | `{ format: 'PDF'\|'JSON' }` | Download stream | B+ |

**Evidence fields:** `name`, `type`, `source`, `analyst` (userId), `ts` (timestamp), `hash` (SHA-256), `hashVerified` (boolean)

---

### 1.7 Intruder Live (`/intruder`)

**Component:** `src/pages/IntruderLive.tsx`
**Min clearance:** C
**RBAC gates:**
- Kill Session / Block IP / Unblock IP: `hasMinimumRole('B')`

**Mock data (all inline, none from mock-data.json service — except liveSessions via `intruderService`):**
`MOCK_SESSIONS` (3 entries), `MOCK_BLOCKED` (5 entries), `MOCK_COMMANDS` (15 entries), `MOCK_NETWORK` (8 entries), `MOCK_FILES` (7 entries)
`intruderService.list()` ← `mockData.liveSessions` (12 entries)

**Session detail tabs:** Command History, Network Activity, File Activity, Attacker Profile
**Attacker Profile:** TTPs (T1078, T1059, T1048, T1547, T1003), skill level, attribution, AI-generated note
**Actions emit:** `auditService.emit` for all actions
**Navigation cross-links:** `→ /forensics?sample=session-{id}-log`, `→ /incidents?create=true&source=IntruderLive&sessionId=`
**Live timer:** `setInterval` every 1000ms for session duration — needs WebSocket when backend ships

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/intruder/sessions` | `?severity=&status=&q=&page=1&pageSize=15` | `SessionListResponse` | C+ |
| GET | `/api/v1/intruder/sessions/:id` | — | `LiveSession` | C+ |
| GET | `/api/v1/intruder/sessions/:id/commands` | — | `CommandEntry[]` | C+ |
| GET | `/api/v1/intruder/sessions/:id/network` | — | `NetworkEntry[]` | C+ |
| GET | `/api/v1/intruder/sessions/:id/files` | — | `FileEntry[]` | C+ |
| POST | `/api/v1/intruder/sessions/:id/terminate` | `{ blockIp?: boolean }` | `{ ok: boolean }` | B+ |
| POST | `/api/v1/intruder/block-ip` | `{ ip: string }` | `{ ok: boolean }` | B+ |
| DELETE | `/api/v1/intruder/block-ip/:ip` | — | `{ ok: boolean }` | B+ |
| GET | `/api/v1/intruder/blocked-ips` | — | `BlockedIP[]` | C+ |
| WS | `ws://…/api/v1/intruder/feed` | — | `LiveSession` stream | C+ |

**LiveSession model fields (exact TypeScript match):**
`id`, `endpoint`, `user`, `process`, `action`, `severity` (critical/high/medium/low), `timestamp`, `status` (active/terminated)

---

### 1.8 Threat Intelligence (`/threat-intel`)

**Component:** `src/pages/ThreatIntel.tsx`
**Min clearance:** C
**Tabs:** IOCs, Digital Risk, Threat Actors, CVE Feed

**Mock data consumed:**
- `threatIntelService.list(filters)` ← `mockData.iocs` (15 entries: IOC-001 to IOC-015)
- `MOCK_DRP_SIGNALS` (6 signals: DRP-001 to DRP-006)
- `THREAT_ACTORS` (6 hardcoded actors: APT28, Lazarus, FIN7, Scattered Spider, BlackCat, LockBit)
- `BASE_CVES` (10 entries); CVSS bumps randomly every 30s via `setInterval`
- `llmService.generate()` for DRP AI brief
- `nerdService.checkIP()` for IOC search

**Actions:**
- IOC tab: Export CSV (`eye-iocs.csv`), Add to Watchlist, Add IOC (Level C+)
- DRP tab: Escalate to Alert, Mark Reviewed, Dismiss
- Threat Actors tab: Hunt deployment (2s mock delay), expandable TTP rows
- CVE tab: severity filter, "Check Affected Assets" button

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/intel/iocs` | `?type=&q=&page=1&pageSize=15` | `IOCListResponse` | C+ |
| GET | `/api/v1/intel/iocs/:id` | — | `IOC` | C+ |
| POST | `/api/v1/intel/iocs` | `{ indicator, type, confidence, tags, source, description, severity?, tlp?, expiresAt? }` | `IOC` | C+ |
| PATCH | `/api/v1/intel/iocs/:id/tags` | `{ tag: string }` | `IOC` | B+ |
| GET | `/api/v1/intel/iocs/export` | `?type=&q=` | CSV download | C+ |
| GET | `/api/v1/intel/drp` | `?status=new,reviewed&limit=20` | `DRPSignalListResponse` | C+ |
| PATCH | `/api/v1/intel/drp/:id` | `{ status: 'reviewed'\|'dismissed' }` | `DRPSignal` | C+ |
| POST | `/api/v1/intel/drp/:id/escalate` | `{ severity: string }` | `Alert` | C+ |
| GET | `/api/v1/intel/threat-actors` | `?page=1&pageSize=20` | `ThreatActorListResponse` | C+ |
| POST | `/api/v1/intel/threat-actors/:id/hunt` | — | `HuntJob` | B+ |
| GET | `/api/v1/intel/cves` | `?severity=&page=1&pageSize=25` | `CVEListResponse` | C+ |
| GET | `/api/v1/intel/cves/:id/affected-assets` | — | `Asset[]` | C+ |
| GET | `/api/v1/intel/watchlist` | — | `IOC[]` | C+ |
| POST | `/api/v1/intel/watchlist` | `{ iocId: string }` | `{ ok: boolean }` | C+ |
| GET | `/api/v1/nerd/ip/:ip` | — | `NERDResult` | C+ |

**IOC model fields (exact TypeScript match):**
`id`, `indicator`, `type` (ip/domain/hash/cve/url/email/registry), `confidence` (0–100), `tags` (string[]), `source`, `firstSeen`, `lastSeen`, `description`, `severity?` (CRITICAL/HIGH/MEDIUM/LOW/INFO), `tlp?` (TLP:RED/TLP:AMBER/TLP:GREEN/TLP:CLEAR), `status?` (ACTIVE/EXPIRED), `addedBy?`, `addedAt?`, `expiresAt?`

---

### 1.9 Malware Lab (`/malwarelab`)

**Component:** `src/pages/MalwareLab.tsx`
**Min clearance:** C
**URL param:** `?sample=` (pre-loads a sample for analysis)

**Mock data:**
`MOCK_HISTORY` (8 entries), all inline; result tabs fully hardcoded (risk score 87, all process/network/registry data static)

**Actions:**
- `handleExportIOCs` → `addMalwareLabExport(filename)` from `exportedFilesStore`
- `handleEscalate` → navigates to `/incidents?create=true&source=MalwareLab&sampleName=`
- "Request Deep Analysis" → confirm dialog (notes cloud API)
- Audit emits: `malwarelab.escalate_to_incident`, `malwarelab.confirm_threat`, `malwarelab.mark_false_positive`

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| POST | `/api/v1/malwarelab/submit` | `FormData` (file) or `{ hash: string }` + `{ mode: 'static'\|'dynamic' }` | `AnalysisJob` | C+ |
| GET | `/api/v1/malwarelab/jobs/:jobId` | — | `AnalysisJob` (with status) | C+ |
| GET | `/api/v1/malwarelab/jobs/:jobId/result` | — | `AnalysisResult` | C+ |
| GET | `/api/v1/malwarelab/history` | `?verdict=&status=&page=1&pageSize=20` | `AnalysisHistoryResponse` | C+ |
| POST | `/api/v1/malwarelab/jobs/:jobId/confirm` | `{ verdict: 'threat'\|'false_positive' }` | `AnalysisJob` | C+ |
| GET | `/api/v1/malwarelab/jobs/:jobId/iocs/export` | — | CSV download | C+ |
| POST | `/api/v1/ai/malware-summary` | `{ analysisId: string }` | `{ summary: string }` | C+ |

**AnalysisResult sub-structure needs:**
- `overview`: `{ filename, md5, sha256, fileType, size, riskScore (0-100), verdict }`
- `behaviour`: `{ processTree[], networkConnections[], fsChanges[], registryChanges[], dnsQueries[] }`
- `iocs`: `IOC[]`
- `yaraMatches`: `{ rule: string, description: string, severity: string }[]`
- `aiSummary`: `string`

---

### 1.10 Forensics Lab (`/forensics`)

**Component:** `src/pages/ForensicsLab.tsx`
**Min clearance:** C
**URL param:** `?sample=` (pre-loads artifact from IntruderLive or MalwareLab)

**Artifact types:** Memory Dump (.raw/.mem/.dmp), Log File, Disk Image (.dd/.img/.E01), Network Capture (.pcap/.pcapng)
**Case association:** required before submission (dropdown from `MOCK_CASES`)
**Analysis engine:** "Volatility 3, Sigma, and Plaso" (display text)

**Actions:**
- `handleExportEvidence` → `addForensicsExport(filename)` + `auditService.emit('forensicslab.export_evidence')`
- `handleLinkToIncident` → navigates to `/incidents?create=true`
- Deep Analysis button → confirm dialog

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| POST | `/api/v1/forensics/submit` | `FormData` (file + `{ type, caseId, notes? }`) | `ForensicJob` | C+ |
| GET | `/api/v1/forensics/jobs/:jobId` | — | `ForensicJob` | C+ |
| GET | `/api/v1/forensics/jobs/:jobId/result` | — | `ForensicResult` | C+ |
| GET | `/api/v1/forensics/history` | `?type=&page=1&pageSize=20` | `ForensicHistoryResponse` | C+ |
| POST | `/api/v1/forensics/jobs/:jobId/accept` | — | `{ ok: boolean }` | C+ |
| POST | `/api/v1/forensics/jobs/:jobId/flag` | `{ reason: string }` | `{ ok: boolean }` | C+ |
| POST | `/api/v1/forensics/jobs/:jobId/export` | — | Evidence package download | B+ |

**ForensicResult sub-structure needs:**
- `timeline`: `{ timestamp, event, severity, source }[]` (filterable by severity)
- `artifacts`: `{ name, type, hash, size, extractedAt }[]`
- `detections`: `{ rule, severity, rawLog, mitre? }[]`
- `chainOfCustody`: `{ actor, action, timestamp, hash }[]`
- `aiSummary`: `{ text: string, mitreTags: string[] }`

---

### 1.11 Assets (`/assets`)

**Component:** `src/pages/Assets.tsx`
**Min clearance:** C

**Asset types:** Web Server, Database, Auth Server, Endpoint, Honeypot/Decoy, Firewall, VPN Node, Cloud Instance

**Asset model fields:**
`id`, `name`, `type`, `cpu` (%), `memory` (%), `network` (string), `alerts` (count), `riskLevel` (High/Medium/Low/Normal), `status` (Online/Degraded/Offline)

**Mock data:** `ASSETS_DATA` hardcoded array (full content inline in component)
Uses `llmService` for AI risk assessment, `auditService`, `orgConfigService`
Has Recharts charts

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/assets` | `?type=&riskLevel=&status=&q=&page=1&pageSize=25` | `AssetListResponse` | C+ |
| GET | `/api/v1/assets/:id` | — | `Asset` | C+ |
| POST | `/api/v1/assets` | `{ name, type, status, ... }` | `Asset` | B+ |
| PATCH | `/api/v1/assets/:id` | `Partial<Asset>` | `Asset` | B+ |
| POST | `/api/v1/ai/asset-risk` | `{ assetId: string, assetData: Asset }` | `{ assessment: string }` | C+ |

---

### 1.12 Asset Detail (`/assets/:id`)

**Component:** `src/pages/AssetDetail.tsx`
**Min clearance:** C

**Mock data:** `MOCK_ASSETS` (4 entries), `MOCK_ALERTS_AST001`, `MOCK_INCIDENTS_AST001`, `MOCK_CVES` (5 entries), `MOCK_ACTIVITY` (10 entries)

**Extended Asset fields (AssetDetail model):**
`id`, `hostname`, `ip`, `mac`, `type`, `os`, `owner`, `department`, `location`, `zone`, `lastSeen`, `risk` (0–100), `status`, `activeIncidents`, `patches` (count), `software[]`, `ports[]`

**Tabs:** Overview, Alerts, Incidents, CVEs, Activity
**Actions:** Isolate Asset, Link to Incident, Generate Report — all with confirm dialogs and `auditService.emit`
**Risk trend:** SVG chart with 30 data points

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/assets/:id` | — | `AssetDetail` | C+ |
| GET | `/api/v1/assets/:id/alerts` | `?page=1&pageSize=10` | `AlertListResponse` | C+ |
| GET | `/api/v1/assets/:id/incidents` | `?page=1&pageSize=10` | `IncidentListResponse` | C+ |
| GET | `/api/v1/assets/:id/cves` | `?page=1&pageSize=20` | `CVEListResponse` | C+ |
| GET | `/api/v1/assets/:id/activity` | `?page=1&pageSize=20` | `ActivityEvent[]` | C+ |
| GET | `/api/v1/assets/:id/risk-trend` | `?days=30` | `{ points: { date: string, score: number }[] }` | C+ |
| POST | `/api/v1/assets/:id/isolate` | — | `{ ok: boolean }` | B+ |
| POST | `/api/v1/assets/:id/link-incident` | `{ incidentId: string }` | `{ ok: boolean }` | B+ |

---

### 1.13 Deception (`/deception`)

**Component:** `src/pages/Deception.tsx`
**Min clearance:** C (view); B (deploy)

**Mock data:** `deceptionService.list()` ← `mockData.deceptionAssets` (8 entries: DEC-001 to DEC-008)

**DeceptionAsset model (exact TypeScript match):**
`id`, `name`, `type` (honeypot/canary-token/honey-share), `status` (active/triggered/disabled), `deployedAt`, `location`, `description`, `triggers` (DeceptionTrigger[])

**DeceptionTrigger fields:** `id`, `timestamp`, `sourceIp`, `action`

**Features:**
- SVG Deception Map showing real assets + honeypots; triggered ones pulse red
- Deploy modal: name, location, description, type
- Detail panel: trigger history, AI Attacker Profile (`llmService.generate`), Contain Attacker button
- AI Defence Recommendations via `llmService`
- Toggle button per trap (enabled/disabled)
- "Contain Attacker" blocks all trigger IPs, emits `deception.attacker_contained`

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/deception` | `?type=&status=&q=&page=1&pageSize=10` | `DeceptionListResponse` | C+ |
| GET | `/api/v1/deception/:id` | — | `DeceptionAsset` | C+ |
| POST | `/api/v1/deception` | `{ name, type, location, description }` | `DeceptionAsset` | B+ |
| PATCH | `/api/v1/deception/:id/status` | `{ status: 'active'\|'disabled' }` | `DeceptionAsset` | B+ |
| POST | `/api/v1/deception/:id/contain` | — | `{ ok: boolean, blockedIPs: string[] }` | B+ |
| POST | `/api/v1/ai/deception-profile` | `{ assetId: string, triggers: DeceptionTrigger[] }` | `{ profile: string }` | C+ |
| POST | `/api/v1/ai/deception-recommendations` | `{ assets: DeceptionAsset[] }` | `{ recommendations: string }` | C+ |

---

### 1.14 Identity & Access (`/identity`)

**Component:** `src/pages/Identity.tsx`
**Min clearance:** C (view); A (lock/unlock/promote)

**Mock data:** `identityService.list()` ← `mockData.users` (8 entries: user-001 to user-008)

**UserAccount model (exact TypeScript match):**
`id`, `name`, `email`, `role` (A/B/C/D/E), `status` (active/locked/disabled), `lastLogin`, `mfaEnabled`, `department`

**Columns displayed:** login ID (TS-NNNN format), name, email, role badge, status, last active, actions
**Modals:** GenerateIdModal (new access ID `TS-XXXX-XXXX`), ResetPasswordModal (temp password), ClearanceModal (change role), lock/unlock
**PromotionTimer:** countdown for temporary clearance elevation; on expiry calls `identityService.setUserClearance()` and emits `identity.temp_promotion_expired`

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/identity/users` | `?status=&role=&q=&page=1&pageSize=10` | `IdentityListResponse` | C+ |
| GET | `/api/v1/identity/users/:id` | — | `UserAccount` | C+ |
| POST | `/api/v1/identity/users` | `{ name, email, role, department }` | `UserAccount` | A only |
| PATCH | `/api/v1/identity/users/:id/status` | `{ status: 'active'\|'locked'\|'disabled' }` | `UserAccount` | A only |
| PATCH | `/api/v1/identity/users/:id/role` | `{ role: 'A'\|'B'\|'C'\|'D'\|'E' }` | `UserAccount` | A only |
| POST | `/api/v1/identity/users/:id/reset-password` | — | `{ temporaryPassword: string }` | A only |
| POST | `/api/v1/identity/users/:id/promote-temp` | `{ targetRole: string, durationMinutes: number }` | `{ expiresAt: string }` | A only |
| DELETE | `/api/v1/identity/users/:id` | — | `{ ok: boolean }` | A only |

---

### 1.15 Collaboration / Messages (`/collaboration`)

**Component:** `src/pages/Messages.tsx`
**Min clearance:** E
**URL params:** `?dm=userId`, `?team=convId`
**Layout:** ConversationList (280px) | ChatWindow | ContextDrawer

**Mock data:** `useMessagesCalendar` context from `src/mocks/messages-calendar-store.tsx`
Seed users (5): user-001 Abhinav Kadam (SOC Commander, A), user-002 Marcus Rowe (SOC Lead, B), user-003 Sarah Chen (Threat Analyst, C), user-004 Priya Sharma (IR Specialist, C), user-005 Elena Voss (CISO, A)

**Conversations (seeded):**
- `conv-soc-ops` — group, SOC Operations, 4 participants
- `conv-war-room` — group, Incident War Room, linkedIncidentId: INC-001
- `conv-threat-intel` — group, Threat Intel, 3 participants
- `conv-leadership` — group, Leadership, 3 participants
- `conv-dm-marcus`, `conv-dm-sarah`, `conv-dm-priya`, `conv-dm-elena` — DMs

**Message types:** `analyst`, `system`, `incident_card`, `alert_card`, `meeting_card`
**Message model (exact TypeScript):** `id`, `conversationId`, `type`, `authorId?`, `content`, `timestamp`, `mentions?` (userIds[]), `linkedEntityId?`, `linkedEntityType?` (incident/alert/case/calendar_event)

**Actions:** "Start War Room" → `startWarRoom(incidentId, name, participantCount)`, ScheduleCallModal, @mention support, attachment menu, inline card rendering

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/conversations` | `?type=group,dm` | `Conversation[]` | E+ |
| GET | `/api/v1/conversations/:id/messages` | `?before=&limit=50` | `Message[]` (cursor paginated) | E+ |
| POST | `/api/v1/conversations/:id/messages` | `{ type, content, mentions?, linkedEntityId?, linkedEntityType? }` | `Message` | E+ |
| PATCH | `/api/v1/conversations/:id/read` | — | `{ ok: boolean }` | E+ |
| POST | `/api/v1/conversations` | `{ type, name, participants }` | `Conversation` | C+ |
| WS | `ws://…/api/v1/conversations/:id/stream` | — | `Message` stream | E+ |
| POST | `/api/v1/war-room/start` | `{ incidentId, title, participantCount }` | `WarRoomSession` | B+ |
| DELETE | `/api/v1/war-room/:id` | — | `{ ok: boolean }` | B+ |

**Conversation model (exact TypeScript):**
`id`, `type` (group/dm), `name`, `description?`, `avatarUrl?`, `participants` (userIds[]), `lastMessage`, `lastMessageAt`, `unreadCount`, `linkedIncidentId?`, `linkedCaseId?`

---

### 1.16 Calendar (`/calendar`)

**Component:** `src/pages/Calendar.tsx`
**Min clearance:** E

**SOCEvent model fields:** `id`, `title`, `type` (shift/incident-review/scan/maintenance/meeting/other), `date` (YYYY-MM-DD), `time` (HH:MM), `duration` (minutes), `color`, `assignedTo?`, `description?`, `recurrence?`, `visibility?`

**CalendarEvent model (from `messages.ts`, exact TypeScript):**
`id`, `title`, `date` (YYYY-MM-DD), `startTime` ("14:30"), `endTime` ("15:00"), `durationMinutes`, `attendeeIds` (string[]), `linkedIncidentId?`, `linkedCaseId?`, `linkedConversationId?`, `platform` ("google_meet"), `meetLink`, `status` (scheduled/in_progress/completed), `severity?` (CRITICAL/HIGH/MEDIUM/LOW), `notes?`, `createdBy` (userId)

**Seed events (from messages-calendar-store.tsx):**
- `evt-001`: INC-001 War Room Call, today 14:30, in_progress, CRITICAL
- `evt-002`: Threat Intel Daily Briefing, today 09:00, completed, HIGH
- `evt-003`: IR Escalation Review, today 16:00, scheduled, MEDIUM
- `evt-004`: Deception Sensor Review, today 11:00, completed, LOW

**Views:** month, week, day
**Delete:** requires `hasMinimumRole` check
**Schedule Call:** via ScheduleCallModal (creates CalendarEvent + posts meeting_card to conversation)

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/calendar/events` | `?dateFrom=&dateTo=&type=&assignedTo=` | `CalendarEvent[]` | E+ |
| POST | `/api/v1/calendar/events` | `{ title, type, date, startTime, endTime, durationMinutes, attendeeIds, platform, meetLink, linkedIncidentId?, linkedCaseId?, notes?, severity? }` | `CalendarEvent` | E+ |
| PATCH | `/api/v1/calendar/events/:id` | `Partial<CalendarEvent>` | `CalendarEvent` | C+ |
| DELETE | `/api/v1/calendar/events/:id` | — | `{ ok: boolean }` | C+ |

---

### 1.17 Reports (`/reports`)

**Component:** `src/pages/Reports.tsx`
**Min clearance:** B

**Mock data:**
KPIs from `mockData.dashboard`, charts from mockData, hardcoded mock IOC summary (247 total, 89 high confidence), hardcoded top threat actors (4), hardcoded report history (4 reports: RPT-2024-12, RPT-2024-11, RPT-2024-10, RPT-2024-Q3)

**Actions:**
- "Generate AI Executive Summary" → `llmService.generate` with prompt containing alert/incident/case counts
- "Send Report" → `SendReportModal` (title, summary, recipient, priority, attach toggle)
- "Print" → `window.print()`
- `reportService.queueReport()` → simulates QUEUED → PROCESSING → DELIVERED lifecycle

**ReportJob model fields:** `id`, `title`, `recipients` (string[]), `cc` (string[]), `format` (PDF/CSV/JSON/HTML), `dateRange` ({ from, to }), `sections` (string[]), `notes`, `priority` (boolean), `requestedBy` (userId), `requestedAt`, `status` (QUEUED/PROCESSING/DELIVERED/FAILED)

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/reports/kpis` | `?dateFrom=&dateTo=` | `ReportKPIs` | B+ |
| GET | `/api/v1/reports/history` | `?page=1&pageSize=20` | `ReportHistoryResponse` | B+ |
| POST | `/api/v1/reports/generate` | `{ title, sections, dateRange, format, recipients, cc, notes, priority }` | `ReportJob` | B+ |
| GET | `/api/v1/reports/jobs/:id` | — | `ReportJob` | B+ |
| POST | `/api/v1/ai/executive-summary` | `{ criticalAlerts, openIncidents, openCases, resolvedAlerts, timeRange }` | `{ summary: string }` | B+ |

---

### 1.18 Audit Logs (`/audit`)

**Component:** `src/pages/AuditLogs.tsx`
**Min clearance:** A only

**Mock data:** `auditService.list(filters)` ← combines `mockData.auditLogs` (15 seed entries: seed-001 to seed-015) + in-memory runtime entries

**Filters:** actorId dropdown (user-001/002/003), action dropdown (30+ action types), result (success/denied/error), date range
**Views:** table or timeline toggle
**Actions:** Flag entries (yellow flag icon), AI anomaly detection via `llmService`, Download/export
**AuditDetailPanel:** click row to open detail panel (actor, event details, technical metadata, session timeline, context metadata, Export JSON, Flag for Review)
**URL param:** `?filter=notifications` (from topbar "View all" link)

**AuditLog model (exact TypeScript):**
`id`, `timestamp`, `actorId`, `actorRole` (A/B/C/D/E), `action` (string), `targetType` (string), `targetId` (string), `result` (success/denied/error), `metadata?` (Record<string, unknown>)

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/audit` | `?actorId=&action=&result=&dateFrom=&dateTo=&page=1&pageSize=25` | `AuditListResponse` | A only |
| GET | `/api/v1/audit/:id` | — | `AuditLog` | A only |
| POST | `/api/v1/audit/:id/flag` | `{ reason?: string }` | `{ ok: boolean }` | B+ |
| GET | `/api/v1/audit/export` | `?actorId=&action=&result=&dateFrom=&dateTo=` | CSV/JSON download | A only |
| POST | `/api/v1/ai/audit-anomaly` | `{ logs: AuditLog[] }` | `{ anomalies: string[], risk: string }` | A only |

---

### 1.19 Settings (`/settings`)

**Component:** `src/pages/Settings.tsx`
**Min clearance:** A

**Sections:**
1. Profile (displayName, email, change password modal)
2. Appearance (theme dark/light → `eye_theme` localStorage)
3. AI Configuration
4. Organisation Config
5. Notifications
6. Sessions
7. API Keys
8. Team/Invite
9. Data Retention
10. Danger Zone (data wipe with double confirm)

**AI Config stored in `eye_ai_config` localStorage fields:**
`provider` (local_llama/openai/anthropic/gemini/mistral), `endpoint`, `localModel`, `contextWindow`, `apiKey`, `model`, `orgId`, `maxTokens`, `temperature`, `assistLevel`

**Sessions table:** device, IP, location, lastActive, current flag (all mock)
**API Keys table:** name, suffix, created, lastUsed, active (all mock)
**Invite form:** email, clearance level (A–E), department

**Note:** `sessionStorage.getItem('ts_login_at')` is a stale key — needs renaming to `eye_login_at` in production

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/settings/profile` | — | `UserProfile` | self |
| PATCH | `/api/v1/settings/profile` | `{ displayName?, email? }` | `UserProfile` | self |
| POST | `/api/v1/settings/change-password` | `{ currentPassword, newPassword }` | `{ ok: boolean }` | self |
| GET | `/api/v1/settings/org` | — | `OrgConfig` | A only |
| PATCH | `/api/v1/settings/org` | `Partial<OrgConfig>` | `OrgConfig` | A only |
| GET | `/api/v1/settings/sessions` | — | `Session[]` | self |
| DELETE | `/api/v1/settings/sessions/:id` | — | `{ ok: boolean }` | self |
| GET | `/api/v1/settings/api-keys` | — | `APIKey[]` | A only |
| POST | `/api/v1/settings/api-keys` | `{ name: string, scopes: string[] }` | `APIKey` | A only |
| DELETE | `/api/v1/settings/api-keys/:id` | — | `{ ok: boolean }` | A only |
| POST | `/api/v1/settings/invite` | `{ email, role, department }` | `{ ok: boolean }` | A only |
| POST | `/api/v1/settings/nerd-api-key` | `{ key: string }` | `{ ok: boolean }` | A only |
| DELETE | `/api/v1/settings/data` | `{ confirm: string }` | `{ ok: boolean }` | A only |

---

### 1.20 Servers (`/servers`)

**Component:** `src/pages/Servers.tsx`
**Min clearance:** C

**Mock data:** `serverService.list(filters)` ← `mockData.servers` (10 entries: srv-001 to srv-010)

**Server model (exact TypeScript):**
`id`, `hostname`, `ip`, `os`, `role` (web/database/auth/monitoring/backup/workstation), `status` (online/degraded/offline), `cpu` (0–100%), `memory` (0–100%), `disk` (0–100%), `openAlerts` (count), `lastSeen` (ISO), `tags` (string[])

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/servers` | `?status=&role=&q=&page=1&pageSize=12&sortBy=hostname&sortOrder=asc` | `ServerListResponse` | C+ |
| GET | `/api/v1/servers/:id` | — | `Server` | C+ |
| GET | `/api/v1/servers/:id/metrics` | `?window=24h` | `{ cpu: TimePoint[], memory: TimePoint[], network: TimePoint[] }` | C+ |

---

### 1.21 Files (`/files`)

**Component:** `src/pages/Files.tsx`
**Min clearance:** B

**File categories:** Incident Reports, Forensic Evidence, Malware Analysis Reports, Network Capture Logs, Honeypot Session Logs
**FileEntry fields:** `name`, `uploadedBy`, `date`, `size`, `clearance` (A–E), `isNew?`
**Download gate:** clearance level match required
**Reactive exports:** `subscribeExports`/`getExports` from `exportedFilesStore` (shows MalwareLab/Forensics exports as new files in real time)

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| GET | `/api/v1/files` | `?category=&page=1&pageSize=25` | `FileListResponse` | B+ |
| GET | `/api/v1/files/:id/download` | — | Download stream | clearance-gated |
| POST | `/api/v1/files` | `FormData` (file + category + clearance) | `FileEntry` | B+ |
| DELETE | `/api/v1/files/:id` | — | `{ ok: boolean }` | A only |

---

### 1.22 Login (`/login`)

**Component:** `src/pages/Login.tsx`
**No auth required**

**Current mock credentials:**
- `admin@eye.io` / `demo1234` → token `eye-jwt-level-A` → role A (Abhinav Kadam, user-001)
- `analyst@eye.local` / `EYE@Analyst` → token `eye-jwt-analyst-C` → role C (user-006)

**On success:** `localStorage.setItem('eye_jwt', token)` then navigate to `/dashboard`

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| POST | `/api/v1/auth/login` | `{ email, password }` | `{ token: string, user: UserProfile, expiresAt: string }` | none |
| POST | `/api/v1/auth/logout` | — | `{ ok: boolean }` | self |
| POST | `/api/v1/auth/refresh` | `{ refreshToken: string }` | `{ token: string, expiresAt: string }` | self |
| POST | `/api/v1/auth/mfa/verify` | `{ code: string }` | `{ token: string }` | partial-auth |

---

### 1.23 Setup Wizard (`/setup`)

**Component:** `src/pages/SetupWizard.tsx`
**No auth required (first-run only)**

**4 steps:**
1. Organisation: `orgName`, `industry`, `primaryDomain`, `additionalDomains[]`
2. Digital Footprint: `twitter`, `linkedin`, `reddit`, `brandKeywords[]`, `executiveNames[]`
3. Network Assets: `ipRanges[]`, `publicIPs[]`
4. Review & Launch

**On complete:** `orgConfigService.set(payload)` → saves to `eye_org_config` localStorage → redirect to `/dashboard`
**Redirect guard:** `AppShell` checks `orgConfigService.isConfigured()` on mount; if false, redirects to `/setup`

**API calls needed:**

| Method | Endpoint | Request body / Query | Response type | Auth scope |
|--------|----------|---------------------|---------------|------------|
| POST | `/api/v1/org/setup` | Full `OrgConfig` payload | `OrgConfig` | A only |
| GET | `/api/v1/org/config` | — | `OrgConfig` | A only |

---

## SECTION 2 — MASTER API ENDPOINT LIST

Complete list of all API endpoints needed, grouped by resource domain.

### Auth
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/mfa/verify`

### Dashboard
- `GET /api/v1/dashboard/summary`
- `GET /api/v1/integrations/status`
- `GET /api/v1/threat-intel/top-threats`

### Alerts
- `GET /api/v1/alerts`
- `GET /api/v1/alerts/:id`
- `POST /api/v1/alerts`
- `PATCH /api/v1/alerts/:id/status`
- `POST /api/v1/alerts/bulk`
- `GET /api/v1/alerts/sources`
- `GET /api/v1/alerts/export`

### Incidents
- `GET /api/v1/incidents`
- `GET /api/v1/incidents/:id`
- `POST /api/v1/incidents`
- `PATCH /api/v1/incidents/:id/status`
- `PATCH /api/v1/incidents/:id/assign`
- `GET /api/v1/incidents/:id/assets`
- `POST /api/v1/incidents/:id/assets`
- `GET /api/v1/incidents/:id/evidence`
- `POST /api/v1/incidents/:id/evidence`
- `GET /api/v1/incidents/:id/notes`
- `POST /api/v1/incidents/:id/notes`
- `GET /api/v1/incidents/:id/tasks`
- `POST /api/v1/incidents/:id/tasks`
- `PATCH /api/v1/incidents/:id/tasks/:taskId`

### Cases
- `GET /api/v1/cases`
- `GET /api/v1/cases/:id`
- `POST /api/v1/cases`
- `PATCH /api/v1/cases/:id/status`
- `POST /api/v1/cases/:id/notes`
- `GET /api/v1/cases/:id/evidence`
- `POST /api/v1/cases/:id/evidence`
- `GET /api/v1/cases/:id/timeline`
- `GET /api/v1/cases/:id/notes`
- `POST /api/v1/cases/:id/team`
- `POST /api/v1/cases/:id/export`

### Assets
- `GET /api/v1/assets`
- `GET /api/v1/assets/:id`
- `POST /api/v1/assets`
- `PATCH /api/v1/assets/:id`
- `GET /api/v1/assets/:id/alerts`
- `GET /api/v1/assets/:id/incidents`
- `GET /api/v1/assets/:id/cves`
- `GET /api/v1/assets/:id/activity`
- `GET /api/v1/assets/:id/risk-trend`
- `POST /api/v1/assets/:id/isolate`
- `POST /api/v1/assets/:id/link-incident`

### Servers
- `GET /api/v1/servers`
- `GET /api/v1/servers/:id`
- `GET /api/v1/servers/:id/metrics`

### Threat Intelligence / IOCs
- `GET /api/v1/intel/iocs`
- `GET /api/v1/intel/iocs/:id`
- `POST /api/v1/intel/iocs`
- `PATCH /api/v1/intel/iocs/:id/tags`
- `GET /api/v1/intel/iocs/export`
- `GET /api/v1/intel/drp`
- `PATCH /api/v1/intel/drp/:id`
- `POST /api/v1/intel/drp/:id/escalate`
- `GET /api/v1/intel/threat-actors`
- `POST /api/v1/intel/threat-actors/:id/hunt`
- `GET /api/v1/intel/cves`
- `GET /api/v1/intel/cves/:id/affected-assets`
- `GET /api/v1/intel/watchlist`
- `POST /api/v1/intel/watchlist`

### Intruder Live
- `GET /api/v1/intruder/sessions`
- `GET /api/v1/intruder/sessions/:id`
- `GET /api/v1/intruder/sessions/:id/commands`
- `GET /api/v1/intruder/sessions/:id/network`
- `GET /api/v1/intruder/sessions/:id/files`
- `POST /api/v1/intruder/sessions/:id/terminate`
- `GET /api/v1/intruder/blocked-ips`
- `POST /api/v1/intruder/block-ip`
- `DELETE /api/v1/intruder/block-ip/:ip`
- `WS /api/v1/intruder/feed`

### Malware Lab
- `POST /api/v1/malwarelab/submit`
- `GET /api/v1/malwarelab/jobs/:jobId`
- `GET /api/v1/malwarelab/jobs/:jobId/result`
- `GET /api/v1/malwarelab/history`
- `POST /api/v1/malwarelab/jobs/:jobId/confirm`
- `GET /api/v1/malwarelab/jobs/:jobId/iocs/export`

### Forensics Lab
- `POST /api/v1/forensics/submit`
- `GET /api/v1/forensics/jobs/:jobId`
- `GET /api/v1/forensics/jobs/:jobId/result`
- `GET /api/v1/forensics/history`
- `POST /api/v1/forensics/jobs/:jobId/accept`
- `POST /api/v1/forensics/jobs/:jobId/flag`
- `POST /api/v1/forensics/jobs/:jobId/export`

### Deception
- `GET /api/v1/deception`
- `GET /api/v1/deception/:id`
- `POST /api/v1/deception`
- `PATCH /api/v1/deception/:id/status`
- `POST /api/v1/deception/:id/contain`
- `GET /api/v1/deception/summary`

### Identity & Access
- `GET /api/v1/identity/users`
- `GET /api/v1/identity/users/:id`
- `POST /api/v1/identity/users`
- `PATCH /api/v1/identity/users/:id/status`
- `PATCH /api/v1/identity/users/:id/role`
- `POST /api/v1/identity/users/:id/reset-password`
- `POST /api/v1/identity/users/:id/promote-temp`
- `DELETE /api/v1/identity/users/:id`

### Collaboration / Messages
- `GET /api/v1/conversations`
- `GET /api/v1/conversations/:id/messages`
- `POST /api/v1/conversations/:id/messages`
- `PATCH /api/v1/conversations/:id/read`
- `POST /api/v1/conversations`
- `WS /api/v1/conversations/:id/stream`

### Calendar
- `GET /api/v1/calendar/events`
- `POST /api/v1/calendar/events`
- `PATCH /api/v1/calendar/events/:id`
- `DELETE /api/v1/calendar/events/:id`

### War Room
- `POST /api/v1/war-room/start`
- `DELETE /api/v1/war-room/:id`

### Reports
- `GET /api/v1/reports/kpis`
- `GET /api/v1/reports/history`
- `POST /api/v1/reports/generate`
- `GET /api/v1/reports/jobs/:id`

### Audit Logs
- `GET /api/v1/audit`
- `GET /api/v1/audit/:id`
- `POST /api/v1/audit/:id/flag`
- `GET /api/v1/audit/export`

### Notifications
- `GET /api/v1/notifications`
- `PATCH /api/v1/notifications/read-all`
- `WS /api/v1/notifications/stream`

### Files
- `GET /api/v1/files`
- `GET /api/v1/files/:id/download`
- `POST /api/v1/files`
- `DELETE /api/v1/files/:id`

### NERD (IP Reputation)
- `GET /api/v1/nerd/ip/:ip`
- `POST /api/v1/nerd/scan`

### EYE AI
- `POST /api/v1/ai/brief`
- `POST /api/v1/ai/asset-risk`
- `POST /api/v1/ai/malware-summary`
- `POST /api/v1/ai/executive-summary`
- `POST /api/v1/ai/audit-anomaly`
- `POST /api/v1/ai/deception-profile`
- `POST /api/v1/ai/deception-recommendations`
- `POST /api/v1/ai/chat`

### Org / Settings
- `GET /api/v1/org/config`
- `POST /api/v1/org/setup`
- `GET /api/v1/settings/profile`
- `PATCH /api/v1/settings/profile`
- `POST /api/v1/settings/change-password`
- `GET /api/v1/settings/org`
- `PATCH /api/v1/settings/org`
- `GET /api/v1/settings/sessions`
- `DELETE /api/v1/settings/sessions/:id`
- `GET /api/v1/settings/api-keys`
- `POST /api/v1/settings/api-keys`
- `DELETE /api/v1/settings/api-keys/:id`
- `POST /api/v1/settings/invite`
- `POST /api/v1/settings/nerd-api-key`
- `DELETE /api/v1/settings/data`

---

## SECTION 3 — DATABASE TABLES

Recommended relational schema. All tables include standard `created_at` / `updated_at` timestamps unless noted.

### 3.1 Core Security Operations

**`alerts`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(20) | Format: `ALT-YYYY-NNNNN` |
| `timestamp` | TIMESTAMPTZ | Detection time |
| `severity` | ENUM | critical/high/medium/low/info |
| `title` | VARCHAR(500) | |
| `description` | TEXT | |
| `source` | VARCHAR(100) | Suricata/Wazuh/Zeek/Manual/Decoy/etc |
| `asset` | VARCHAR(100) | Asset name or hostname |
| `status` | ENUM | new/triaged/escalated/resolved/false_positive |
| `confidence` | SMALLINT | 0–100 |
| `tags` | TEXT[] | Array of string tags |
| `incident_id` | VARCHAR(20) FK | → `incidents.id` nullable |
| `mitre_tactics` | TEXT[] | MITRE tactic IDs |
| `created_by` | VARCHAR(20) FK | → `users.id` |

**`incidents`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(20) | Format: `INC-NNN` |
| `severity` | ENUM | critical/high/medium/low |
| `title` | VARCHAR(500) | |
| `description` | TEXT | |
| `status` | ENUM | open/investigating/contained/resolved/closed |
| `alert_count` | INT | Denormalised count |
| `assigned_to` | VARCHAR(20) FK | → `users.id` nullable |
| `mitre_tags` | TEXT[] | |

**`incident_alerts`**
Junction: `incident_id`, `alert_id`

**`incident_timeline`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | BIGSERIAL | |
| `incident_id` | VARCHAR(20) FK | |
| `timestamp` | TIMESTAMPTZ | |
| `type` | ENUM | alert_added/status_change/comment/assignment/action |
| `actor_id` | VARCHAR(20) FK | |
| `detail` | TEXT | |

**`incident_notes`**: `id`, `incident_id`, `author_id`, `content`, `created_at`

**`incident_tasks`**: `id`, `incident_id`, `title`, `status` (todo/in_progress/done), `assigned_to`, `due_date`, `created_at`

**`cases`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(20) | Format: `CASE-NNN` |
| `name` | VARCHAR(500) | |
| `description` | TEXT | |
| `status` | ENUM | open/in_progress/pending_review/closed |
| `assignee` | VARCHAR(20) FK | → `users.id` |
| `hypothesis` | TEXT | nullable |
| `mitre_tags` | TEXT[] | |

**`case_incidents`**: junction `case_id`, `incident_id`

**`case_updates`**: `id`, `case_id`, `author_id`, `content`, `created_at`

**`case_evidence`**: `id`, `case_id`, `name`, `type`, `source`, `analyst_id`, `file_path`, `hash` (SHA-256), `hash_verified`, `created_at`

**`case_notes`**: `id`, `case_id`, `author_id`, `content`, `created_at`

**`case_team`**: junction `case_id`, `user_id`

---

### 3.2 Assets

**`assets`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(20) | |
| `hostname` | VARCHAR(255) | |
| `name` | VARCHAR(255) | Display name |
| `ip` | INET | |
| `mac` | MACADDR | |
| `type` | VARCHAR(50) | Web Server/Database/etc |
| `os` | VARCHAR(100) | |
| `owner` | VARCHAR(100) | |
| `department` | VARCHAR(100) | |
| `location` | VARCHAR(100) | |
| `zone` | VARCHAR(50) | |
| `status` | ENUM | Online/Degraded/Offline |
| `risk_score` | SMALLINT | 0–100 |
| `risk_level` | ENUM | High/Medium/Low/Normal |
| `cpu_pct` | SMALLINT | % |
| `memory_pct` | SMALLINT | % |
| `disk_pct` | SMALLINT | % |
| `open_alerts` | INT | Denormalised |
| `last_seen` | TIMESTAMPTZ | |
| `tags` | TEXT[] | |
| `software` | JSONB | `[{ name, version }]` |
| `ports` | INT[] | Open ports |

**`asset_risk_history`**: `id`, `asset_id`, `score`, `recorded_at` — time-series risk trend (30-point chart)

**`servers`**: same as `assets` but dedicated table for server-class hosts with `role` ENUM (web/database/auth/monitoring/backup/workstation)

---

### 3.3 Threat Intelligence

**`iocs`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(20) | Format: `IOC-NNN` |
| `indicator` | TEXT | IP/domain/hash/URL/email |
| `type` | ENUM | ip/domain/hash/cve/url/email/registry |
| `confidence` | SMALLINT | 0–100 |
| `source` | VARCHAR(100) | ThreatFox/VirusTotal/MISP/etc |
| `first_seen` | TIMESTAMPTZ | |
| `last_seen` | TIMESTAMPTZ | |
| `description` | TEXT | |
| `severity` | ENUM | CRITICAL/HIGH/MEDIUM/LOW/INFO nullable |
| `tlp` | ENUM | TLP:RED/TLP:AMBER/TLP:GREEN/TLP:CLEAR nullable |
| `status` | ENUM | ACTIVE/EXPIRED |
| `added_by` | VARCHAR(20) FK | nullable |
| `expires_at` | TIMESTAMPTZ | nullable |

**`ioc_tags`**: `id`, `ioc_id`, `tag`, `added_by`, `added_at`

**`ioc_watchlist`**: `id`, `user_id`, `ioc_id`, `added_at`

**`drp_signals`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(20) | Format: `DRP-NNN` |
| `source` | VARCHAR(50) | Twitter/dark_web/reddit/news/pastebin |
| `severity` | ENUM | critical/high/medium/low |
| `type` | VARCHAR(50) | credential_exposure/brand_mention/domain_spoof/etc |
| `title` | VARCHAR(500) | |
| `summary` | TEXT | |
| `url` | TEXT | nullable |
| `detected_at` | TIMESTAMPTZ | |
| `keyword` | VARCHAR(100) | matched keyword |
| `sentiment` | FLOAT | nullable |
| `risk_score` | SMALLINT | 0–100 |
| `status` | ENUM | new/reviewed/dismissed/escalated |

**`threat_actors`**: `id`, `name`, `aliases` (TEXT[]), `origin`, `motivation`, `ttps` (TEXT[]), `malware` (TEXT[]), `sectors` (TEXT[]), `description`, `last_active`

**`cves`**: `id` (CVE-YYYY-NNNNN), `title`, `description`, `cvss_score` (DECIMAL), `severity`, `affected_products` (TEXT[]), `published_at`, `last_modified`

---

### 3.4 Deception

**`deception_assets`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(20) | Format: `DEC-NNN` |
| `name` | VARCHAR(255) | |
| `type` | ENUM | honeypot/canary-token/honey-share |
| `status` | ENUM | active/triggered/disabled |
| `location` | VARCHAR(255) | hostname or IP |
| `description` | TEXT | |
| `deployed_at` | TIMESTAMPTZ | |
| `deployed_by` | VARCHAR(20) FK | |

**`deception_triggers`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(20) | |
| `asset_id` | VARCHAR(20) FK | → `deception_assets.id` |
| `timestamp` | TIMESTAMPTZ | |
| `source_ip` | INET | |
| `action` | TEXT | |

---

### 3.5 Users & Identity

**`users`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(20) | Format: `user-NNN` |
| `name` | VARCHAR(255) | |
| `email` | VARCHAR(255) UNIQUE | |
| `role` | CHAR(1) | A/B/C/D/E |
| `status` | ENUM | active/locked/disabled |
| `last_login` | TIMESTAMPTZ | |
| `mfa_enabled` | BOOLEAN | |
| `department` | VARCHAR(100) | |
| `password_hash` | VARCHAR(255) | bcrypt |
| `mfa_secret` | VARCHAR(255) | nullable, encrypted |

**`sessions`** (auth sessions)
| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID | |
| `user_id` | VARCHAR(20) FK | |
| `token_hash` | VARCHAR(255) | SHA-256 of JWT |
| `device` | VARCHAR(255) | |
| `ip` | INET | |
| `geo_location` | VARCHAR(100) | |
| `last_active` | TIMESTAMPTZ | |
| `expires_at` | TIMESTAMPTZ | |
| `revoked` | BOOLEAN | |

**`api_keys`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID | |
| `user_id` | VARCHAR(20) FK | |
| `name` | VARCHAR(100) | |
| `key_hash` | VARCHAR(255) | SHA-256 |
| `suffix` | CHAR(4) | last 4 chars for display |
| `scopes` | TEXT[] | |
| `last_used` | TIMESTAMPTZ | nullable |
| `active` | BOOLEAN | |

**`temp_promotions`**: `id`, `user_id`, `original_role`, `promoted_role`, `promoted_by`, `expires_at`, `reverted_at` nullable

---

### 3.6 Audit

**`audit_logs`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(30) | Format: `audit-NNNNNN` or `seed-NNN` |
| `timestamp` | TIMESTAMPTZ | |
| `actor_id` | VARCHAR(20) FK | |
| `actor_role` | CHAR(1) | A/B/C/D/E (snapshot at time of action) |
| `action` | VARCHAR(100) | dot-notation e.g. `alert.status_change` |
| `target_type` | VARCHAR(50) | alert/incident/case/session/user/etc |
| `target_id` | VARCHAR(100) | |
| `result` | ENUM | success/denied/error |
| `metadata` | JSONB | arbitrary key-value context |
| `ip` | INET | client IP |
| `user_agent` | VARCHAR(500) | |
| `session_id` | UUID FK | → `sessions.id` nullable |
| `flagged` | BOOLEAN | default false |
| `flag_reason` | TEXT | nullable |

Index on: `actor_id`, `action`, `result`, `timestamp`, `target_id`

---

### 3.7 Collaboration

**`conversations`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(50) | Format: `conv-xxx` |
| `type` | ENUM | group/dm |
| `name` | VARCHAR(255) | |
| `description` | TEXT | nullable |
| `linked_incident_id` | VARCHAR(20) FK | nullable |
| `linked_case_id` | VARCHAR(20) FK | nullable |

**`conversation_participants`**: junction `conversation_id`, `user_id`, `unread_count`

**`messages`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(30) | Format: `msg-NNN` |
| `conversation_id` | VARCHAR(50) FK | |
| `type` | ENUM | analyst/system/incident_card/alert_card/meeting_card |
| `author_id` | VARCHAR(20) FK | nullable (system messages) |
| `content` | TEXT | |
| `timestamp` | TIMESTAMPTZ | |
| `linked_entity_id` | VARCHAR(50) | nullable |
| `linked_entity_type` | ENUM | incident/alert/case/calendar_event nullable |

**`message_mentions`**: junction `message_id`, `user_id`

---

### 3.8 Calendar

**`calendar_events`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(30) | Format: `evt-NNN` |
| `title` | VARCHAR(500) | |
| `date` | DATE | YYYY-MM-DD |
| `start_time` | TIME | HH:MM |
| `end_time` | TIME | HH:MM |
| `duration_minutes` | INT | |
| `linked_incident_id` | VARCHAR(20) FK | nullable |
| `linked_case_id` | VARCHAR(20) FK | nullable |
| `linked_conversation_id` | VARCHAR(50) FK | nullable |
| `platform` | ENUM | google_meet |
| `meet_link` | TEXT | |
| `status` | ENUM | scheduled/in_progress/completed |
| `severity` | ENUM | CRITICAL/HIGH/MEDIUM/LOW nullable |
| `notes` | TEXT | nullable |
| `created_by` | VARCHAR(20) FK | |

**`calendar_attendees`**: junction `event_id`, `user_id`

---

### 3.9 Reports & Files

**`report_jobs`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(30) | Format: `RPT-YYYY-NNNNN` |
| `title` | VARCHAR(500) | |
| `recipients` | TEXT[] | email addresses |
| `cc` | TEXT[] | |
| `format` | ENUM | PDF/CSV/JSON/HTML |
| `date_from` | DATE | |
| `date_to` | DATE | |
| `sections` | TEXT[] | |
| `notes` | TEXT | |
| `priority` | BOOLEAN | |
| `requested_by` | VARCHAR(20) FK | |
| `status` | ENUM | QUEUED/PROCESSING/DELIVERED/FAILED |
| `file_path` | TEXT | nullable, path to generated file |

**`files`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID | |
| `name` | VARCHAR(255) | |
| `category` | ENUM | incident_report/forensic_evidence/malware_analysis/network_capture/honeypot_log/malware/forensics |
| `source` | VARCHAR(100) | MalwareLab/Forensics Lab/Upload |
| `uploaded_by` | VARCHAR(20) FK | |
| `file_path` | TEXT | S3 key or local path |
| `size_bytes` | BIGINT | |
| `clearance` | CHAR(1) | A–E minimum clearance to download |
| `is_new` | BOOLEAN | default true, flip after download |

---

### 3.10 Malware Lab & Forensics

**`malware_jobs`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID | |
| `submitted_by` | VARCHAR(20) FK | |
| `mode` | ENUM | static/dynamic |
| `filename` | VARCHAR(500) | nullable |
| `hash_input` | VARCHAR(64) | nullable (SHA-256) |
| `file_path` | TEXT | nullable |
| `status` | ENUM | queued/processing/complete/failed |
| `result` | JSONB | full AnalysisResult |
| `verdict` | ENUM | threat/false_positive/unknown nullable |

**`forensic_jobs`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID | |
| `submitted_by` | VARCHAR(20) FK | |
| `case_id` | VARCHAR(20) FK | |
| `artifact_type` | ENUM | memory_dump/log_file/disk_image/network_capture |
| `file_path` | TEXT | |
| `status` | ENUM | queued/processing/complete/failed |
| `result` | JSONB | full ForensicResult |
| `accepted_by` | VARCHAR(20) FK | nullable |
| `flagged` | BOOLEAN | |

---

### 3.11 Org Config

**`org_config`** (single-row table per tenant, or per-org in multi-tenant)
| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID | |
| `org_name` | VARCHAR(255) | |
| `org_slug` | VARCHAR(100) | |
| `industry` | VARCHAR(100) | |
| `logo_url` | TEXT | nullable |
| `primary_domain` | VARCHAR(255) | |
| `additional_domains` | TEXT[] | |
| `social_twitter` | VARCHAR(100) | nullable |
| `social_linkedin` | VARCHAR(100) | nullable |
| `social_reddit` | VARCHAR(100) | nullable |
| `brand_keywords` | TEXT[] | |
| `executive_names` | TEXT[] | |
| `operational_ip_ranges` | TEXT[] | CIDR |
| `public_ips` | INET[] | |
| `cloud_provider` | VARCHAR(50) | nullable |
| `platform_name` | VARCHAR(100) | "EYE" |
| `nerd_api_key` | TEXT | encrypted |

---

### 3.12 Intruder Live Sessions

**`live_sessions`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(20) | Format: `SES-NNN` |
| `endpoint` | VARCHAR(100) | |
| `user` | VARCHAR(100) | OS username |
| `process` | VARCHAR(100) | |
| `action` | TEXT | |
| `severity` | ENUM | critical/high/medium/low |
| `status` | ENUM | active/terminated |
| `terminated_by` | VARCHAR(20) FK | nullable |

**`blocked_ips`**: `id`, `ip` (INET), `blocked_by` (VARCHAR FK), `reason` (TEXT), `blocked_at`, `unblocked_at` nullable

---

## SECTION 4 — MOCK DATA INVENTORY

Complete catalogue of all mock/seed data currently in the codebase.

### 4.1 `src/mocks/mock-data.json` — primary seed file

| Key | Count | Notes |
|-----|-------|-------|
| `dashboard` | 1 object | threatScore:73, activeIncidents:4, criticalAlerts:7, totalAlerts24h:142, sensorHealth[7], alertsTimeline[13] |
| `alerts` | 15 entries | AL-1001 to AL-3015; sources: Suricata/Wazuh/Zeek/Decoy; statuses: new/triaged/escalated/resolved/false_positive |
| `incidents` | 3 entries | INC-001 (Coordinated Credential Attack, critical, investigating), INC-002 (Lateral Movement Detected, high, open), INC-003 (DNS Exfiltration, medium, open) |
| `cases` | 3 entries | CASE-001 (in_progress, user-001), CASE-002 (in_progress, user-002), CASE-003 (open, user-003) |
| `servers` | 10 entries | srv-001 to srv-010; includes web/database/auth/monitoring/backup/workstation roles |
| `deceptionAssets` | 8 entries | DEC-001 to DEC-008; types: canary-token/honeypot/honey-share; DEC-001/003/005 triggered |
| `users` | 8 entries | user-001 (A) to user-008 (D); user-005 locked, user-008 disabled |
| `liveSessions` | 12 entries | SES-001 to SES-012; SES-004/007/010/011 terminated; remaining active |
| `iocs` | 15 entries | IOC-001 to IOC-015; types: ip(5)/domain(3)/hash(3)/cve(3)/url(2); sources: ThreatFox/AlienVault OTX/VirusTotal/NVD/MISP/Suricata/Shodan/PhishTank/Internal EDR/Internal SIEM |
| `auditLogs` | 15 seed entries | seed-001 to seed-015; actions: auth.login/logout, alert.status_change, incident.status_change/assign, case.create/update/status_change |

### 4.2 `src/data/mockDRPFeeds.ts`

| Field | Description |
|-------|-------------|
| 6 signals | DRP-001 to DRP-006 |
| Types | brand_mention/credential_exposure/domain_spoof/data_leak |
| Sources | Twitter/dark_web/Reddit/News/Pastebin |
| Statuses | new/reviewed/dismissed |

### 4.3 `src/data/mockToolStatus.ts`

7 integration statuses: Wazuh (online/EDR), Suricata (online/IDS), Zeek (online/IDS), Kafka (delayed/BUS), OpenSearch (online/SIEM), MISP (offline/INTEL), TheHive (online/CASE)

### 4.4 `src/mocks/messages-calendar-store.tsx` — seed conversations/messages/events

| Type | Count | Notes |
|------|-------|-------|
| Users (SOCTeamMember) | 5 | user-001 to user-005 (Abhinav, Marcus, Sarah, Priya, Elena) |
| Conversations | 8 | 4 groups (soc-ops, war-room, threat-intel, leadership) + 4 DMs |
| Messages | ~40+ | Seeded across all conversations |
| Calendar Events | 4 | evt-001 to evt-004 |
| Active Call | 1 | evt-001 INC-001 War Room Call, 4 participants |

### 4.5 Inline page-level mock data (not backed by any service)

| Page | Mock data | Impact |
|------|-----------|--------|
| `Dashboard.tsx` | `TOP_THREATS` (5 rows) | Needs `GET /api/v1/threat-intel/top-threats` |
| `Alerts.tsx` | `DeceptionSection` (8 traps, 3 triggered, 2 sessions, 3-row table) | Needs `GET /api/v1/deception/summary` |
| `IntruderLive.tsx` | `MOCK_SESSIONS`, `MOCK_BLOCKED`, `MOCK_COMMANDS`, `MOCK_NETWORK`, `MOCK_FILES` | All need API endpoints |
| `ThreatIntel.tsx` | `THREAT_ACTORS` (6 actors), `BASE_CVES` (10 entries with random CVSS interval) | Need `GET /api/v1/intel/threat-actors`, `GET /api/v1/intel/cves` |
| `MalwareLab.tsx` | `MOCK_HISTORY` (8 entries), all result tabs hardcoded | Need full malwarelab API |
| `ForensicsLab.tsx` | `MOCK_HISTORY` (6 entries), `MOCK_CASES` dropdown, all result tabs hardcoded | Need full forensics API |
| `AssetDetail.tsx` | `MOCK_ASSETS` (4), `MOCK_ALERTS_AST001`, `MOCK_INCIDENTS_AST001`, `MOCK_CVES` (5), `MOCK_ACTIVITY` (10) | Need per-asset sub-resource APIs |
| `IncidentDetail.tsx` | `MOCK_INCIDENTS` (5), `MOCK_ASSETS_DEFAULT`, `MOCK_EVIDENCE_DEFAULT`, `MOCK_TIMELINE` (8), `MOCK_NOTES_DEFAULT` (2), `DEFAULT_TASKS` (7) | Need incident sub-resource APIs |
| `CaseDetail.tsx` | `MOCK_CASES` (3), `MOCK_EVIDENCE_DEFAULT`, `MOCK_MALWARE_RESULTS`, `MOCK_FORENSICS_RESULTS` | Need case sub-resource APIs |
| `Reports.tsx` | Mock IOC summary (247/89/14/31), Top Actors (4), Report history (4) | Need reports KPI + history APIs |
| `AuditDetailPanel.tsx` | `MOCK_IPS`, `MOCK_GEO`, `ACTOR_NAME` maps (all hardcoded) | These need to be resolved from JWT/session data |
| `Topbar.tsx` | `MOCK_NOTIFICATIONS` (4 entries) | Needs `GET /api/v1/notifications` + WebSocket push |

---

## SECTION 5 — LOCALSTORAGE KEYS INVENTORY

All `localStorage` and `sessionStorage` keys used by EYE frontend.

| Key | Storage | Type | Written by | Read by | Purpose |
|-----|---------|------|------------|---------|---------|
| `eye_jwt` | localStorage | `string` (JWT) | `authService`, Login page | `authService.getCurrentUser()`, `authService.getCurrentRole()`, Topbar logout | Authentication token |
| `eye_llm_config` | localStorage | `LLMConfig` JSON | `llmService.setConfig()`, Settings page | `llmService.getConfig()` | AI provider/model/endpoint config |
| `eye_ai_config` | localStorage | AI config JSON | Settings page AI section | `AICopilot.tsx` (reads provider name), `llmService` | Expanded AI config (provider, localModel, contextWindow, apiKey, model, orgId, maxTokens, temperature, assistLevel) |
| `eye_org_config` | localStorage | `OrgConfig` JSON | `orgConfigService.set()`, SetupWizard | `orgConfigService.get()`, Sidebar, AppShell | Org configuration (name, domains, IPs, social handles) |
| `eye_mock_enabled` | localStorage | `string` ("true"/"false") | `MockToggle.tsx` | `llmService.generate()` | Toggles mock AI responses; if !== 'false', mock mode is ON |
| `eye_nerd_api_key` | localStorage | `string` | Settings page | `nerdService` | NERD CESNET IP reputation API key |
| `eye_theme` | localStorage | `string` ("dark"/"light") | Settings > Appearance | `useTheme` hook | UI theme preference |
| `ts_warroom_pos` | localStorage | `{x,y}` JSON | `WarRoomFloat.tsx` (drag position) | `WarRoomFloat.tsx` | Persists war room widget drag position |
| `ts_login_at` | sessionStorage | `string` (timestamp) | Login page | Settings > Sessions | Login timestamp — **stale key, needs renaming to `eye_login_at`** |

**Backend actions for each key:**
- `eye_jwt`: Replace with `HttpOnly` cookie or short-lived JWT + refresh token. Store session server-side in `sessions` table.
- `eye_llm_config` + `eye_ai_config`: Migrate to `GET/PATCH /api/v1/settings/ai-config` persisted in user preferences table.
- `eye_org_config`: Migrate to `GET /api/v1/org/config` backed by `org_config` table; keep CustomEvent `eye_org_config_changed` as local reactivity signal.
- `eye_mock_enabled`: Dev-only toggle, remove in production.
- `eye_nerd_api_key`: Migrate to server-side secret; expose proxy endpoint `GET /api/v1/nerd/ip/:ip`.
- `eye_theme`: Fine to keep in localStorage.
- `ts_warroom_pos`: Fine to keep in localStorage (UI state only).
- `ts_login_at`: Rename to `eye_login_at`; or derive from JWT `iat` claim.

---

## SECTION 6 — WEBSOCKET REQUIREMENTS

The following features require real-time push from server to client.

| Feature | Current mock | Required WebSocket channel | Payload type | Priority |
|---------|-------------|---------------------------|--------------|----------|
| Intruder Live sessions | `setInterval` in component (`_generateRandomEvent()`) | `ws://…/api/v1/intruder/feed` | `LiveSession` | High |
| Chat/Collaboration messages | React Context in-memory store | `ws://…/api/v1/conversations/:id/stream` | `Message` | High |
| Notifications (bell icon) | `MOCK_NOTIFICATIONS` static array | `ws://…/api/v1/notifications/stream` | `Notification` | High |
| War Room live timer | `setInterval` in `WarRoomFloat` (client-side only) | `ws://…/api/v1/war-room/:id/stream` | `WarRoomEvent` | Medium |
| Malware/Forensics job status | 2–2.5s `setTimeout` mock | `ws://…/api/v1/jobs/:id/status` | `JobStatusUpdate` | Medium |
| Report generation status | `setTimeout` mock in `reportService` (QUEUED→PROCESSING→DELIVERED) | `ws://…/api/v1/reports/jobs/:id/status` | `ReportStatusUpdate` | Medium |
| CVE CVSS score updates | `setInterval` bumps randomly every 30s | Polling `GET /api/v1/intel/cves` acceptable | — | Low |
| Dashboard sensor health | `mockData.dashboard.sensorHealth` static | `ws://…/api/v1/dashboard/feed` | `DashboardUpdate` | High |
| Alert real-time feed | None (full page reload) | `ws://…/api/v1/alerts/feed` | `Alert` | High |
| Deception trigger events | None (static triggers in mock) | `ws://…/api/v1/deception/triggers/feed` | `DeceptionTrigger` | Medium |
| Active call widget duration | `setInterval` in `LiveCallWidget` (local) | `ws://…/api/v1/calendar/events/:id/stream` or keep client-side | — | Low |

**Recommended WebSocket architecture:** Single authenticated WebSocket connection per client (multiplexed), using a channel subscription model:

```
SUBSCRIBE { channel: "alerts", orgId: "..." }
SUBSCRIBE { channel: "conversations", conversationId: "conv-soc-ops" }
SUBSCRIBE { channel: "intruder" }
SUBSCRIBE { channel: "notifications", userId: "user-001" }
```

Authentication: send `eye_jwt` as the first message after WS open, or via `?token=` query param (switch to `HttpOnly` cookie in production).

---

## SECTION 7 — EYE AI REQUIREMENTS

EYE AI (the AI Intelligence Engine) is used in the following places across the platform. The backend must expose a unified `/api/v1/ai/*` proxy to avoid CORS, key exposure, and to enforce RBAC.

### 7.1 Current `llmService` abstraction

**File:** `src/services/llmService.ts`
**Providers supported:** `local_llama` (Ollama at `http://localhost:11434/api/generate`), `openai`, `anthropic`, `mistral`, `groq`, `gemini`
**Config stored in:** `eye_llm_config` localStorage (provider, model, endpoint, apiKey)
**Mock mode:** if `eye_mock_enabled !== 'false'` → returns `'[MOCK AI] ' + prompt.slice(0, 100) + '...'` after 1.2s delay
**Real providers implemented:** Ollama, OpenAI, Anthropic (Mistral/Groq/Gemini throw "not yet implemented")

**Model display names:**
```
local_llama → 'EYE Local Engine'
openai      → 'OpenAI'
anthropic   → 'Anthropic'
mistral     → 'Mistral'
groq        → 'Groq'
gemini      → 'Google Gemini'
```

### 7.2 AI usage per page/component

| Component | Call type | Prompt type | Displayed as |
|-----------|-----------|-------------|--------------|
| `AIBriefPanel.tsx` (Dashboard) | `llmService.generate(BRIEF_PROMPT, system)` | 3-sentence SOC threat brief | "AI THREAT BRIEF" panel; shows provider name badge |
| `AICopilot.tsx` (global) | `llmService.generate(input, systemPrompt)` | Page-context chat; 10 different context prompts | Right-side drawer chat with confidence/accept/dismiss |
| `ThreatIntel.tsx` → DRP tab | `llmService.generate(...)` | DRP signal AI brief | Per-signal AI analysis text |
| `Assets.tsx` | `llmService.generate(...)` | Asset risk assessment | Asset detail panel AI assessment |
| `Deception.tsx` → detail panel | `llmService.generate(...)` | Attacker profile from triggers | "AI Attacker Profile" section |
| `Deception.tsx` → recommendations | `llmService.generate(...)` | Defence recommendations | "AI Defence Recommendations" section |
| `Reports.tsx` | `llmService.generate(...)` | Executive summary from KPIs | "AI Executive Summary" section |
| `AuditLogs.tsx` | `llmService.generate(...)` | Anomaly detection across log entries | "AI Anomaly Detection" section |
| `MalwareLab.tsx` → AI Summary tab | static text + "Request Deep Analysis" | Static mock; deep analysis triggers confirm dialog | AI Summary tab |
| `ForensicsLab.tsx` → AI Summary tab | static text + MITRE tags | Static mock | AI Summary tab |

### 7.3 AICopilot context routing (`src/components/ui/AICopilot.tsx`)

`getPageContext(pathname)` maps routes to context names. Suggested prompts per context:

| Route | Context | Sample prompts |
|-------|---------|----------------|
| `/dashboard` | Dashboard | "What is our current threat score?", "Summarise active incidents" |
| `/alerts` | Alerts | "Which alerts need immediate attention?", "Show me false positive patterns" |
| `/incidents` | Incidents | "Suggest containment steps for INC-001", "Which incidents are overdue?" |
| `/malwarelab` | MalwareLab | "What does this sample do?", "Are there known C2 IPs?" |
| `/forensics` | Forensics | "Summarise the memory dump findings", "What's the chain of custody?" |
| `/assets` | Assets | "Which assets have critical exposure?", "Assess risk for srv-web-02" |
| `/intruder` | Intruder Live | "What TTPs is the attacker using?", "Recommend containment actions" |
| `/cases` | Cases | "Summarise CASE-001 status", "What evidence is still needed?" |
| `/threat-intel` | Threat Intelligence | "What campaigns is IOC-001 linked to?", "Summarise APT28 TTPs" |
| `/deception` | Deception | "Which honeypots have been triggered?", "Profile the attacker in DEC-001" |

### 7.4 Backend AI proxy requirements

All AI calls must be proxied through the backend to:
1. Avoid exposing API keys to the browser
2. Enforce RBAC (minimum clearance C for all AI features)
3. Log all AI calls to `audit_logs` (action: `ai.generate`)
4. Support rate limiting per user
5. Support provider switching without frontend deploys

**Unified AI endpoint:**

```
POST /api/v1/ai/generate
{
  "context": "dashboard_brief" | "alert_analysis" | "incident_summary" | ...,
  "prompt": "...",
  "systemPrompt": "...",
  "provider": "local_llama" | "openai" | "anthropic" | ...,  // optional override
  "model": "llama3.2" | "gpt-4o-mini" | "claude-haiku-4-5-20251001" | ...
}
→ { "response": "..." }
```

For EYE Local Engine (Ollama): the backend should proxy to the configured Ollama endpoint. For cloud providers: use server-stored API keys from org settings.

**Anthropic model note:** current code uses `claude-haiku-4-5-20251001` as default — verify this is the correct model ID at implementation time.

---

## SECTION 8 — AUDIT ACTION STRINGS

Complete catalogue of all `auditService.emit` action strings observed across the codebase. These become the canonical `action` enum for the `audit_logs` table.

### Authentication
- `auth.login`
- `auth.logout`

### Alerts
- `alert.created`
- `alert.status_change` (metadata: `{ from, to }`)
- `alert.bulk_resolve`
- `alert.bulk_escalate`
- `alert.bulk_assign` (metadata: `{ assignTo }`)
- `alert.bulk_export`

### Incidents
- `incident.created`
- `incident.status_change` (metadata: `{ from, to }`)
- `incident.assignment` (metadata: `{ assignee }`)
- `incident.closed`
- `incident.note_added`
- `incident.updated`
- `incident.assign` (alias for assignment)

### Cases
- `case.create`
- `case.update`
- `case.status_change` (metadata: `{ from, to }`)
- `case.opened`
- `case.evidence_added`
- `case.closed`
- `case.note_added`

### Assets
- `asset.added`
- `asset.isolated`
- `asset.risk_changed`
- `asset.linked_to_incident`

### War Room
- `warroom.started`
- `warroom.ended`

### Reports
- `report.generated`
- `report.sent`

### Malware Lab
- `malwarelab.escalate_to_incident`
- `malwarelab.confirm_threat`
- `malwarelab.mark_false_positive`

### Forensics Lab
- `forensicslab.export_evidence`
- `forensicslab.accept_findings`
- `forensicslab.flag_review`
- `forensicslab.link_to_incident`

### Response Actions
- `response.block_ip` (metadata: `{ target }`)
- `response.isolate_host` (metadata: `{ target }`)
- `response.kill_process` (metadata: `{ target }`)
- `response.mark_resolved` (metadata: `{ target }`)
- `response.unblock_ip`

### Deception
- `deception.deploy` (metadata: `{ name, type }`)
- `deception.attacker_contained` (metadata: `{ blockedIPs }`)
- `deception.toggle_status` (metadata: `{ newStatus }`)

### Identity
- `identity.lock_toggle` (metadata: `{ newStatus }`)
- `identity.temp_promotion_expired` (metadata: `{ revertedTo, from }`)
- `identity.promote_temp`
- `identity.user_created`
- `identity.role_change`
- `identity.reset_password`

### Intruder Live / Sessions
- `session.terminate`
- `session.block_ip`
- `session.unblock_ip`

### Threat Intel
- `ioc.tag` (metadata: `{ tag }`)
- `intel.ioc_add_denied` (metadata: `{ reason }`)
- `intel.ioc_add`
- `intel.drp_escalate`
- `intel.drp_mark_reviewed`
- `intel.drp_dismiss`
- `intel.hunt_deployed`

### AI
- `ai.generate` (to be added when proxying through backend)

### Audit
- `audit.flagged` (metadata: `{ reason }`)

---

## SECTION 9 — BUILD PRIORITY ORDER

Recommended implementation order for the backend, based on which pages are most critical for the platform to function and which blocks the most downstream features.

### Sprint 1 — Foundation (must ship first; everything else depends on this)

1. **Auth service** (`POST /api/v1/auth/login`, `/logout`, `/refresh`)
   - JWT issuance and validation
   - RBAC middleware (clearance levels A–E)
   - `users` table seeded with 8 mock users
   - Session tracking in `sessions` table
   - **Unblocks:** every other endpoint

2. **Org config** (`GET /api/v1/org/config`, `POST /api/v1/org/setup`, `PATCH /api/v1/settings/org`)
   - `org_config` table
   - Seeded with Coffee Commercial defaults
   - **Unblocks:** SetupWizard, Settings, NERD service

3. **Audit log write path** (`POST /api/v1/audit` or internal service method)
   - `audit_logs` table
   - All other endpoints call this internally
   - **Unblocks:** compliance, AuditLogs page

### Sprint 2 — Core SOC Workflow

4. **Alerts** (full CRUD: `GET /alerts`, `GET /alerts/:id`, `POST /alerts`, `PATCH /alerts/:id/status`, `POST /alerts/bulk`, `GET /alerts/sources`)
   - `alerts` table seeded with 15 entries
   - Filters: severity, status, source, q, page, sortBy, sortOrder
   - **Unblocks:** Dashboard metrics, Incidents (alertIds linking), ThreatIntel (escalate-to-alert)

5. **Incidents** (`GET /incidents`, `GET /incidents/:id`, `POST /incidents`, `PATCH /:id/status`, `PATCH /:id/assign`)
   - `incidents` table + `incident_timeline` + `incident_alerts` junction
   - Seeded with 3 entries (INC-001 to INC-003)
   - **Unblocks:** Cases (incidentIds linking), IncidentDetail, Dashboard active incidents widget

6. **Cases** (`GET /cases`, `GET /cases/:id`, `POST /cases`, `PATCH /:id/status`)
   - `cases` + `case_incidents` + `case_updates` tables
   - Seeded with 3 entries (CASE-001 to CASE-003)
   - Row-level RBAC: Level C sees own only
   - **Unblocks:** CaseDetail, Files (evidence linking)

7. **Dashboard summary** (`GET /api/v1/dashboard/summary`)
   - Aggregates from `alerts`, `incidents`, sensor telemetry
   - Returns `DashboardSummary` shape
   - **Unblocks:** Dashboard page fully functional

### Sprint 3 — Assets, Identity, Servers

8. **Assets** (`GET /assets`, `GET /assets/:id`, `POST /assets`, `PATCH /assets/:id`, sub-resource endpoints)
   - `assets` + `asset_risk_history` tables
   - **Unblocks:** AssetDetail, Incidents link-asset, Dashboard network monitor

9. **Servers** (`GET /servers`, `GET /servers/:id`, `GET /servers/:id/metrics`)
   - `servers` table seeded with 10 entries
   - **Unblocks:** Servers page

10. **Identity** (full CRUD: `GET /identity/users`, `PATCH /:id/status`, `PATCH /:id/role`, `POST /:id/reset-password`, `POST /:id/promote-temp`)
    - `users` table mutations, `temp_promotions` table
    - **Unblocks:** Identity page, PromotionTimer

### Sprint 4 — Threat Intelligence & Deception

11. **Threat Intel IOCs** (`GET /intel/iocs`, `POST /intel/iocs`, `PATCH /intel/iocs/:id/tags`, `GET /intel/iocs/export`)
    - `iocs` + `ioc_tags` + `ioc_watchlist` tables seeded with 15 entries
    - **Unblocks:** ThreatIntel IOCs tab, MalwareLab IOC export

12. **DRP Signals** (`GET /intel/drp`, `PATCH /intel/drp/:id`, `POST /intel/drp/:id/escalate`)
    - `drp_signals` table seeded with 6 entries
    - **Unblocks:** ThreatIntel Digital Risk tab, Dashboard DRP widget

13. **Threat Actors** (`GET /intel/threat-actors`, `POST /:id/hunt`)
    - `threat_actors` table seeded with 6 actors
    - **Unblocks:** ThreatIntel Threat Actors tab

14. **CVEs** (`GET /intel/cves`, `GET /intel/cves/:id/affected-assets`)
    - `cves` table seeded with 10 entries
    - **Unblocks:** ThreatIntel CVE Feed tab

15. **Deception** (`GET /deception`, `POST /deception`, `PATCH /:id/status`, `POST /:id/contain`)
    - `deception_assets` + `deception_triggers` tables seeded with 8 entries
    - **Unblocks:** Deception page, Alerts DeceptionSection

16. **NERD proxy** (`GET /api/v1/nerd/ip/:ip`, `POST /api/v1/nerd/scan`)
    - Proxies to `https://nerd.cesnet.cz/nerd/api/v1/ip/{ip}`; stores key in `org_config.nerd_api_key`
    - **Unblocks:** Dashboard DRP exposed IPs, ThreatIntel IOC search

### Sprint 5 — Labs, Intruder, Audit

17. **Audit Logs read path** (`GET /audit`, `GET /audit/:id`, `POST /audit/:id/flag`, `GET /audit/export`)
    - `audit_logs` table must already have data from Sprint 1–4
    - **Unblocks:** AuditLogs page (Level A only)

18. **Intruder Live** (`GET /intruder/sessions`, `GET /:id`, `POST /:id/terminate`, `GET/POST /blocked-ips`)
    - `live_sessions` + `blocked_ips` tables seeded with 12 entries
    - WebSocket feed for real-time events
    - **Unblocks:** IntruderLive page

19. **Malware Lab** (`POST /malwarelab/submit`, `GET /jobs/:id/result`, `GET /history`)
    - `malware_jobs` table; integration with Cuckoo/CAPE or similar sandbox
    - Static analysis: YARA, PE headers, hash lookup
    - **Unblocks:** MalwareLab page

20. **Forensics Lab** (`POST /forensics/submit`, `GET /jobs/:id/result`, `GET /history`, `POST /:id/export`)
    - `forensic_jobs` table; integration with Volatility 3, Sigma, Plaso
    - **Unblocks:** ForensicsLab page

### Sprint 6 — Collaboration, Reports, Files, Settings

21. **Collaboration/Messages** (`GET/POST /conversations`, `GET/POST /conversations/:id/messages`, WebSocket)
    - `conversations` + `messages` + `message_mentions` + `conversation_participants` tables
    - Seeded with 8 conversations, ~40 messages
    - **Unblocks:** Messages page, ScheduleCallModal, LiveCallWidget

22. **Calendar** (`GET/POST /calendar/events`, `PATCH /:id`, `DELETE /:id`)
    - `calendar_events` + `calendar_attendees` tables seeded with 4 events
    - **Unblocks:** Calendar page, ScheduleCallModal

23. **Reports** (`POST /reports/generate`, `GET /reports/history`, `GET /reports/kpis`)
    - `report_jobs` table; PDF/CSV generation server-side
    - **Unblocks:** Reports page

24. **Files** (`GET /files`, `GET /files/:id/download`, `POST /files`, `DELETE /files/:id`)
    - `files` table; S3/object storage integration for uploads
    - Clearance-gated download
    - **Unblocks:** Files page, MalwareLab/ForensicsLab export linking

25. **Settings (profile, sessions, API keys, invite)** (all `GET/PATCH /settings/*` endpoints)
    - **Unblocks:** Settings page full functionality

26. **War Room** (`POST /war-room/start`, `DELETE /war-room/:id`, WebSocket)
    - `war_rooms` table; links to incident + conversation
    - **Unblocks:** WarRoomFloat widget, IncidentDetail Start War Room

### Sprint 7 — EYE AI Proxy & Notifications

27. **EYE AI proxy** (`POST /api/v1/ai/generate`, context-specific variants)
    - Proxy to Ollama (local) or cloud providers
    - Server-stored API keys from org config
    - RBAC: C+ for all AI features
    - Audit log every AI call
    - **Unblocks:** AIBriefPanel, AICopilot, all AI summary features across pages

28. **Notifications WebSocket** (`GET /api/v1/notifications`, `PATCH /notifications/read-all`, `WS /api/v1/notifications/stream`)
    - Feeds from: new alerts (critical/high), incident status changes, deception triggers, system events
    - **Unblocks:** Topbar notification bell (currently 4 static mock entries)

---

## APPENDIX A — AUTHENTICATION FLOW

**Current mock implementation:**
```
localStorage.setItem('eye_jwt', 'eye-jwt-level-A')  // on login
```

**Mock token → user mapping (in `authService.ts`):**
| Token | Role | User | Name |
|-------|------|------|------|
| `eye-jwt-level-A` | A | user-001 | Abhinav Kadam |
| `eye-jwt-level-B` | B | user-002 | Sarah Chen |
| `eye-jwt-level-C` | C | user-003 | Marcus Rowe |
| `eye-jwt-level-D` | D | user-004 | Guest D |
| `eye-jwt-level-E` | E | user-005 | Guest E |
| `eye-jwt-analyst-C` | C | user-006 | Analyst Account |

**Target implementation:**
- JWT payload should include: `{ sub: userId, role: 'A', name: '...', email: '...', iat, exp }`
- JWT stored in `eye_jwt` localStorage key (or migrate to `HttpOnly` cookie)
- All API requests send `Authorization: Bearer <token>` header
- `authService.getCurrentUser()` should decode JWT locally (no API call needed for user info)
- `authService.hasMinimumRole(required)` compares role ranks: A=5, B=4, C=3, D=2, E=1

---

## APPENDIX B — PAGINATION CONTRACT

All list endpoints use this standard pagination response shape (matches current mock service implementation):

```typescript
{
  data: T[];
  pagination: {
    page: number;        // 1-indexed
    pageSize: number;    // items per page
    total: number;       // total matching items
    totalPages: number;  // Math.max(1, Math.ceil(total / pageSize))
  }
}
```

Standard query params: `page` (default 1), `pageSize` (varies by resource, see Section 1), `sortBy`, `sortOrder` (asc/desc)

---

## APPENDIX C — RBAC ENFORCEMENT MATRIX

| Feature | E | D | C | B | A |
|---------|---|---|---|---|---|
| View Dashboard | ✓ | ✓ | ✓ | ✓ | ✓ |
| View Alerts | ✓ | ✓ | ✓ | ✓ | ✓ |
| Create Alert | — | ✓ | ✓ | ✓ | ✓ |
| Change Alert Status | — | — | ✓ | ✓ | ✓ |
| View Incidents | — | ✓ | ✓ | ✓ | ✓ |
| Create Incident | — | — | — | ✓ | ✓ |
| Assign / Change Incident Status | — | — | — | ✓ | ✓ |
| View Cases (own) | — | — | ✓ | ✓ | ✓ |
| Create Case | — | — | — | ✓ | ✓ |
| View Intruder Live | — | — | ✓ | ✓ | ✓ |
| Kill Session / Block IP | — | — | — | ✓ | ✓ |
| View Threat Intel | — | — | ✓ | ✓ | ✓ |
| Add IOC | — | — | ✓ | ✓ | ✓ |
| Tag IOC | — | — | — | ✓ | ✓ |
| MalwareLab | — | — | ✓ | ✓ | ✓ |
| Forensics Lab | — | — | ✓ | ✓ | ✓ |
| View Assets | — | — | ✓ | ✓ | ✓ |
| Isolate Asset | — | — | — | ✓ | ✓ |
| View Deception | — | — | ✓ | ✓ | ✓ |
| Deploy Deception | — | — | — | ✓ | ✓ |
| View Identity | — | — | ✓ | ✓ | ✓ |
| Lock/Unlock/Promote Users | — | — | — | — | ✓ |
| View Collaboration | ✓ | ✓ | ✓ | ✓ | ✓ |
| View Calendar | ✓ | ✓ | ✓ | ✓ | ✓ |
| View Files | — | — | — | ✓ | ✓ |
| View Audit Logs | — | — | — | — | ✓ |
| View/Edit Settings | — | — | — | — | ✓ |
| View Reports | — | — | — | ✓ | ✓ |
| Response Actions (block/isolate) | — | Block IP | Isolate Host | Kill Process | All |
| Flag Audit Entry | — | — | — | ✓ | ✓ |

---

## APPENDIX D — INTEGRATION POINTS (Third-Party)

| Integration | Current state | Backend action needed |
|-------------|---------------|----------------------|
| **NERD CESNET** (`nerd.cesnet.cz`) | Direct browser fetch in `nerdService.ts` with key from localStorage | Proxy via `/api/v1/nerd/*`; store key in `org_config.nerd_api_key` encrypted |
| **Ollama / EYE Local Engine** | Direct browser fetch to `http://localhost:11434` | Configurable: local users point directly; remote users proxy via backend |
| **OpenAI** | Direct browser fetch with key from localStorage | Proxy via `/api/v1/ai/generate`; store key in `org_config` |
| **Anthropic** | Direct browser fetch with key from localStorage | Same proxy pattern |
| **Mistral / Groq / Gemini** | Frontend throws "not yet implemented" | Implement in backend AI proxy |
| **Google Meet** | Fake URLs (`https://meet.google.com/...`) | Integrate with Google Calendar API to create real Meet links |
| **Wazuh** | Tool status display only (`TOOL_STATUS` mock) | Integrate via Wazuh REST API (`GET /api/v1/integrations/wazuh/status`) |
| **Suricata** | Source tag in alerts | Ingest via Suricata EVE JSON log feed |
| **Zeek** | Source tag in alerts | Ingest via Zeek log feed |
| **MISP** | Listed in tool status as "offline" | Integrate MISP REST API for IOC sharing |
| **Volatility 3** | Display text in ForensicsLab | Backend forensic analysis engine |
| **Sigma** | Display text in ForensicsLab | Rule-based detection on log artifacts |
| **Plaso** | Display text in ForensicsLab | Timeline extraction from disk/memory artifacts |

---

*Document generated: 2026-03-22*
*Source: Full read of all frontend source files in `/Users/abhinavmac/Downloads/threatsaga/frontend/src/`*
*Platform: EYE Security Operations Platform by Abhinav Kadam*

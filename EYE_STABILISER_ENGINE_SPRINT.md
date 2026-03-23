# EYE — STABILISER ENGINE SPRINT
**Status:** PENDING
**Location:** Frontend only (src/utils/stabiliser/)
**Goal:** Single normalisation layer between all data sources and frontend.
**Rule:** Do NOT change any page layouts or component structure. Only data flow.

---

## ARCHITECTURE

```
MOCK ENGINE (backend port 8000, mock seeds)
         ↓
    [ STABILISER ENGINE ]  ← lives in frontend
         ↓
    FRONTEND COMPONENTS

REAL DATA HUB (backend port 8000, real DB + sensors)
         ↓
    [ STABILISER ENGINE ]  ← same engine, same output
         ↓
    FRONTEND COMPONENTS
```

Toggle controls the SOURCE. Stabiliser always guarantees clean output regardless of source.

---

## STEP 1 — CREATE STABILISER FOLDER STRUCTURE

```
src/utils/stabiliser/
├── index.ts          ← main entry, exports everything
├── base.ts           ← shared helpers
├── alerts.ts         ← alert normaliser
├── incidents.ts      ← incident normaliser
├── cases.ts          ← case normaliser
├── assets.ts         ← asset normaliser
├── users.ts          ← user/identity normaliser
├── deception.ts      ← deception/trap normaliser
├── intruder.ts       ← intruder session normaliser
├── intel.ts          ← IOC/DRP/CVE normaliser
├── servers.ts        ← server normaliser
├── audit.ts          ← audit log normaliser
├── notifications.ts  ← notification normaliser
├── collaboration.ts  ← conversation/message normaliser
├── calendar.ts       ← calendar event normaliser
├── files.ts          ← file entry normaliser
├── reports.ts        ← report normaliser
└── dashboard.ts      ← dashboard summary normaliser
```

---

## STEP 2 — CREATE base.ts

```typescript
// src/utils/stabiliser/base.ts

/**
 * EYE Stabiliser Engine — Base Helpers
 * All normalisation utilities live here.
 */

/** Extract array from any API response shape */
export function extractArray<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[];
  if (response && typeof response === 'object') {
    const r = response as Record<string, unknown>;
    if (Array.isArray(r.data)) return r.data as T[];
    if (Array.isArray(r.results)) return r.results as T[];
    if (Array.isArray(r.items)) return r.items as T[];
  }
  return [];
}

/** Extract single object from any API response shape */
export function extractObject<T>(response: unknown, fallback: T): T {
  if (!response) return fallback;
  if (typeof response !== 'object' || Array.isArray(response)) return fallback;
  const r = response as Record<string, unknown>;
  if (r.data && typeof r.data === 'object' && !Array.isArray(r.data)) {
    return r.data as T;
  }
  return response as T;
}

/** Capitalise first letter, lowercase rest */
export function capitalise(str: unknown): string {
  if (!str || typeof str !== 'string') return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/** Title case — every word capitalised */
export function titleCase(str: unknown): string {
  if (!str || typeof str !== 'string') return '';
  return str.split(' ').map(capitalise).join(' ');
}

/** Safe string — never undefined/null */
export function safeStr(val: unknown, fallback = ''): string {
  if (val === null || val === undefined) return fallback;
  return String(val);
}

/** Safe number — never NaN */
export function safeNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return isNaN(n) ? fallback : n;
}

/** Safe array — never undefined */
export function safeArr<T>(val: unknown): T[] {
  if (Array.isArray(val)) return val as T[];
  return [];
}

/** Safe bool */
export function safeBool(val: unknown, fallback = false): boolean {
  if (val === null || val === undefined) return fallback;
  return Boolean(val);
}

/** Normalise severity to standard values */
export function normaliseSeverity(val: unknown): 'critical' | 'high' | 'medium' | 'low' | 'info' {
  const s = String(val || '').toLowerCase();
  if (s === 'critical' || s === 'crit') return 'critical';
  if (s === 'high') return 'high';
  if (s === 'medium' || s === 'med' || s === 'moderate') return 'medium';
  if (s === 'low') return 'low';
  if (s === 'info' || s === 'informational') return 'info';
  return 'medium'; // safe default
}

/** Normalise status with a map of accepted values */
export function normaliseStatus<T extends string>(
  val: unknown,
  accepted: T[],
  fallback: T
): T {
  const s = String(val || '').toLowerCase();
  const match = accepted.find(a => a.toLowerCase() === s);
  return match || fallback;
}

/** Normalise timestamp to ISO string */
export function normaliseDate(val: unknown): string {
  if (!val) return new Date().toISOString();
  try {
    return new Date(String(val)).toISOString();
  } catch {
    return new Date().toISOString();
  }
}

/** Pagination — always returns full pagination object */
export function normalisePagination(response: unknown) {
  const r = response as Record<string, unknown>;
  const pagination = (r?.pagination || {}) as Record<string, unknown>;
  return {
    page: safeNum(pagination.page, 1),
    pageSize: safeNum(pagination.pageSize, 25),
    total: safeNum(pagination.total, 0),
    totalPages: safeNum(pagination.totalPages, 1),
  };
}

/** Log what stabiliser had to fix (dev only) */
export function stabiliserLog(model: string, field: string, original: unknown, fixed: unknown) {
  if (import.meta.env.DEV) {
    console.debug(`[STABILISER] ${model}.${field}: ${JSON.stringify(original)} → ${JSON.stringify(fixed)}`);
  }
}
```

---

## STEP 3 — CREATE alerts.ts

```typescript
// src/utils/stabiliser/alerts.ts
import { extractArray, normaliseSeverity, normaliseStatus, safeStr, safeNum, safeArr, normaliseDate, normalisePagination } from './base';

export interface Alert {
  id: string;
  timestamp: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  title: string;
  description: string;
  source: string;
  asset: string;
  status: 'new' | 'triaged' | 'escalated' | 'resolved' | 'false_positive';
  confidence: number;
  tags: string[];
  incidentId: string | null;
  mitreTactics: string[];
  createdBy: string;
}

export function normaliseAlert(raw: unknown): Alert {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.alert_id, `ALT-${Date.now()}`),
    timestamp: normaliseDate(r?.timestamp || r?.created_at || r?.time),
    severity: normaliseSeverity(r?.severity || r?.level || r?.priority),
    title: safeStr(r?.title || r?.name || r?.message, 'Untitled Alert'),
    description: safeStr(r?.description || r?.details || r?.msg, ''),
    source: safeStr(r?.source || r?.sensor || r?.origin, 'Unknown'),
    asset: safeStr(r?.asset || r?.host || r?.hostname || r?.ip, 'Unknown'),
    status: normaliseStatus(r?.status || r?.state, 
      ['new', 'triaged', 'escalated', 'resolved', 'false_positive'], 'new'),
    confidence: safeNum(r?.confidence || r?.score, 80),
    tags: safeArr<string>(r?.tags || r?.labels || r?.categories),
    incidentId: r?.incidentId ? safeStr(r.incidentId) : 
                r?.incident_id ? safeStr(r.incident_id) : null,
    mitreTactics: safeArr<string>(r?.mitreTactics || r?.mitre_tactics || r?.tactics),
    createdBy: safeStr(r?.createdBy || r?.created_by || r?.user, 'system'),
  };
}

export function normaliseAlertList(response: unknown): { data: Alert[]; pagination: ReturnType<typeof normalisePagination> } {
  return {
    data: extractArray(response).map(normaliseAlert),
    pagination: normalisePagination(response),
  };
}
```

---

## STEP 4 — CREATE incidents.ts

```typescript
// src/utils/stabiliser/incidents.ts
import { extractArray, normaliseSeverity, normaliseStatus, safeStr, safeArr, normaliseDate, normalisePagination } from './base';

export interface Incident {
  id: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  status: 'open' | 'investigating' | 'contained' | 'resolved' | 'closed';
  stage: string;
  alertCount: number;
  alertIds: string[];
  assignedTo: string | null;
  mitreTags: string[];
  createdAt: string;
  updatedAt: string;
}

export function normaliseIncident(raw: unknown): Incident {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.incident_id, `INC-${Date.now()}`),
    severity: normaliseSeverity(r?.severity) as 'critical' | 'high' | 'medium' | 'low',
    title: safeStr(r?.title || r?.name, 'Untitled Incident'),
    description: safeStr(r?.description || r?.details, ''),
    status: normaliseStatus(r?.status,
      ['open', 'investigating', 'contained', 'resolved', 'closed'], 'open'),
    stage: safeStr(r?.stage, 'Validate'),
    alertCount: typeof r?.alertCount === 'number' ? r.alertCount :
                typeof r?.alert_count === 'number' ? r.alert_count : 0,
    alertIds: safeArr<string>(r?.alertIds || r?.alert_ids || r?.alerts),
    assignedTo: r?.assignedTo ? safeStr(r.assignedTo) :
                r?.assigned_to ? safeStr(r.assigned_to) : null,
    mitreTags: safeArr<string>(r?.mitreTags || r?.mitre_tags || r?.tactics),
    createdAt: normaliseDate(r?.createdAt || r?.created_at),
    updatedAt: normaliseDate(r?.updatedAt || r?.updated_at || r?.createdAt),
  };
}

export function normaliseIncidentList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseIncident),
    pagination: normalisePagination(response),
  };
}
```

---

## STEP 5 — CREATE assets.ts

```typescript
// src/utils/stabiliser/assets.ts
import { extractArray, safeStr, safeNum, safeArr, normaliseDate, normalisePagination } from './base';

export interface Asset {
  id: string;
  name: string;
  ip: string;
  type: string;
  os: string;
  status: 'Online' | 'Degraded' | 'Offline';
  riskLevel: 'Critical' | 'High' | 'Medium' | 'Low' | 'Normal';
  cpu: number;
  memory: number;
  disk: number;
  alerts: number;
  network: string;
  tags: string[];
  lastSeen: string;
}

function normaliseAssetStatus(val: unknown): Asset['status'] {
  const s = String(val || '').toLowerCase();
  if (s === 'online') return 'Online';
  if (s === 'degraded' || s === 'warning') return 'Degraded';
  if (s === 'offline' || s === 'down') return 'Offline';
  return 'Online';
}

function normaliseRiskLevel(val: unknown): Asset['riskLevel'] {
  const s = String(val || '').toLowerCase();
  if (s === 'critical' || s === 'crit') return 'Critical';
  if (s === 'high') return 'High';
  if (s === 'medium' || s === 'med') return 'Medium';
  if (s === 'low') return 'Low';
  return 'Normal';
}

export function normaliseAsset(raw: unknown): Asset {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.asset_id, `ASSET-${Date.now()}`),
    name: safeStr(r?.name || r?.hostname || r?.host, 'Unknown Asset'),
    ip: safeStr(r?.ip || r?.ip_address || r?.ipv4, '0.0.0.0'),
    type: safeStr(r?.type || r?.asset_type || r?.category, 'Server'),
    os: safeStr(r?.os || r?.operating_system || r?.platform, 'Unknown OS'),
    status: normaliseAssetStatus(r?.status || r?.state),
    riskLevel: normaliseRiskLevel(r?.riskLevel || r?.risk_level || r?.risk || r?.severity),
    cpu: safeNum(r?.cpu || r?.cpu_usage, 0),
    memory: safeNum(r?.memory || r?.memory_usage || r?.ram, 0),
    disk: safeNum(r?.disk || r?.disk_usage, 0),
    alerts: safeNum(r?.alerts || r?.alert_count || r?.openAlerts || r?.open_alerts, 0),
    network: safeStr(r?.network || r?.network_usage || r?.bandwidth, '0 MB/s'),
    tags: safeArr<string>(r?.tags || r?.labels),
    lastSeen: normaliseDate(r?.lastSeen || r?.last_seen || r?.updatedAt),
  };
}

export function normaliseAssetList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseAsset),
    pagination: normalisePagination(response),
  };
}
```

---

## STEP 6 — CREATE users.ts

```typescript
// src/utils/stabiliser/users.ts
import { extractArray, normaliseStatus, safeStr, safeBool, normaliseDate, normalisePagination } from './base';

export interface UserAccount {
  id: string;
  loginId: string;
  name: string;
  email: string;
  role: 'A' | 'B' | 'C' | 'D' | 'E';
  department: string;
  status: 'active' | 'locked' | 'disabled' | 'terminated';
  mfaEnabled: boolean;
  lastLogin: string;
}

function normaliseRole(val: unknown): UserAccount['role'] {
  const s = String(val || '').toUpperCase();
  if (['A', 'B', 'C', 'D', 'E'].includes(s)) return s as UserAccount['role'];
  return 'E';
}

export function normaliseUser(raw: unknown): UserAccount {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.user_id, `user-${Date.now()}`),
    loginId: safeStr(r?.loginId || r?.login_id || r?.username, 'TS-0000'),
    name: safeStr(r?.name || r?.full_name || r?.display_name, 'Unknown User'),
    email: safeStr(r?.email || r?.email_address, 'unknown@eye.io'),
    role: normaliseRole(r?.role || r?.clearance || r?.level),
    department: safeStr(r?.department || r?.dept || r?.team, 'Unknown'),
    status: normaliseStatus(r?.status || r?.state,
      ['active', 'locked', 'disabled', 'terminated'], 'active'),
    mfaEnabled: safeBool(r?.mfaEnabled || r?.mfa_enabled || r?.mfa),
    lastLogin: normaliseDate(r?.lastLogin || r?.last_login || r?.lastActive),
  };
}

export function normaliseUserList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseUser),
    pagination: normalisePagination(response),
  };
}
```

---

## STEP 7 — CREATE remaining normalisers

Create these files following the same pattern:

### cases.ts
Fields: id, name, description, status (open/in_progress/pending_review/closed), assignee, createdAt, updatedAt, incidentIds[], updates[], evidenceLinks[]
Normalise: status capitalisation, safe arrays for incidentIds/updates/evidenceLinks

### deception.ts  
Fields: id, name, type, status (active/triggered/inactive), ip, triggeredBy, triggeredAt, strategy
Normalise: status, type capitalisation, safe defaults for ip/triggeredBy

### intruder.ts
Fields: id, endpoint, user, process, action, severity, timestamp, status (active/terminated), entryPoint
Normalise: severity, status, safe string for entryPoint (this was the toLowerCase crash)

### intel.ts
Fields for IOC: id, indicator, type, confidence, tags[], source, firstSeen, lastSeen, severity, tlp, status
Fields for DRP: id, platform, content, severity, status, detectedAt, url
Fields for CVE: id, cvss, severity, title, description, affected[]
Normalise: all severity fields, status fields, safe arrays

### servers.ts
Fields: id, hostname, ip, os, role, status (online/degraded/offline), cpu, memory, disk, openAlerts, lastSeen, tags[]
Normalise: status (lowercase → lowercase for servers), safe numbers

### notifications.ts
Fields: id, type, title, message, timestamp, read, targetId
Normalise: safe bools, safe strings, normalise date

### collaboration.ts
Fields for Conversation: id, type, name, participants[], lastMessage, lastMessageAt, unreadCount, linkedIncidentId
Fields for Message: id, conversationId, type, authorId, content, timestamp, mentions[]
Normalise: safe arrays for participants/mentions, safe strings

### calendar.ts
Fields: id, title, type, date, startTime, endTime, durationMinutes, attendeeIds[], platform, meetLink, status, severity, createdBy
Normalise: safe arrays for attendeeIds, safe strings, status normalisation

### files.ts
Fields: id, name, uploadedBy, date, size, clearance, category, isNew
Normalise: safe strings, safe bool for isNew, clearance validation

### audit.ts
Fields: id, timestamp, actorId, actorRole, action, targetType, targetId, result, metadata
Normalise: safe strings, result (success/denied/error), safe date

### reports.ts
Fields: id, title, status, requestedBy, requestedAt, format, sections[], recipients[]
Normalise: status (QUEUED/PROCESSING/DELIVERED/FAILED), safe arrays

### dashboard.ts
Fields: threatScore, threatScoreTrend, criticalAlerts, totalAlerts24h, openIncidents, openCases, sensorHealth[], alertsTimeline[]
Normalise: safe numbers, safe arrays for sensorHealth/timeline

---

## STEP 8 — CREATE index.ts (Main Stabiliser)

```typescript
// src/utils/stabiliser/index.ts

export { normaliseAlert, normaliseAlertList } from './alerts';
export { normaliseIncident, normaliseIncidentList } from './incidents';
export { normaliseAsset, normaliseAssetList } from './assets';
export { normaliseUser, normaliseUserList } from './users';
export { normaliseCase, normaliseCaseList } from './cases';
export { normaliseTrap, normaliseTrapList } from './deception';
export { normaliseSession, normaliseSessionList } from './intruder';
export { normaliseIOC, normaliseIOCList, normaliseDRP, normaliseCVE } from './intel';
export { normaliseServer, normaliseServerList } from './servers';
export { normaliseNotification, normaliseNotificationList } from './notifications';
export { normaliseConversation, normaliseMessage } from './collaboration';
export { normaliseEvent, normaliseEventList } from './calendar';
export { normaliseFile, normaliseFileList } from './files';
export { normaliseAuditLog, normaliseAuditList } from './audit';
export { normaliseDashboard } from './dashboard';

// Re-export base utilities
export { extractArray, extractObject, safeStr, safeNum, safeArr } from './base';

/**
 * EYE STABILISER ENGINE
 * 
 * Single normalisation layer between all data sources and frontend.
 * 
 * Data flow:
 * SOURCE (Mock Engine or Real Hub) → apiFetch → STABILISER → Frontend State
 * 
 * Guarantees:
 * - All arrays are always arrays (never undefined)
 * - All strings are always strings (never null)
 * - All status/severity values are always valid enum values
 * - All dates are always valid ISO strings
 * - Field name differences (camelCase vs snake_case) are absorbed
 * - Case differences (online vs Online) are absorbed
 * - Missing fields get safe defaults
 * - No component ever crashes due to unexpected API shape
 */
```

---

## STEP 9 — UPDATE mockConfig.ts (Data Hub Connection)

Update `src/utils/mockConfig.ts` to implement the hub pattern:

```typescript
// src/utils/mockConfig.ts

export type DataSource = 'mock' | 'real';

// Single backend URL — handles both mock and real
export const API_BASE_URL = (import.meta.env as Record<string, string>).VITE_API_URL || 'http://localhost:8000';

// Real data hub URL — when connected to real sensors
export const REAL_HUB_URL = (import.meta.env as Record<string, string>).VITE_REAL_HUB_URL || 'http://localhost:8000';

export const mockConfig = {
  // ... existing config methods ...

  getSource: (): DataSource => {
    const config = mockConfig.get();
    return config.global ? 'mock' : 'real';
  },
};

/**
 * STABILISED apiFetch
 * 
 * Flow:
 * 1. Check mock toggle → set X-Mock-Mode header
 * 2. Call backend (always same URL, header tells backend which source)
 * 3. Pass response through stabiliser
 * 4. Return clean, guaranteed data to component
 * 
 * Components never see raw API data — always stabilised.
 */
export const apiFetch = async <T = unknown>(
  page: PageKey,
  path: string,
  options?: RequestInit,
): Promise<T> => {
  const token = localStorage.getItem('eye_jwt');
  const mockEnabled = mockConfig.isEnabled(page);

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'X-Mock-Mode': mockEnabled ? 'true' : 'false',
        'X-Mock-Page': page,
        'X-Data-Source': mockEnabled ? 'mock' : 'real',
        ...(options?.headers ?? {}),
      },
    });

    if (!res.ok) {
      // Return safe empty structure — never crash
      return { data: [], pagination: { page: 1, pageSize: 25, total: 0, totalPages: 0 } } as T;
    }

    // Raw response — stabiliser will clean it
    return res.json();

  } catch {
    if (!mockEnabled) {
      // LIVE mode, no backend — return empty gracefully
      return { data: [], pagination: { page: 1, pageSize: 25, total: 0, totalPages: 0 } } as T;
    }
    throw new Error(`Mock Engine connection failed. Is backend running on port 8000?`);
  }
};
```

---

## STEP 10 — UPDATE ALL SERVICE FILES TO USE STABILISER

Update each service file to pipe through stabiliser:

### alertService.ts
```typescript
import { normaliseAlertList, normaliseAlert } from '../utils/stabiliser';

list: async (filters?) => {
  const res = await apiFetch('alerts', `/api/v1/alerts?${params}`);
  return normaliseAlertList(res);  // ← stabiliser applied here
},

getById: async (id: string) => {
  const res = await apiFetch('alerts', `/api/v1/alerts/${id}`);
  return normaliseAlert(res);
},
```

### incidentService.ts
```typescript
import { normaliseIncidentList, normaliseIncident } from '../utils/stabiliser';

list: async (filters?) => {
  const res = await apiFetch('incidents', `/api/v1/incidents?${params}`);
  return normaliseIncidentList(res);
},
```

### Apply same pattern to ALL service files:
- alertService.ts → normaliseAlertList / normaliseAlert
- incidentService.ts → normaliseIncidentList / normaliseIncident
- caseService.ts → normaliseCaseList / normaliseCase
- assetService.ts → normaliseAssetList / normaliseAsset
- identityService.ts → normaliseUserList / normaliseUser
- deceptionService.ts → normaliseTrapList / normaliseTrap
- intruderService.ts → normaliseSessionList / normaliseSession
- threatIntelService.ts → normaliseIOCList / normaliseDRP / normaliseCVE
- serverService.ts → normaliseServerList / normaliseServer
- auditService.ts → normaliseAuditList / normaliseAuditLog
- reportService.ts → normalise report data
- dashboardService.ts → normaliseDashboard

---

## STEP 11 — UPDATE PAGES THAT USE DIRECT apiFetch

For pages that call `apiFetch` directly (not via service), wrap with stabiliser:

### Dashboard.tsx
```typescript
import { normaliseDashboard } from '../utils/stabiliser';

dashboardService.getSummary().then(res => setData(normaliseDashboard(res)));
```

### Calendar.tsx
```typescript
import { normaliseEventList } from '../utils/stabiliser';

apiFetch('calendar', '/api/v1/calendar/events')
  .then(res => setEvents(normaliseEventList(res).data));
```

### Files.tsx
```typescript
import { normaliseFileList } from '../utils/stabiliser';

apiFetch('files', '/api/v1/files')
  .then(res => setFiles(normaliseFileList(res).data));
```

---

## STEP 12 — ADD PLUGS FOR REAL DATA HUB

Create `src/utils/dataHub.ts` — future connection point for real sensors:

```typescript
// src/utils/dataHub.ts

/**
 * EYE DATA HUB
 * 
 * When Mock Mode is OFF — frontend connects to real data sources.
 * Each plug connects to a real sensor/integration.
 * All data still passes through Stabiliser before reaching frontend.
 * 
 * CURRENT STATUS: Plugs defined, connections pending backend Phase 2+
 */

export interface DataHubPlug {
  name: string;
  source: string;
  status: 'connected' | 'disconnected' | 'pending';
  endpoint: string;
}

export const DATA_HUB_PLUGS: DataHubPlug[] = [
  { name: 'Wazuh SIEM',       source: 'wazuh',       status: 'pending',      endpoint: '/api/v1/hub/wazuh' },
  { name: 'Suricata IDS',     source: 'suricata',    status: 'pending',      endpoint: '/api/v1/hub/suricata' },
  { name: 'Zeek Network',     source: 'zeek',        status: 'pending',      endpoint: '/api/v1/hub/zeek' },
  { name: 'MISP Threat Intel',source: 'misp',        status: 'pending',      endpoint: '/api/v1/hub/misp' },
  { name: 'VirusTotal',       source: 'virustotal',  status: 'pending',      endpoint: '/api/v1/hub/virustotal' },
  { name: 'NVD CVE Feed',     source: 'nvd',         status: 'pending',      endpoint: '/api/v1/hub/nvd' },
  { name: 'NERD IP Reputation',source: 'nerd',       status: 'pending',      endpoint: '/api/v1/hub/nerd' },
  { name: 'Mock Engine',      source: 'mock',        status: 'connected',    endpoint: '/api/v1' },
];

export function getActivePlugs(): DataHubPlug[] {
  return DATA_HUB_PLUGS.filter(p => p.status === 'connected');
}

export function isHubConnected(): boolean {
  return DATA_HUB_PLUGS.some(p => p.status === 'connected' && p.source !== 'mock');
}
```

---

## VERIFICATION

After all steps complete:

```bash
npx tsc --noEmit
```
Must return zero errors.

Manual test — open every page with MOCK ON:
- [ ] Dashboard — loads, no crash
- [ ] Alerts — 20 alerts showing
- [ ] Incidents — 3 incidents showing
- [ ] Cases — 3 cases showing
- [ ] Intruder Live — sessions showing, no toLowerCase crash
- [ ] Threat Intel — IOCs, DRP, CVEs showing
- [ ] Assets — assets showing, no .bg crash, no .dot crash
- [ ] Deception — traps showing
- [ ] Identity — 8 users showing
- [ ] Servers — servers showing
- [ ] MalwareLab — history showing
- [ ] Forensics — no crash
- [ ] Reports — KPIs showing
- [ ] Audit Log — entries showing
- [ ] Calendar — events showing
- [ ] Files — no .length crash
- [ ] Collaboration — conversations showing

Manual test — MOCK OFF (LIVE):
- [ ] Every page shows clean empty state
- [ ] No crashes, no black screens
- [ ] Backend terminal shows requests hitting correctly

---

## WHAT STABILISER SOLVES FOREVER

| Problem | Before | After |
|---------|--------|-------|
| online vs Online | crash | normalised automatically |
| { data: [...] } vs [...] | crash | extracted automatically |
| undefined .map() | crash | safe empty array returned |
| missing field crash | crash | safe default returned |
| snake_case vs camelCase | crash | absorbed by normaliser |
| New sensor format | crash | add one normaliser rule |
| riskLevel: Critical not in map | crash | mapped automatically |

---
**STABILISER ENGINE SPRINT COMPLETE**
**Every data source → Stabiliser → Frontend. Zero crashes. Forever.**

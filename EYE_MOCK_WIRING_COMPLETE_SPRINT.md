# EYE — SPRINT: COMPLETE MOCK ENGINE WIRING
**Status:** PENDING
**Scope:** Frontend only
**Goal:** Zero hardcoded data in frontend. All data from backend. Toggle works correctly.

---

## RULES FOR THIS SPRINT

- Do NOT change any component layout or UI structure
- Do NOT change any styling except MockToggle
- Do NOT touch backend files
- ONLY do what is listed below, nothing more

---

## TASK 1 — Create dashboardService.ts

Create `src/services/dashboardService.ts`:

```typescript
import { apiFetch } from '../utils/mockConfig';

const PAGE = 'dashboard' as const;

export const dashboardService = {
  getSummary: async () => {
    return apiFetch(PAGE, '/api/v1/dashboard/summary');
  },

  getTimeline: async () => {
    return apiFetch(PAGE, '/api/v1/dashboard/timeline');
  },

  getToolStatus: async () => {
    return apiFetch(PAGE, '/api/v1/integrations/status');
  },

  getTopThreats: async () => {
    return apiFetch(PAGE, '/api/v1/threat-intel/top-threats');
  },

  getDRPSignals: async () => {
    return apiFetch(PAGE, '/api/v1/intel/drp?status=new,reviewed&limit=10');
  },
};
```

---

## TASK 2 — Wire Dashboard.tsx

In `src/pages/Dashboard.tsx`:

1. Remove these imports:
```typescript
// DELETE these lines:
import mockData from '../mocks/mock-data.json';
import { MOCK_DRP_SIGNALS } from '../data/mockDRPFeeds';
import { TOOL_STATUS } from '../data/mockToolStatus';
```

2. Replace all hardcoded data with dashboardService calls:
```typescript
import { dashboardService } from '../services/dashboardService';

// In useEffect or on mount:
const [summary, setSummary] = useState(null);
const [drpSignals, setDrpSignals] = useState([]);
const [toolStatus, setToolStatus] = useState([]);

useEffect(() => {
  dashboardService.getSummary().then(setSummary).catch(() => setSummary(null));
  dashboardService.getDRPSignals().then(r => setDrpSignals(r.data || [])).catch(() => setDrpSignals([]));
  dashboardService.getToolStatus().then(setToolStatus).catch(() => setToolStatus([]));
}, []);
```

3. Replace every hardcoded value:
- `mockData.dashboard.threatScore` → `summary?.threatScore`
- `mockData.dashboard.criticalAlerts` → `summary?.criticalAlerts`
- `mockData.dashboard.totalAlerts24h` → `summary?.totalAlerts24h`
- `mockData.incidents` → use existing `incidentService`
- `MOCK_DRP_SIGNALS` → `drpSignals`
- `TOOL_STATUS` → `toolStatus`
- `mockData.dashboard.sensorHealth` → `summary?.sensorHealth`
- `mockData.dashboard.alertsTimeline` → `summary?.alertsTimeline`

---

## TASK 3 — Wire ThreatIntel.tsx

In `src/pages/ThreatIntel.tsx`:

Remove:
```typescript
// DELETE:
import { MOCK_DRP_SIGNALS } from '../data/mockDRPFeeds';
```

Replace `MOCK_DRP_SIGNALS` with state loaded from `threatIntelService`:
```typescript
const [drpSignals, setDrpSignals] = useState([]);

useEffect(() => {
  threatIntelService.listDRP().then(r => setDrpSignals(r.data || [])).catch(() => setDrpSignals([]));
}, []);
```

Replace every reference to `MOCK_DRP_SIGNALS` with `drpSignals`.

---

## TASK 4 — Wire IntruderLive.tsx

In `src/pages/IntruderLive.tsx`:

Remove all inline constants:
```typescript
// DELETE these:
const MOCK_SESSIONS = [...]
const MOCK_BLOCKED = [...]
const MOCK_COMMANDS = [...]
const MOCK_NETWORK = [...]
const MOCK_FILES = [...]
```

Replace with state from `intruderService`:
```typescript
// Sessions already wired via intruderService.list()
// For session detail (commands, network, files) — use:
const [commands, setCommands] = useState([]);
const [network, setNetwork] = useState([]);
const [files, setFiles] = useState([]);

// When session is selected:
const loadSessionDetail = async (sessionId: string) => {
  apiFetch('intruder', `/api/v1/intruder/sessions/${sessionId}/commands`)
    .then(setCommands).catch(() => setCommands([]));
  apiFetch('intruder', `/api/v1/intruder/sessions/${sessionId}/network`)
    .then(setNetwork).catch(() => setNetwork([]));
  apiFetch('intruder', `/api/v1/intruder/sessions/${sessionId}/files`)
    .then(setFiles).catch(() => setFiles([]));
};
```

---

## TASK 5 — Wire Cases.tsx

In `src/pages/Cases.tsx`:

Remove:
```typescript
// DELETE:
import mockData from '../mocks/mock-data.json';
```

Cases list is already wired via `caseService.list()` — just ensure it's being called correctly and the component uses the async result not `mockData.cases`.

---

## TASK 6 — Wire CaseDetail.tsx

In `src/pages/CaseDetail.tsx` (or `src/components/CaseDetail.tsx`):

Remove inline:
```typescript
// DELETE:
const MOCK_CASES = [...]
const MOCK_EVIDENCE = [...]
const MOCK_MALWARE_RESULTS = [...]
const MOCK_FORENSICS_RESULTS = [...]
```

Replace with apiFetch calls:
```typescript
const [caseData, setCaseData] = useState(null);
const [evidence, setEvidence] = useState([]);

useEffect(() => {
  if (!caseId) return;
  apiFetch('cases', `/api/v1/cases/${caseId}`).then(setCaseData).catch(() => setCaseData(null));
  apiFetch('cases', `/api/v1/cases/${caseId}/evidence`).then(setEvidence).catch(() => setEvidence([]));
}, [caseId]);
```

---

## TASK 7 — Wire ForensicsLab.tsx

In `src/pages/ForensicsLab.tsx`:

Remove:
```typescript
// DELETE:
const MOCK_FORENSICS_RESULTS = [...]
```

Replace with apiFetch:
```typescript
const [history, setHistory] = useState([]);

useEffect(() => {
  apiFetch('forensics', '/api/v1/forensics/history').then(setHistory).catch(() => setHistory([]));
}, []);
```

---

## TASK 8 — Wire Reports.tsx

In `src/pages/Reports.tsx`:

Remove:
```typescript
// DELETE:
import mockData from '../mocks/mock-data.json';
```

Replace with reportService:
```typescript
const [kpis, setKpis] = useState(null);
const [history, setHistory] = useState([]);

useEffect(() => {
  reportService.getKPIs().then(setKpis).catch(() => setKpis(null));
  reportService.getHistory().then(r => setHistory(r.data || [])).catch(() => setHistory([]));
}, []);
```

---

## TASK 9 — Add to reportService.ts

If `reportService.ts` doesn't have `getKPIs` and `getHistory`, add them:

```typescript
getKPIs: async () => {
  return apiFetch('reports', '/api/v1/reports/kpis');
},

getHistory: async () => {
  return apiFetch('reports', '/api/v1/reports/history');
},
```

---

## TASK 10 — Delete mock data files

After ALL imports are removed, delete these files:

```
src/mocks/mock-data.json          (only if zero imports remain)
src/data/mockDRPFeeds.ts          (only if zero imports remain)
```

Before deleting each file, run:
```bash
grep -r "mock-data" src/ --include="*.ts" --include="*.tsx"
grep -r "mockDRPFeeds" src/ --include="*.ts" --include="*.tsx"
```

Only delete if grep returns zero results.

---

## TASK 11 — Fix MockToggle styling

In `src/components/ui/MockToggle.tsx`:

Replace current styling with:

```tsx
// Toggle button — replace existing button JSX with:
<div className="flex items-center gap-2">
  <span className={`text-[10px] font-mono font-semibold tracking-widest ${
    enabled ? 'text-red-400' : 'text-zinc-600'
  }`}>
    {enabled ? '● MOCK' : '○ LIVE'}
  </span>
  <button
    onClick={handleToggle}
    className={`relative w-9 h-5 rounded-full transition-colors duration-200 border ${
      enabled
        ? 'bg-red-900/60 border-red-500/40'
        : 'bg-zinc-800 border-zinc-700'
    }`}
  >
    <span className={`absolute top-0.5 w-4 h-4 rounded-full shadow transition-transform duration-200 ${
      enabled
        ? 'bg-red-400 translate-x-4'
        : 'bg-zinc-600 translate-x-0.5'
    }`} />
  </button>
</div>
```

**MOCK ON** = red dot, red text "● MOCK"
**LIVE** = grey dot, grey text "○ LIVE"
No blue. No cyan. Matches EYE dark theme.

---

## TASK 12 — Empty state when LIVE mode

In `apiFetch` inside `src/utils/mockConfig.ts`, update error handling:

```typescript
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
        ...(options?.headers ?? {}),
      },
    });

    if (!res.ok) {
      // Return empty structure instead of throwing
      // so pages show empty state not crash
      if (res.status === 404 || res.status === 503) {
        return { data: [], pagination: { page: 1, pageSize: 25, total: 0, totalPages: 0 } } as T;
      }
      throw new Error(`API error: ${res.status}`);
    }

    return res.json();
  } catch (err) {
    // If LIVE mode fails — return empty, don't crash
    if (!mockEnabled) {
      console.warn(`[EYE] LIVE mode: no data for ${path}`);
      return { data: [], pagination: { page: 1, pageSize: 25, total: 0, totalPages: 0 } } as T;
    }
    throw err;
  }
};
```

Add empty state component used by all pages when data is empty and LIVE mode is on:

```tsx
// src/components/ui/LiveEmptyState.tsx
import { mockConfig, PageKey } from '../../utils/mockConfig';

export const LiveEmptyState = ({ page }: { page: PageKey }) => {
  if (mockConfig.isEnabled(page)) return null; // don't show in mock mode

  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-12 h-12 rounded-full border border-zinc-700 flex items-center justify-center mb-4">
        <span className="text-zinc-600 text-xl">○</span>
      </div>
      <p className="text-zinc-500 text-sm font-medium">No live data</p>
      <p className="text-zinc-600 text-xs mt-1 max-w-xs">
        Enable Mock mode to use demo data, or connect real data sources in Settings.
      </p>
      <button
        onClick={() => mockConfig.setPage(page, true)}
        className="mt-4 text-xs text-red-400 hover:text-red-300 border border-red-500/30 px-3 py-1.5 rounded transition"
      >
        Enable Mock Mode
      </button>
    </div>
  );
};
```

Use this in every page's empty list condition:
```tsx
{items.length === 0 && <LiveEmptyState page="alerts" />}
```

---

## TASK 13 — Global mock toggle sync

In `src/utils/mockConfig.ts`, ensure the global toggle fires an event
that ALL pages listen to:

```typescript
// Already exists — confirm this line is in mockConfig.set():
window.dispatchEvent(new CustomEvent('eye_mock_config_changed'));
```

In every page component that uses mock data, add this listener:
```typescript
useEffect(() => {
  const handler = () => {
    // Re-fetch data when mock toggle changes
    loadData();
  };
  window.addEventListener('eye_mock_config_changed', handler);
  return () => window.removeEventListener('eye_mock_config_changed', handler);
}, []);
```

This ensures when toggle changes on Dashboard — Alerts also reloads.

---

## VERIFICATION

After all tasks complete:

```bash
# These must return ZERO results
grep -r "mock-data" src/ --include="*.ts" --include="*.tsx"
grep -r "mockDRPFeeds" src/ --include="*.ts" --include="*.tsx"
grep -r "MOCK_SESSIONS\|MOCK_COMMANDS\|MOCK_NETWORK\|MOCK_FILES\|MOCK_BLOCKED" src/ --include="*.tsx"
grep -r "MOCK_CASES\|MOCK_EVIDENCE\|MOCK_FORENSICS\|MOCK_MALWARE" src/ --include="*.tsx"
```

**Behaviour to verify manually:**
- [ ] Dashboard loads data from backend (http://localhost:8000)
- [ ] Alerts loads 20 alerts from backend
- [ ] Mock toggle is red dot (MOCK) or grey (LIVE) — no blue
- [ ] Toggle is consistent — same state across all pages
- [ ] MOCK ON → data shows everywhere
- [ ] MOCK OFF → clean empty state with "Enable Mock Mode" button
- [ ] Turning toggle on any page reloads data on that page
- [ ] No TypeScript errors
- [ ] No console errors

---
**SPRINT COMPLETE — Frontend has zero hardcoded data. All data from backend.**

# EYE / ThreatSage — Old vs New Version Comparison Audit

**Audit Date:** 2026-03-23
**Old Version:** `/Users/abhinavmac/Downloads/threatsaga copy/frontend`
**New Version:** `/Users/abhinavmac/Downloads/threatsaga/frontend`
**Audited by:** Claude Code (automated read-and-compare)

---

## Summary

The new version (`threatsaga/frontend`) represents a significant architectural step forward from the old version (`threatsaga copy/frontend`). The core change is a wholesale migration from **in-process mock services** (services that hold data in memory and return synchronously) to an **apiFetch/mock-engine pattern** where every service call goes through `apiFetch()`, which routes to either the mock engine or a real backend API depending on the `mockConfig` state.

The new version also introduces several entirely new pages (AssetDetail, CaseDetail, IncidentDetail, ForensicsLab, MalwareLab, SetupWizard) and new services (dashboardService, nerdService, orgConfigService). A stabiliser utility layer (`/utils/stabiliser`) was added to normalise inconsistent API shapes.

There is also a **branding rename** from "ThreatSage" (`ts_` prefixes, `threatsage.io` email, `mock-jwt-` tokens) to "EYE" (`eye_` prefixes, `eye.io` email, `eye-jwt-` tokens). This is pervasive throughout both services and pages.

The old version used `mockData` imported directly from JSON. The new version removed those direct JSON imports in most services and replaced them with API calls — but this means that when the backend mock engine is not running, pages may show empty/loading states rather than falling back gracefully.

**Critical concern:** The new Login page calls a real `POST /api/v1/auth/login` endpoint and stores `eye_jwt`. The old Login used a hardcoded mock path (`ts_jwt`). Any component that still reads `ts_jwt` (there are none in the new version) or the old dummy credentials (`admin@threatsage.io / demo1234`) will break. The old demo path is gone.

---

## Pages Comparison Table

| File | Old Status | New Status | Recommendation | Notes |
|------|-----------|-----------|----------------|-------|
| `Dashboard.tsx` | Stable — reads from `mockData` JSON directly, hardcoded data | Improved — uses `dashboardService.getSummary()` via `apiFetch`, new DRPWidget, `nerdService`, `orgConfigService`, full loading/error states, `topThreats` passed as prop | **Use new** | New version has proper loading skeleton, DRP signals widget, NERD IP scan integration, `data?.topThreats ?? []` guard. Old version hardcoded `data?.criticalAlerts ?? 7` which is misleading. |
| `Alerts.tsx` | Stable — `DeceptionSection` uses hardcoded static data (`DECEPTION_TRAPS` constant) | Improved — `DeceptionSection` uses `apiFetch` for live deception data, proper loading state, `?? []` guard on `traps`, live/mock mode indicator | **Use new** | New version also imports `orgConfigService` and `mockConfig` for mode awareness. Old version always showed same 3 static deception traps. |
| `Cases.tsx` | Stable — direct `mockData` import for incidents, no deep-link support | Improved — uses `apiFetch`, case ID column is a clickable link to `/cases/:id`, `useNavigate` deep-link support, `GenerateReportButton` added | **Use new** | New version removed direct `mockData` import. Old version required `CaseUpdate` type which is unused in new. New version enables deep navigation to CaseDetail page. |
| `Incidents.tsx` | Stable — `CreateIncidentModal` creates incident synchronously in memory | Improved — `CreateIncidentModal` uses `apiFetch POST /api/v1/incidents`, `prefillAlertId` prop allows pre-filling from alert escalation, `useSearchParams` | **Use new** | New version adds alert escalation prefill, async error handling in modal. Old version's synchronous in-memory create will not sync with backend. |
| `ThreatIntel.tsx` | Stable — IOC-only tab, single-purpose, uses `threatIntelService` synchronously | Significantly expanded — adds tabs: Digital Risk, Threat Actors, CVE Feed; full `DRPSignalCard` component; NERD IP scanner tab; `nerdService` integration; `CreateAlertModal`; `auditService`; URL search param tab routing | **Use new** | Old version had no DRP tab, no CVE feed, no threat actors tab, no NERD integration. New version has `useSearchParams` for `?tab=digital-risk` deep link from Dashboard DRPWidget. This is a major feature addition. |
| `Assets.tsx` | Stable — static `ASSETS_DATA` constant, no API calls, limited asset types (8 types) | Improved — `apiFetch` loading, `normaliseAssetList` from stabiliser, expanded asset types (13 types including Server/Workstation/DC), `Critical` risk level added, `orgConfigService`, `auditService` logging, `useNavigate` for asset detail deep-link | **Use new** | New version uses stabiliser to handle API shape variations. Expanded type/risk enum coverage prevents undefined badge rendering. Old version statically hardcoded 7 assets. |
| `Deception.tsx` | Stable — uses `deceptionService` (synchronous mock), has `useMessagesCalendar`-like store approach | Similar — uses `deceptionService` (now async via `apiFetch`), `GenerateReportButton` added, `useEffect`/`useCallback` added for lifecycle management | **Use new** | Both versions are structurally similar. New version adds proper loading state via async patterns. |
| `Identity.tsx` | Stable — same core logic, uses synchronous `identityService` | Same content — uses async `identityService` via `apiFetch`, `GenerateReportButton` added | **Use new** | Near-identical logic, async API calls replacing sync mock. |
| `IntruderLive.tsx` | Full-featured — `intruderService`, `ResponseActionPanel`, `DataTable`, SVG attack map, real-time interval polling, `Search/Network/Cpu/Folder` icons, `AttackMap` component, full severity/status filters | Simplified — rewrites the page with local state (`MockSession` interface), no longer uses `intruderService` or `DataTable`, simpler UI, `apiFetch` for session list, `BlockedIP` local type | **Merge old+new** | Old version was more feature-complete: proper `DataTable` integration, `ResponseActionPanel`, full filter UI, AI analysis panel via `llmService`, session detail drawer. New version simplified the UI but lost several features. Specifically: `ResponseActionPanel` is gone, `intruderService.terminate()` is not called, the full session filter toolbar is missing. |
| `AuditLogs.tsx` | Stable — synchronous `auditService.list()`, limited action options (9 actions) | Improved — async `auditService.list()`, `GenerateReportButton` added, expanded `ACTION_OPTIONS` (30+ actions covering warroom, malwarelab, forensics, asset events), `useEffect`/`useCallback` for proper async loading | **Use new** | Significantly expanded action filter options in new version. Old version would not know about warroom/malwarelab/forensics audit events at all. |
| `Reports.tsx` | Stable — `mockData` JSON directly at module level for static charts, hardcoded IOC/threat actor data | Improved — `apiFetch` via `useEffect`, dynamic loading with `EMPTY_DATA` fallback, typed interfaces for `ReportData`, dynamic chart generation | **Use new** | Old version computed charts at module level (`const alerts = mockData.alerts as Alert[]`) which meant values were baked in at load time with no refresh. New version loads dynamically. |
| `Settings.tsx` | Stable — no org config support | Improved — `orgConfigService` import, new org identity section, `Eye`/`EyeOff` icons for password visibility, `Building2` icon, live org config editing | **Use new** | New version allows editing organisation identity (org name, domain, etc.) via `orgConfigService`. Old version had no such capability. |
| `Login.tsx` | Stable — mock-only: hardcoded `admin@threatsage.io/demo1234`, stores `ts_jwt`, no real API call | Changed — real `POST /api/v1/auth/login` API call, stores `eye_jwt`, brand name changed to "EYE", placeholder changed to `analyst@eye.io` | **Use new (with caution)** | New version is the correct production direction but will fail if backend is not running. When backend is offline, login is completely broken (no mock fallback). Consider adding a mock fallback path for demo mode. |
| `Messages.tsx` | Stable — uses `useMessagesCalendar()` store/hook, rich conversation list with full `SOCTeamMember` type, `ChatTopBar`/`ChatWindow`/`ContextDrawer` wired to store | Changed — manual `apiFetch` calls for conversations/messages, `normaliseConversation`/`normaliseMessage` from stabiliser, `warRoomStore`, `useSearchParams` for `?dm=` and `?team=` URL params | **Merge old+new** | Old version had richer conversation state via the store/hook. New version adds URL param support (`?team=convId`) but the `ConversationList`/`ChatWindow` components may not fully receive the new state shape. Risk of regression in chat display. |
| `Calendar.tsx` | Full-featured — agenda/week view using `useMessagesCalendar` store, `AgendaView`/`WeekView` sub-components, `EventDetailDrawer`, `IncidentWorkspace`, full SOC event type set | Rewritten — month/week/day grid built inline, no sub-components, `apiFetch` + `normaliseEventList`, local `SOCEvent` interface, `ANALYSTS` constant for assignees, recurrence + visibility fields | **Evaluate carefully** | Old version had richer calendar views (`AgendaView`, `WeekView` sub-components, `EventDetailDrawer`). New version adds month view and recurrence, but loses sub-component modularity. Sub-component files may no longer be used. |
| `Files.tsx` | Stable — static `CATEGORIES` constant with hardcoded file entries | Improved — `apiFetch` for files, `subscribeExports`/`getExports` from `exportedFilesStore`, `isNew` flag on FileEntry, `CLEARANCE_COLOR` map for coloured badges, `extractArray` from stabiliser | **Use new** | New version integrates with the exported files store so ForensicsLab and MalwareLab exports appear here. Old version had no such integration. |
| `Servers.tsx` | Not read in detail but present in both | Present in both | **Use new** | Both use `serverService`, new version is async. |
| `AssetDetail.tsx` | Not present | New — full asset detail page with risk trend chart, CVE list, activity timeline, linked incidents, isolation action via `apiFetch`, `auditService` logging | **New — keep** | Entirely new capability. Feeds from `Assets.tsx` deep-link. Mock data inline for demo, `apiFetch` for actions. |
| `CaseDetail.tsx` | Not present | New — full case management page with tabs: Summary/Evidence/Analysis/Timeline/Team/Notes, evidence chain-of-custody, malware scan results, forensics results, key findings, hypothesis, team management, `addExport` to exportedFilesStore, `caseService` | **New — keep** | Comprehensive. Adds serious case management capability. Uses `apiFetch` + mock fallback. |
| `IncidentDetail.tsx` | Not present | New — full incident view with tabs: Overview/Assets/Evidence/Timeline/Notes/Tasks, `warRoomStore`, task management, `apiFetch` sub-resource loading (`/assets`, `/evidence`, `/notes`, `/tasks`), `startWarRoom` | **New — keep** | Many `any` type annotations — a type safety concern but structurally sound. Good error handling with `.catch(() => setX([]))` guards. |
| `ForensicsLab.tsx` | Not present | New — full forensics analysis page with artifact upload, timeline/artifacts/detections/chain-of-custody/AI tabs, `addForensicsExport` to store, `apiFetch` | **New — keep** | Well-structured. Extensive mock data for demo. AI analysis via `apiFetch`. |
| `MalwareLab.tsx` | Not present | New — malware sample analysis page with static/dynamic modes, process tree, IOC extraction, YARA rules, behaviour tab, history, `addMalwareLabExport`, `apiFetch` | **New — keep** | Well-structured. Adds lab capability. Process tree visualization. |
| `SetupWizard.tsx` | Not present | New — onboarding wizard with 4 steps: Organisation/Digital Footprint/Network Assets/Review, writes to `orgConfigService`, `TokenInput` component for multi-value fields | **New — keep** | Clean implementation. Required for DRP/NERD features to work (org config must be set). |

---

## Services Comparison Table

| File | Old Status | New Status | Recommendation | Notes |
|------|-----------|-----------|----------------|-------|
| `authService.ts` | Stable — token key `ts_jwt`, email domain `threatsage.io`, mock tokens `mock-jwt-level-X` | Changed — token key `eye_jwt`, email domain `eye.io`, mock tokens `eye-jwt-level-X`, extra `eye-jwt-analyst-C` token | **Use new** | Complete rebrand. If any old `ts_jwt` or `mock-jwt-*` tokens are in localStorage, auth will fail silently. Old tokens are not in the new map. |
| `alertService.ts` | Stable — synchronous, in-memory `_alerts` array, direct mock-data import, full RBAC inline | Improved — async `apiFetch`, `normaliseAlertList` from stabiliser, RBAC preserved, added `createAlert` and `getSources` methods | **Use new** | New version is a superset. Adds `createAlert()` and `getSources()` not present in old. Stabiliser handles API response shape normalisation. |
| `auditService.ts` | Stable — in-memory append-only log, `_seed` from mockData, `_log` runtime array, `emit()` is synchronous | Changed — `emit()` is fire-and-forget async `POST /api/v1/audit`, `list()` is async `apiFetch`, `normaliseAuditList`, `getAll()` method added | **Use new** | Old version's audit data was session-only (lost on refresh). New version persists to backend (or mock engine). `getAll()` convenience method added. |
| `caseService.ts` | Stable — synchronous, in-memory `_cases` with row-level RBAC (Level C sees own), `_idSeq` counter, reads `ts_jwt` | Improved — async `apiFetch`, `normaliseCaseList`, reads `eye_jwt`, full CRUD including `addUpdate()` and `updateStatus()`, `getById()` | **Use new** | Note: new version removed the row-level RBAC (Level C sees own only) since that is now the backend's responsibility. Old version had it inline. |
| `deceptionService.ts` | Stable — synchronous, in-memory `_assets`, `deploy()` / `getById()` / `list()` / `update()` / `retire()` | Improved — async `apiFetch`, `normaliseTrapList`, same method surface | **Use new** | New version thinner — data management deferred to backend/mock engine. |
| `identityService.ts` | Stable — synchronous, in-memory `_users`, full `toggleLock` / `promote` / `demote` / `resetPassword` | Improved — async `apiFetch`, `normaliseUserList`, added `lockUser` / `unlockUser` as separate methods, `promoteRole` / `demoteRole` | **Use new** | New version has richer method set. Old version had a single `toggleLock()` that toggled; new version has explicit `lockUser()`/`unlockUser()`. |
| `incidentService.ts` | Stable — synchronous, in-memory `_incidents`, `list/getById/updateStatus/assign/create` | Improved — async `apiFetch`, `normaliseIncidentList`, `userName()` helper, added `user-004: Priya Sharma` | **Use new** | New version removed `_generateRandomEvent()` and `_tickLiveSessions()` which were used by old IntruderLive. New version added user-004. |
| `intruderService.ts` | Stable — rich synchronous service with `list/terminate/isolate/updateStatus/_generateRandomEvent/_tickLiveSessions` | Simplified — async `apiFetch`, `normaliseSessionList`, only `list/terminate`, `_generateRandomEvent()` throws error | **Merge old+new** | Old version had `isolate()` method, `updateStatus()`, and `_tickLiveSessions()` for real-time simulation. New version removed these. If real-time simulation is needed without backend, old `_tickLiveSessions` logic would be needed. |
| `llmService.ts` | Stable — reads `ts_mock_enabled` / `ts_llm_config` from localStorage | Changed — reads `eye_mock_enabled` / `eye_llm_config`, adds `LLM_DISPLAY_NAMES` export map | **Use new** | Rebrand. `LLM_DISPLAY_NAMES` is a useful addition for Settings UI display. Old localStorage keys will not be found. |
| `reportService.ts` | Stable — pure in-memory queue, `queueReport()` simulates QUEUED→PROCESSING→DELIVERED, `getQueue()` is synchronous | Improved — `queueReport()` now fire-and-forgets `POST /api/v1/reports`, `getQueue()` is async `apiFetch GET /api/v1/reports` | **Use new** | New version keeps the same lifecycle simulation but also sends to backend. ID generation changed from sequential counter (`_seq`) to timestamp-based (less predictable but no state). |
| `serverService.ts` | Stable — synchronous, read-only, in-memory `_servers` | Improved — async `apiFetch`, `normaliseServerList` | **Use new** | Straightforward migration. No functionality lost. |
| `threatIntelService.ts` | Stable — synchronous, in-memory `_iocs`, `list/getById/addTag/addIOC` | Improved — async `apiFetch`, `normaliseIOCList`, same method surface | **Use new** | Methods preserved, async. No `getById` in-memory fallback any more — returns `undefined` on error. |
| `dashboardService.ts` | Not present | New — `getSummary/getTimeline/getToolStatus/getTopThreats/getDRPSignals`, all via `apiFetch`, uses `normaliseDashboard` | **New — keep** | Required by new Dashboard.tsx. Centralises dashboard API calls. |
| `nerdService.ts` | Not present | New — checks individual IPs and scans org IP ranges against NERD reputation database, falls back to real NERD API (`nerd.cesnet.cz`) if mock disabled, uses `orgConfigService` for IP range config | **New — keep** | Adds real external threat intelligence capability. `ipInRange()` is a stub (always returns false) — needs full CIDR implementation for production. |
| `orgConfigService.ts` | Not present | New — reads/writes org config (name, domain, social handles, brand keywords, IP ranges) to `localStorage`, dispatches `eye_org_config_changed` event, `isConfigured()` check | **New — keep** | Required by DRP widget, NERD scanner, Settings page, SetupWizard. Default org is "Coffee Commercial" which should be changed before demo. |

---

## Features Lost (Old → New)

1. **IntruderLive — `ResponseActionPanel`**: The old `IntruderLive.tsx` imported and rendered `ResponseActionPanel` which provided structured response options (block IP, isolate host, etc). The new version removed this component from the page entirely.

2. **IntruderLive — Full `DataTable` integration**: Old version used the shared `DataTable` component with sortable columns and proper pagination UI. New version uses a local custom table rendering.

3. **IntruderLive — `intruderService.isolate()` and `updateStatus()`**: These methods existed in the old `intruderService` and were callable. New service only has `list()` and `terminate()`.

4. **IntruderLive — Real-time simulation without backend**: Old `intruderService._tickLiveSessions()` generated random session events every few seconds for demo purposes. New version throws if `_generateRandomEvent()` is called — requiring a running mock engine for any live-feed simulation.

5. **Calendar — Sub-component views (`AgendaView`, `WeekView`, `EventDetailDrawer`, `IncidentWorkspace`)**: Old Calendar used dedicated sub-components in `@/components/calendar/`. New Calendar rewrote the view inline and these sub-components may no longer be used.

6. **Calendar — `useMessagesCalendar` store integration**: Old Calendar and Messages both shared the `useMessagesCalendar()` hook, which provided a unified store. New versions of both pages fetch independently, breaking that shared state.

7. **Dashboard — Static top threats fallback**: Old Dashboard used `TOP_THREATS` constant as a reliable fallback. New version shows "No active threats detected" when `topThreats` is empty (which it is until backend provides data).

8. **Login — Mock demo login path**: Old Login had a hardcoded `admin@threatsage.io / demo1234` path that worked without a backend. New Login requires a live `POST /api/v1/auth/login` endpoint and will display an error if the backend is down.

9. **Reports — Module-level chart computation**: Old Reports computed charts at the top of the module from `mockData` — charts were immediately available, no loading state. New version requires `apiFetch` to complete before charts render.

10. **`caseService` — Row-level RBAC (Level C sees own only)**: Old service enforced "Level C sees only assigned cases" inline. New version defers this to the backend.

11. **ThreatSage branding / `ts_jwt` / `ts_mock_enabled` / `ts_llm_config` keys**: Old localStorage keys are completely gone. Any user who was logged in with an old token or had mock/LLM settings saved will find them gone.

---

## Features Gained (New vs Old)

1. **Five entirely new pages**: `AssetDetail`, `CaseDetail`, `IncidentDetail`, `ForensicsLab`, `MalwareLab` — all adding serious investigative and case management depth.

2. **SetupWizard**: Onboarding flow for new tenants to configure their organisation profile, digital footprint, and network IP ranges.

3. **Digital Risk Protection (DRP) tab in ThreatIntel**: Full DRP signal feed with Source/Severity/Status filtering, escalation to alert, dismiss, review status workflow.

4. **Threat Actors tab in ThreatIntel**: Actor profiles with confidence scores and MITRE campaign mapping.

5. **CVE Feed tab in ThreatIntel**: CVE listing with CVSS scores and patch status.

6. **NERD IP reputation integration**: `nerdService` integrates with the NERD (Network Entity Reputation Database) API from CESNET. Can scan all org IPs from `orgConfigService`.

7. **DRP Widget on Dashboard**: Shows top 3 new DRP signals and NERD-flagged operational IPs directly on the dashboard.

8. **Dashboard `orgConfig` context**: Dashboard header shows org name and domain from `orgConfigService`.

9. **Loading skeletons on Dashboard**: Proper loading state with animated placeholder chips while `dashboardService.getSummary()` resolves.

10. **`dashboardService`**: Centralised service for all dashboard API calls (summary, timeline, tool status, top threats, DRP signals).

11. **`orgConfigService`**: Persistent organisation configuration including brand keywords, executive names, IP ranges, social handles — feeds into DRP monitoring.

12. **`GenerateReportButton` added to 12+ pages**: Old version had it on fewer pages. New version consistently adds it to AuditLogs, Cases, Incidents, Deception, Assets, Calendar, MalwareLab, ForensicsLab.

13. **`exportedFilesStore` integration**: MalwareLab and ForensicsLab exports appear in the Files page via the store.

14. **`warRoomStore` integration**: IncidentDetail can start a war room, wiring into the Messages page collaboration features.

15. **Audit log — expanded action categories**: 30+ audit action types vs 9 in old version, covering war rooms, malware lab, forensics, and asset events.

16. **`LLM_DISPLAY_NAMES` export** in `llmService`: Enables Settings UI to show friendly names like "EYE Local Engine" instead of provider keys.

17. **`normaliseEventList` in Calendar**: Makes Calendar robust against varying API shapes.

18. **Files page `isNew` badge**: New exports from ForensicsLab/MalwareLab are flagged as new in the Files listing.

19. **Calendar recurrence and visibility fields**: New Calendar supports `recurrence` (daily/weekly/monthly) and `visibility` (all/clearance-b/clearance-a) on events.

20. **URL param routing throughout**: `useSearchParams` added to Incidents, Cases, ThreatIntel, Messages, Calendar — enabling deep links.

---

## Critical Issues in New Version

### HIGH — Login has no mock fallback
**File:** `src/pages/Login.tsx`
The new Login page makes a real `fetch()` to `${API_BASE_URL}/api/v1/auth/login`. If the backend is not running, the page will always show a network error. There is no demo/fallback path. The old `admin@threatsage.io / demo1234` path is completely removed.
**Risk:** Demo mode is broken when backend is offline.
**Fix needed:** Add a mock fallback using `mockConfig.isEnabled()` or import `apiFetch`.

### HIGH — `authService` token key changed; old sessions invalidated
**File:** `src/services/authService.ts`
Token key changed from `ts_jwt` to `eye_jwt`. Any user who was previously logged in will find `getCurrentRole()` returning `null`, causing all RBAC checks (`hasMinimumRole(...)`) to fail and pages to render denied/empty states.
**Risk:** Silent auth failure — pages appear broken, no error message.
**Fix needed:** On app startup, check for `ts_jwt` in localStorage and migrate it if found.

### MEDIUM — IntruderLive lost `ResponseActionPanel` and `intruderService.terminate()` wiring
**File:** `src/pages/IntruderLive.tsx`
New IntruderLive defines a local `MockSession` type and no longer calls `intruderService.terminate()`. The "Block IP" / "Terminate Session" buttons may be present in the UI but are backed only by local state updates, not the `intruderService`. The `ResponseActionPanel` component (imported in old version) is gone.
**Risk:** Response actions in IntruderLive appear to work but do not actually call the API.

### MEDIUM — `nerdService.ipInRange()` is a stub
**File:** `src/services/nerdService.ts`
```ts
function ipInRange(_ip: string, _range: string): boolean {
  // Simplified stub — full CIDR matching would require a utility library
  return false;
}
```
This means `isOperationalIP` is always `false`. The DRP Widget's "NERD: X operational IPs found" alert will never trigger, even if org IPs are configured in `orgConfigService`.
**Risk:** Core DRP/NERD feature silently does nothing for CIDR range matching.

### MEDIUM — `IncidentDetail.tsx` uses extensive `any` types
**File:** `src/pages/IncidentDetail.tsx`
Incident, assets, evidence, notes, tasks are all typed as `any`. This means TypeScript provides no safety on property access. If the API returns unexpected shape, crashes can occur without compile-time warning.
**Risk:** Runtime TypeErrors if API response shape changes.

### LOW — Messages.tsx `ConversationList`/`ChatWindow` may receive wrong prop shape
**File:** `src/pages/Messages.tsx`
Old Messages used the `useMessagesCalendar` store to provide typed `SOCTeamMember` and conversation data. New Messages passes `conversations` and `messages` as raw arrays normalised via `normaliseConversation()`. If `ConversationList` and `ChatWindow` components expect the old store shape, they may display incorrectly.
**Risk:** Conversation list or chat window may be blank or crash.

### LOW — Calendar replaced sub-components but may not have removed old imports
**Files:** `src/pages/Calendar.tsx`, `src/components/calendar/`
Old Calendar imported `AgendaView`, `WeekView`, `EventDetailDrawer`, `IncidentWorkspace`. New Calendar does not. These sub-components may remain in the codebase unused. More critically, if any other page imports from `@/components/calendar/`, it could cause dead-code confusion.
**Risk:** Dead component files. No crash risk.

### LOW — `orgConfigService` default org is "Coffee Commercial"
**File:** `src/services/orgConfigService.ts`
If no org config is set and the SetupWizard has not been run, the default org name is "Coffee Commercial" with domain "coffeecommercial.com". This appears on the Dashboard header and in the DRP widget.
**Risk:** Looks wrong in demo/client presentations until wizard is run.

---

## Recommended Action per File

### Pages

| File | Action | Reason |
|------|--------|--------|
| `Dashboard.tsx` | **Use new** | Significantly better — real data loading, DRP widget, NERD, loading states |
| `Alerts.tsx` | **Use new** | Dynamic deception section, proper mock/live awareness |
| `Cases.tsx` | **Use new** | Deep-link support, GenerateReportButton, apiFetch pattern |
| `Incidents.tsx` | **Use new** | Alert prefill, async create, useSearchParams |
| `ThreatIntel.tsx` | **Use new** | Major feature addition (DRP, CVE, Threat Actors, NERD) |
| `Assets.tsx` | **Use new** | Expanded types, stabiliser, deep-link to AssetDetail |
| `Deception.tsx` | **Use new** | Async service, GenerateReportButton |
| `Identity.tsx` | **Use new** | Async service, GenerateReportButton |
| `IntruderLive.tsx` | **Merge old+new** | New has `apiFetch` wiring; old had `ResponseActionPanel`, `DataTable`, `terminate()` wiring, AI analysis. Restore those features into the new version. |
| `AuditLogs.tsx` | **Use new** | Expanded action filter options, async service |
| `Reports.tsx` | **Use new** | Dynamic loading, typed interfaces, apiFetch |
| `Settings.tsx` | **Use new** | OrgConfig editing, Eye/EyeOff icons, Building2 |
| `Login.tsx` | **Use new + fix** | Correct direction but needs mock fallback for demo mode |
| `Messages.tsx` | **Merge old+new** | Old has richer store-backed state; new has URL param routing and stabiliser normalisation. Merge URL param feature into the old store-backed approach, or verify components render correctly with new approach. |
| `Calendar.tsx` | **Use new** | Month view, recurrence, visibility fields, apiFetch |
| `Files.tsx` | **Use new** | exportedFilesStore integration, isNew badges |
| `Servers.tsx` | **Use new** | Async service |
| `AssetDetail.tsx` | **New — keep** | Net new capability |
| `CaseDetail.tsx` | **New — keep** | Net new capability |
| `IncidentDetail.tsx` | **New — keep (fix types)** | Net new capability; add proper TypeScript types |
| `ForensicsLab.tsx` | **New — keep** | Net new capability |
| `MalwareLab.tsx` | **New — keep** | Net new capability |
| `SetupWizard.tsx` | **New — keep** | Required for org config onboarding |

### Services

| File | Action | Reason |
|------|--------|--------|
| `alertService.ts` | **Use new** | Async, superset of old |
| `auditService.ts` | **Use new** | Persists to backend, getAll() method |
| `authService.ts` | **Use new + migrate** | Correct direction; add ts_jwt → eye_jwt migration shim |
| `caseService.ts` | **Use new** | Async, CRUD complete |
| `deceptionService.ts` | **Use new** | Async, API-backed |
| `identityService.ts` | **Use new** | Async, richer method set |
| `incidentService.ts` | **Use new** | Async, user-004 added |
| `intruderService.ts` | **Merge old+new** | Restore `isolate()` and real-time simulation from old |
| `llmService.ts` | **Use new** | LLM_DISPLAY_NAMES addition |
| `reportService.ts` | **Use new** | API-backed, async getQueue() |
| `serverService.ts` | **Use new** | Async, normaliser |
| `threatIntelService.ts` | **Use new** | Async, normaliser |
| `dashboardService.ts` | **New — keep** | Required |
| `nerdService.ts` | **New — keep (fix CIDR)** | Fix `ipInRange()` stub |
| `orgConfigService.ts` | **New — keep** | Required for DRP/Settings/Dashboard |

---

## Priority Action List

1. **URGENT**: Fix `Login.tsx` to add mock fallback (detect if backend is offline, fall back to mock credentials).
2. **URGENT**: Add `ts_jwt` → `eye_jwt` migration shim in `authService.ts` or app entry point to avoid silent auth failures for existing sessions.
3. **HIGH**: Restore `ResponseActionPanel` and `intruderService.terminate()` wiring into new `IntruderLive.tsx`.
4. **HIGH**: Implement `ipInRange()` CIDR matching in `nerdService.ts` (use a small utility like `cidr-matcher` or inline implementation).
5. **MEDIUM**: Add TypeScript types to `IncidentDetail.tsx` replacing `any`.
6. **MEDIUM**: Verify `ConversationList` and `ChatWindow` components work with the new `messages` prop shape in `Messages.tsx`.
7. **LOW**: Change `orgConfigService.ts` default org from "Coffee Commercial" to a neutral placeholder or prompt SetupWizard on first load.
8. **LOW**: Audit `@/components/calendar/` sub-components (AgendaView, WeekView, EventDetailDrawer, IncidentWorkspace) — remove or mark as deprecated if no longer used.

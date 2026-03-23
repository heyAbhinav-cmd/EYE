# EYE Master Audit

Read scope:
- Readable source files under `frontend/src/` and `backend/app/` were audited.
- Binary/compiled artifacts also present in those trees (`.png`, `.svg`, `.DS_Store`, `__pycache__/*.pyc`) are not represented below because they are not human-readable source.
- Where a requested path does not exist, it is marked `MISSING`.

## 1. FRONTEND PAGES — CURRENT STATE

### Alerts — `src/pages/Alerts.tsx`
DATA SOURCE:
- Services:
  - `alertService.getSources()` -> `GET /api/v1/alerts/sources` -> raw `string[]` from service.
  - `alertService.list(filters)` -> `GET /api/v1/alerts?...` -> `normaliseAlertList()`.
  - `alertService.updateStatus(id, status)` -> `PATCH /api/v1/alerts/{id}/status`.
  - `alertService.list({ page: 1, pageSize: 9999 })` -> `GET /api/v1/alerts?...` inside `handleCreateAlert()`.
  - `auditService.emit(...)` -> `POST /api/v1/audit`.
- Direct `apiFetch`:
  - `apiFetch<DeceptionSummary>('alerts', '/api/v1/deception/summary')` at `frontend/src/pages/Alerts.tsx:65`.
- Hardcoded arrays/constants:
  - `SEVERITY_CHIPS`, `SEVERITY_CHIP_COLOUR`, `STATUS_LABELS`, `BULK_BTN`.
- Mock/hardcoded imports:
  - none from mock files.

STABILISER USAGE:
- Indirect via `alertService.list()` and `alertService.getById()`.
- `DeceptionSummary` response is used raw with no stabiliser.

MOCK/LIVE GATING:
- `mockConfig.isEnabled('alerts')` used in `DeceptionSection` at `frontend/src/pages/Alerts.tsx:75`.
- Deception summary table/empty-live-state is mock/live gated.
- Main alerts table still loads regardless of mock mode.

BUTTONS & ACTIONS:
- `New Alert` -> `setCreateModalOpen(true)` -> local state only.
- Severity chips `All/Critical/High/Medium/Low/Info` -> `setFilter('severity', chip.value)` -> local state only.
- `Clear` -> resets local filters.
- Pagination buttons -> `setFilter('page', ...)` -> local state only; disabled at first/last page.
- Bulk buttons:
  - `Mark Resolved` -> `handleBulkAction('resolve')` -> calls `alertService.updateStatus()`.
  - `Escalate All` -> `handleBulkAction('escalate')` -> local `auditService.emit()` only.
  - `Assign to Me` -> `handleBulkAction('assign')` -> local row mutation + `auditService.emit()`.
  - `Export` -> `handleBulkAction('export')` -> local toast + `auditService.emit()`.
  - `Cancel` -> clears selected IDs.

MODALS TRIGGERED:
- `CreateAlertModal` when `createModalOpen` is true.
  - Props: `onCreated={handleCreateAlert}`, `onClose={() => setCreateModalOpen(false)}`.
- `AlertDetail` drawer/panel when `detailOpen` is true.
  - Props include selected alert and close/update handlers.

KNOWN ISSUES:
- Raw `apiFetch` deception summary bypasses stabiliser at `frontend/src/pages/Alerts.tsx:65`.
- `handleCreateAlert()` reloads alerts via `alertService.list()` but does not await `CreateAlertModal` service success; it trusts callback ID.

### AssetDetail — `src/pages/AssetDetail.tsx`
DATA SOURCE:
- Services:
  - `assetService.getById(id)` -> `GET /api/v1/assets/{id}` -> `normaliseAsset()`.
  - `auditService.emit(...)` -> `POST /api/v1/audit`.
- Direct `apiFetch`: none.
- Hardcoded arrays/constants:
  - `MOCK_INCIDENTS_AST001`, `MOCK_ALERTS_AST001`, `MOCK_CVES`, `MOCK_ACTIVITY`, `MOCK_INCIDENTS_LINK`, `RISK_TREND`, `PORT_LABELS`.
- Mock imports: none.

STABILISER USAGE:
- Only through `assetService.getById()`.
- All secondary tabs use page-local hardcoded data, not stabilised backend data.

MOCK/LIVE GATING:
- No `mockConfig.isEnabled()` check in this file.
- Hardcoded incidents/alerts/CVEs/activity render regardless of mock mode.

BUTTONS & ACTIONS:
- `Back to Assets` / back arrow -> `navigate('/assets')`.
- `Isolate Asset` -> `handleIsolate()` -> confirm dialog, local `status` update, `auditService.emit()`.
- `Run Scan` -> `handleScan()` -> local timeout/state only; disabled while `scanning`.
- `Generate Report` -> local `emitAudit('report.generated')` + toast only.
- Tab buttons `Overview/Risk/Incidents/Alerts/Vulnerabilities/Activity` -> local tab state.
- Incident links -> `navigate('/incidents/{id}')`.

MODALS TRIGGERED:
- `showConfirmDialog()` for isolate action.

KNOWN ISSUES:
- Large amount of hardcoded data remains in page.
- `status` local state is initialised from `asset?.status` before asset loads and is not resynchronised after load.

### Assets — `src/pages/Assets.tsx`
DATA SOURCE:
- Services:
  - `assetService.list()` -> `GET /api/v1/assets` -> `normaliseAssetList()`.
  - `llmService.generate(...)` -> mock/local/live AI depending config.
  - `auditService.emit(...)` for process termination audit.
  - `orgConfigService.get()` local storage only.
- Direct `apiFetch`: none.
- Hardcoded arrays/constants:
  - `CPU_MEM_DATA`, `NET_TRAFFIC_DATA`, `UPTIME_DATA`, `MOCK_PROCESSES`, `MOCK_CONNECTIONS`, `ASSET_FILES`.
- Mock imports: none.

STABILISER USAGE:
- Through `assetService.list()`.
- Drawer process/network/files sections use raw hardcoded arrays, not stabilised backend data.

MOCK/LIVE GATING:
- `mockConfig.isEnabled('assets')` in drawer and page.
- Drawer process/network/file/security details are mock-gated.
- Main asset list always loads from service.
- Charts remain page-local hardcoded data; in live mode some values are zeroed, not backend-driven.

BUTTONS & ACTIONS:
- Drawer close button -> `onClose`.
- Drawer tabs -> local tab state.
- `Generate` AI summary -> `generateSummary()` -> `llmService.generate()`, disabled while loading.
- `Kill Process` buttons -> confirm dialog, local process mutation, `auditService.emit()`.
- Page `Clear` filter button -> local state reset.
- Asset row click -> selects/deselects drawer item.
- Asset ID button -> `navigate('/assets/{id}')`.
- `Scan Now` -> local timeout/toast only; disabled for active row.

MODALS TRIGGERED:
- `showConfirmDialog()` for kill process.
- No standalone modal component in page.

KNOWN ISSUES:
- Multiple hardcoded arrays remain active.
- Live mode still shows chart widgets sourced from page-local generated data.

### AuditLogs — `src/pages/AuditLogs.tsx`
DATA SOURCE:
- Services:
  - `auditService.list(filters)` -> `GET /api/v1/audit?...` -> `normaliseAuditList()`.
  - `llmService.generate(...)`.
- Direct `apiFetch`: none.
- Hardcoded arrays/constants:
  - `ACTION_OPTIONS`, `ACTOR_OPTIONS`, `RESULT_OPTIONS`.

STABILISER USAGE:
- Through `auditService.list()`.
- No raw backend response used in page.

MOCK/LIVE GATING:
- `mockConfig.isEnabled('audit')` only gates AI anomaly generation fallback text.
- Audit rows still load regardless of mock mode.

BUTTONS & ACTIONS:
- `Export All CSV` -> `exportAllCSV()` -> service read + local CSV download.
- `Run AI Anomaly Detection` -> `runAiAnomalyDetection()` -> `llmService.generate()`, disabled while loading.
- `Table` / `Timeline` -> local view mode.
- `Clear` -> clears local filters.
- Pagination buttons -> local page state; disabled on boundaries.

MODALS TRIGGERED:
- `AuditDetailPanel` opens for selected log.

KNOWN ISSUES:
- None obvious crash-wise in current file.

### Calendar — `src/pages/Calendar.tsx`
DATA SOURCE:
- Direct `apiFetch`:
  - `GET /api/v1/calendar/events` -> `normaliseEventList()` at `frontend/src/pages/Calendar.tsx:463-464`.
  - `POST /api/v1/calendar/events` inside add modal submit.
- Services:
  - `showConfirmDialog()` for delete.
- Hardcoded arrays/constants:
  - `EVENT_TYPES`, `ANALYSTS`, `DAY_NAMES`, `MONTH_NAMES`, `HOURS`.

STABILISER USAGE:
- `normaliseEventList()` imported and used for event load.
- Created/deleted events are handled in page-local state after fetch.

MOCK/LIVE GATING:
- No explicit `mockConfig.isEnabled()` check in page.
- Behavior depends on `apiFetch('calendar', ...)`.

BUTTONS & ACTIONS:
- Add Event modal: `Cancel`, `Add Event`.
- Event drawer: `Edit` button exists with no handler; `Delete` -> confirm + local delete.
- Calendar view buttons `month/week/day`.
- Prev/next navigation buttons.
- Header `Add Event`.

MODALS TRIGGERED:
- Local `AddEventModal`.
- Local event detail drawer/modal.
- `showConfirmDialog()` for delete.

KNOWN ISSUES:
- `Edit` button in event detail has no `onClick`.

### CaseDetail — `src/pages/CaseDetail.tsx`
DATA SOURCE:
- Services:
  - `caseService.getById(id)` -> `GET /api/v1/cases/{id}` -> `normaliseCase()`.
  - `auditService.emit(...)`.
- Direct `apiFetch`:
  - `GET /api/v1/cases/{id}/evidence`
  - `GET /api/v1/cases/{id}/timeline`
  - `GET /api/v1/cases/{id}/notes`
  - `GET /api/v1/cases/{id}/malware-results`
  - `GET /api/v1/cases/{id}/forensics-results`
- Hardcoded arrays/constants:
  - `ANALYST_OPTIONS`.

STABILISER USAGE:
- `caseService.getById()` uses stabiliser.
- All related evidence/timeline/notes/malware/forensics responses bypass stabiliser; page manually maps raw arrays.

MOCK/LIVE GATING:
- No explicit page check.
- Behavior relies on `apiFetch('cases', ...)`.

BUTTONS & ACTIONS:
- Navigation buttons back to cases / linked incident / MalwareLab / Forensics.
- `Request Analysis` -> confirm dialog routes to `/malwarelab` or `/forensics`.
- `Generate Case Report` -> local `addExport(...)` store write + audit only.
- `Close Case` -> confirm dialog + local status change + audit.
- `Save Description`, `Save Hypothesis`, `Add Finding`, `Add Note`, evidence/team removal buttons -> local state only.

MODALS TRIGGERED:
- `showConfirmDialog()` for close and request-analysis destination choice.

KNOWN ISSUES:
- Five direct backend calls bypass stabiliser layer.

### Cases — `src/pages/Cases.tsx`
DATA SOURCE:
- Services:
  - `caseService.list(filters)` -> `GET /api/v1/cases?...` -> `normaliseCaseList()`.
- Direct `apiFetch`:
  - `GET /api/v1/incidents?pageSize=200` at `frontend/src/pages/Cases.tsx:127`.
- Hardcoded arrays/constants:
  - `STATUS_OPTIONS`, `STATUS_COLOUR`, `STATUS_LABELS`, `ANALYST_DISPLAY_NAMES`.

STABILISER USAGE:
- Through `caseService.list()`.
- Incident list for modal source bypasses service/stabiliser.

MOCK/LIVE GATING:
- No explicit `mockConfig.isEnabled()`.
- Uses `MockToggle page="cases"` UI only.

BUTTONS & ACTIONS:
- `New Case` -> opens `CreateCaseModal`.
- `Clear` -> resets local filters.
- Pagination buttons -> local page state; disabled on boundaries.
- Case ID clicks / row clicks -> navigate detail or open detail drawer.

MODALS TRIGGERED:
- `CreateCaseModal` from `frontend/src/components/CreateCaseModal.tsx`.
  - Props: `open`, `onClose`, `onCreated`, `availableIncidents`.
- `CaseDetail` drawer.

KNOWN ISSUES:
- Incident feed used by modal is a raw direct `apiFetch`.

### Dashboard — `src/pages/Dashboard.tsx`
DATA SOURCE:
- Services:
  - `dashboardService.getSummary()` -> `GET /api/v1/dashboard/summary` + `GET /api/v1/incidents?page=1&pageSize=3` -> `normaliseDashboardSummary()`.
  - `dashboardService.getTopThreats()` -> `GET /api/v1/threat-intel/top-threats` -> manual mapping.
  - `dashboardService.getNetworkStats()` -> `GET /api/v1/dashboard/network` -> manual mapping.
  - `threatIntelService.listDRP()` -> `GET /api/v1/intel/drp` -> `normaliseDRPList()` then manual page mapping.
  - `nerdService.scanOrganisationIPs()` -> mock/live NERD call.
  - `orgConfigService.get()` local storage only.
- Direct `apiFetch`: none in page.
- Hardcoded arrays/constants:
  - `SOURCE_ICONS`, `SOURCE_COLORS`, `SEV_COLOR`.

STABILISER USAGE:
- Through dashboard service and threat intel service.
- `nerdService` is not stabilised.

MOCK/LIVE GATING:
- No explicit `mockConfig.isEnabled()` in page; service layer/header decides.

BUTTONS & ACTIONS:
- DRP widget `View all` -> `navigate('/threat-intel?tab=digital-risk')`.
- Various card click handlers navigate to linked pages.

MODALS TRIGGERED:
- none in page.

KNOWN ISSUES:
- NERD results are raw service objects, not passed through stabiliser.

### Deception — `src/pages/Deception.tsx`
DATA SOURCE:
- Services:
  - `deceptionService.list(filters)` -> `GET /api/v1/deception/traps?...` -> `normaliseTrapList()`.
  - `deceptionService.deploy(form)` -> `POST /api/v1/deception/traps`.
  - `auditService.emit(...)`.
  - `llmService.generate(...)`.
- Direct `apiFetch`: none.
- Hardcoded arrays/constants:
  - inline `realAssets` array is only populated when mock is enabled at `frontend/src/pages/Deception.tsx:53`.

STABILISER USAGE:
- Through `deceptionService.list()` / `getById()`.
- AI outputs are raw strings.

MOCK/LIVE GATING:
- `mockConfig.isEnabled('deception')` at lines 53 and 151.
- Asset cards and AI fallbacks are mock/live gated.
- Main trap list still loads through service.

BUTTONS & ACTIONS:
- `Deploy Trap` -> opens modal/local state.
- `Clear` -> resets filters.
- `Generate` defence recommendations -> `llmService.generate()`, disabled while loading.
- `Profile` -> `llmService.generate()`, disabled while loading.
- `Contain Attacker` -> confirm dialog + audit only.
- Trap toggle switches -> `toggleTrap(...)` local state only.
- Modal `Cancel` / `Deploy`.

MODALS TRIGGERED:
- Page-local deploy modal, not shared component.
- `showConfirmDialog()` for containment.

KNOWN ISSUES:
- `realAssets` demo array is only defined in mock mode and is page-local hardcoded data.

### Files — `src/pages/Files.tsx`
DATA SOURCE:
- Direct `apiFetch`:
  - `GET /api/v1/files` at `frontend/src/pages/Files.tsx:186`.
- Services:
  - auth helpers only.
- Hardcoded arrays/constants:
  - none large beyond UI labels.

STABILISER USAGE:
- `extractArray()` imported; file-specific stabiliser is not used.

MOCK/LIVE GATING:
- No explicit page check.

BUTTONS & ACTIONS:
- Category accordion toggles.
- `Download` -> `handleDownload(file.name)` -> local/export behavior only.

MODALS TRIGGERED:
- none.

KNOWN ISSUES:
- File payload bypasses `normaliseFileList()` / `normaliseFile()`.

### ForensicsLab — `src/pages/ForensicsLab.tsx`
DATA SOURCE:
- Direct `apiFetch`:
  - `GET /api/v1/forensics/timeline`
  - `GET /api/v1/forensics/artifacts`
  - `GET /api/v1/forensics/detections`
  - `GET /api/v1/forensics/custody`
  - `GET /api/v1/forensics/history`
  - `GET /api/v1/forensics/cases`
- Services:
  - `auditService.emit(...)`.
  - `showConfirmDialog()`.
- Hardcoded arrays/constants:
  - `MITRE_TAGS` and additional page-local mock structures used for rendering/types.

STABILISER USAGE:
- `extractArray()` only; no forensics-specific stabiliser.

MOCK/LIVE GATING:
- No explicit `mockConfig.isEnabled()` in page.

BUTTONS & ACTIONS:
- Artifact tab buttons.
- `Run Analysis` -> local analysis flow.
- Result tab buttons.
- Severity filter buttons.
- `Export Chain of Custody` -> local export.
- `AI Forensic Summary` toggle.
- `Request Deep Analysis` -> confirm dialog.
- `Accept Findings`, `Flag for Review`, `Link to Incident`, `Export Evidence Package`.

MODALS TRIGGERED:
- `showConfirmDialog()` for deep analysis.

KNOWN ISSUES:
- Entire page reads raw endpoint payloads without stabiliser.

### Identity — `src/pages/Identity.tsx`
DATA SOURCE:
- Services:
  - `identityService.list({ pageSize: 100 })` -> `GET /api/v1/identity/users?...` -> `normaliseUserList()`.
  - `identityService.toggleLock()`, `lockUser()`, `unlockUser()`, `setUserClearance()`.
  - `auditService.emit(...)`.
  - `llmService.generate(...)`.
- Direct `apiFetch`: none in page.
- Hardcoded arrays/constants:
  - many modal-local form options and generated values; no imported mocks.

STABILISER USAGE:
- Through `identityService.list()`.
- Modal operations mostly mutate local state after service/audit calls.

MOCK/LIVE GATING:
- `mockConfig.isEnabled('identity')` only gates AI anomaly analysis fallback text.
- User table still loads regardless of mock mode.

BUTTONS & ACTIONS:
- Table row actions: `Reissue Temporary Access`, `Message via Teams`, `Change Clearance Level`, `Generate New Access ID`, `Reset to Default Password`, `Terminate Access`, `Restore Access`.
- `+ Create User` -> opens local modal.
- `Generate AI Anomaly Analysis` -> `llmService.generate()`.
- Modal buttons across generate ID/reset password/clearance/message/create user all operate on local state except service-backed lock/unlock/clearance flows.

MODALS TRIGGERED:
- Page-local `GenerateIdModal`, `ResetPasswordModal`, `ClearanceModal`, `MessageModal`, `CreateUserModal`.
- `showConfirmDialog()` for terminate/restore.

KNOWN ISSUES:
- `CreateUserModal` does not call a backend/service create-user endpoint; it emits audit and local toast/state only.

### IncidentDetail — `src/pages/IncidentDetail.tsx`
DATA SOURCE:
- Services:
  - `incidentService.getById(id)` -> `GET /api/v1/incidents/{id}` -> `normaliseIncident()`.
  - `incidentService.getAssets(id)` -> `GET /api/v1/incidents/{id}/assets` -> raw array extraction.
  - `incidentService.getEvidence(id)` -> `GET /api/v1/incidents/{id}/evidence` -> raw array extraction.
  - `incidentService.getNotes(id)` -> `GET /api/v1/incidents/{id}/notes` -> raw array extraction.
  - `incidentService.getTasks(id)` -> `GET /api/v1/incidents/{id}/tasks` -> raw array extraction.
  - `auditService.emit(...)`.
- Direct `apiFetch`: none in page.
- Hardcoded arrays/constants:
  - `DEFAULT_TASKS`, `MOCK_TASK_OWNERS`, `MOCK_LINK_ASSETS`.

STABILISER USAGE:
- Incident object stabilised.
- Assets/evidence/notes/tasks are raw extracted arrays, not normalised models.

MOCK/LIVE GATING:
- No explicit page check.

BUTTONS & ACTIONS:
- `Escalate`, `Contain`, `Close Incident`, `Open War Room`.
- Tab buttons.
- `Save Description`, `Save Note`, `Add Task`.
- Linked alert/asset/malware/forensics navigation buttons.
- Remove asset/evidence/task toggles are local state only.

MODALS TRIGGERED:
- none shared; page uses confirm dialogs in handlers.

KNOWN ISSUES:
- Secondary incident-related payloads bypass stabiliser.

### Incidents — `src/pages/Incidents.tsx`
DATA SOURCE:
- Services:
  - `incidentService.getUsers()` local in-service hardcoded user list.
  - `incidentService.list(filters)` -> `GET /api/v1/incidents?...` -> `normaliseIncidentList()`.
  - `incidentService.userName()` local mapping helper.
- Direct `apiFetch`:
  - `POST /api/v1/incidents` inside page-local `CreateIncidentModal`.
- Hardcoded arrays/constants:
  - page-local inline `CreateIncidentModal` implementation.

STABILISER USAGE:
- Through `incidentService.list()`.
- Created incident response from direct `apiFetch` is used raw in modal callback.

MOCK/LIVE GATING:
- No explicit page check.

BUTTONS & ACTIONS:
- `New Incident` -> opens inline modal.
- Severity filter chips.
- `Clear`.
- Pagination buttons.
- Modal `Cancel` / `Create`; priority toggle button in modal.

MODALS TRIGGERED:
- Page-local `CreateIncidentModal` only.

KNOWN ISSUES:
- Requested shared component path `src/components/modals/CreateIncidentModal.tsx` does not exist; the modal is inline in page.

### IntruderLive — `src/pages/IntruderLive.tsx`
DATA SOURCE:
- Direct `apiFetch`:
  - `GET /api/v1/intruder/sessions`
  - `GET /api/v1/intruder/blocked`
  - `GET /api/v1/intruder/session-data`
- Services:
  - `auditService.emit(...)`.
  - `showConfirmDialog()`.
- Hardcoded arrays/constants:
  - `ENDPOINTS_MAP`.

STABILISER USAGE:
- `normaliseSession()` and `extractArray()` imported; sessions are normalised manually after raw fetch.
- Blocked IPs and session-data payloads are raw.

MOCK/LIVE GATING:
- No explicit page check.

BUTTONS & ACTIONS:
- Session drawer close.
- `Kill Session`, `Block IP`, `Send to Forensics`, `Escalate to Incident`.
- Tab buttons.
- Session row select.
- `Unblock`.

MODALS TRIGGERED:
- `showConfirmDialog()` for kill/block/unblock flows.

KNOWN ISSUES:
- `blocked` and `session-data` payloads bypass stabiliser.

### Login — `src/pages/Login.tsx`
DATA SOURCE:
- No services or `apiFetch`.
- Uses local storage mock token mapping via auth flow side effects in page.

STABILISER USAGE:
- none.

MOCK/LIVE GATING:
- none.

BUTTONS & ACTIONS:
- Show/hide password toggle.
- Submit/login button -> local mock login flow; disabled while loading.

MODALS TRIGGERED:
- none.

KNOWN ISSUES:
- No backend auth call from this page; it is local-token based.

### MalwareLab — `src/pages/MalwareLab.tsx`
DATA SOURCE:
- Direct `apiFetch`:
  - `GET /api/v1/malwarelab/jobs`.
- Services:
  - `auditService.emit(...)`.
  - `showConfirmDialog()`.
- Hardcoded arrays/constants:
  - page-local result/history/detail structures.

STABILISER USAGE:
- none.

MOCK/LIVE GATING:
- No explicit page check.

BUTTONS & ACTIONS:
- Mode buttons.
- `Run Analysis`.
- Result tab buttons.
- `Export IOCs`.
- `AI Analysis Summary` toggle.
- `Request Deep Analysis` -> confirm dialog.
- `Confirm Threat`, `Mark as False Positive`, `Escalate to Incident`.
- History filter buttons.

MODALS TRIGGERED:
- `showConfirmDialog()` for confirm-threat and deep-analysis flows.

KNOWN ISSUES:
- Job payload is raw; no malware stabiliser exists in `src/utils/stabiliser/`.

### Messages — `src/pages/Messages.tsx`
DATA SOURCE:
- Store/context:
  - `useMessagesCalendar()` -> `collaborationService.listConversations()`, `collaborationService.listMessages()`, `identityService.list()` under the provider.
  - `startWarRoom()` local store only.
- Direct `apiFetch`: none in page.
- Hardcoded arrays/constants:
  - `SELF_ID`.

STABILISER USAGE:
- Indirect through `messages-calendar-store` service calls.

MOCK/LIVE GATING:
- No explicit page check; `MockToggle page="collaboration"` rendered.

BUTTONS & ACTIONS:
- `Start War Room` -> `startWarRoom('INC-' + Date.now()...)` -> local store only.

MODALS TRIGGERED:
- `ScheduleCallModal`.
  - Props: `open`, `defaultConversationId`, `onClose`, `onScheduled`.

KNOWN ISSUES:
- `dmUser` is hardcoded `undefined` at `frontend/src/pages/Messages.tsx:28`, so DM-specific props sent to `ChatTopBar` and `ContextDrawer` are always empty from this page.

### Reports — `src/pages/Reports.tsx`
DATA SOURCE:
- Direct `apiFetch`:
  - `GET /api/v1/reports/summary`.
- Services:
  - `llmService.generate(...)`.
- Hardcoded arrays/constants:
  - `EMPTY_DATA`, `SEVERITIES`, `SEV_COLOUR`, `INC_COLOUR`, `CASE_COLOUR`.
- Modal import:
  - `SendReportModal` from `frontend/src/components/SendReportModal.tsx`.

STABILISER USAGE:
- None in page for summary payload.

MOCK/LIVE GATING:
- `mockConfig.isEnabled('reports')` only gates AI summary fallback text.
- Report summary still loads regardless of mock mode.

BUTTONS & ACTIONS:
- `Send Report` -> opens modal.
- `Export / Print` -> `window.print()`.
- Tab buttons `Current Report` / `Report History`.
- `Generate Summary` -> `llmService.generate()`, disabled when loading.

MODALS TRIGGERED:
- Root `SendReportModal`.
  - Props: `onClose`, `onQueued`.

KNOWN ISSUES:
- Summary response is raw `apiFetch` output with no report stabiliser.
- There are two `SendReportModal` implementations in repo: `frontend/src/components/SendReportModal.tsx` and `frontend/src/components/modals/SendReportModal.tsx`.

### Servers — `src/pages/Servers.tsx`
DATA SOURCE:
- Services:
  - `serverService.list(filters)` -> `GET /api/v1/servers?...` -> `normaliseServerList()`.
  - `serverService.list({ pageSize: 100 })` -> same endpoint for stats.
- Direct `apiFetch`: none.
- Hardcoded arrays/constants:
  - `CPU_MEM_DATA`, `NET_TRAFFIC_DATA`, `UPTIME_DATA`.

STABILISER USAGE:
- Through `serverService.list()`.
- Charts are page-local generated data, not backend.

MOCK/LIVE GATING:
- No explicit page check; `MockToggle page="servers"` only.

BUTTONS & ACTIONS:
- `Clear` filter button.
- Pagination buttons.
- Row selection / detail close button.

MODALS TRIGGERED:
- none.

KNOWN ISSUES:
- Performance/uptime charts are hardcoded/generated.

### Settings — `src/pages/Settings.tsx`
DATA SOURCE:
- Services:
  - `orgConfigService.get()/set()`.
  - `auditService.list({ pageSize: 9999 })`, `auditService.emit(...)`.
  - auth helper `getCurrentUser()`.
- Direct `apiFetch`: none.
- Hardcoded arrays/constants:
  - many modal-local arrays for sessions, api keys, languages, integration options, restore points.

STABILISER USAGE:
- Through `auditService.list()` only.

MOCK/LIVE GATING:
- No explicit `mockConfig.isEnabled()` check in page.

BUTTONS & ACTIONS:
- Numerous local-only settings actions:
  - profile/email/password/MFA/session/API-key/language/invite/bulk-thresholds/integrations/retention/compliance/restore modal buttons.
  - `Test Connection` and `Save Configuration` for AI config are local only except browser `fetch` in `llmService` when user later uses AI.
  - danger-zone reset/purge flows use local confirmations + audit only.

MODALS TRIGGERED:
- Single page-local `SimpleModal` reused for all modal names.

KNOWN ISSUES:
- Most settings are local-storage/UI-only; no backend config endpoints are called.

### SetupWizard — `src/pages/SetupWizard.tsx`
DATA SOURCE:
- `orgConfigService.set(...)` only.
- No `apiFetch`.
- Hardcoded arrays/constants:
  - `STEPS`, `INDUSTRY_OPTIONS`, `INITIAL_FORM`.

STABILISER USAGE:
- none.

MOCK/LIVE GATING:
- none.

BUTTONS & ACTIONS:
- Token chip remove buttons.
- Section `Edit`.
- `Back`, `Use demo data (Coffee Commercial)`, `Next`, `Launch`.

MODALS TRIGGERED:
- none.

KNOWN ISSUES:
- Wizard is local-storage only; no backend setup/save endpoint.

### ThreatIntel — `src/pages/ThreatIntel.tsx`
DATA SOURCE:
- Services:
  - `threatIntelService.list(filters)` -> `GET /api/v1/intel/iocs?...` -> `normaliseIOCList()`.
  - `threatIntelService.listDRP()` -> `GET /api/v1/intel/drp` -> `normaliseDRPList()` + page mapping.
  - `threatIntelService.addTag()` -> `POST /api/v1/intel/iocs/{id}/tags`.
  - `threatIntelService.addIOC()` -> `POST /api/v1/intel/iocs`.
  - `nerdService.scanOrganisationIPs()`.
  - `llmService.generate(...)`.
  - `auditService.emit(...)`.
  - `orgConfigService.get()`.
- Direct `apiFetch`: none in page.
- Hardcoded arrays/constants:
  - `INTEL_TABS`, `THREAT_ACTORS`, `MALWARE_SAMPLES`, multiple source/colour/type chip constants.

STABILISER USAGE:
- IOC and DRP data through service stabilisers.
- NERD results and hardcoded Threat Actors/Malware Samples are not stabilised.

MOCK/LIVE GATING:
- `mockConfig.isEnabled('threat-intel')` in Digital Risk, Threat Actors, Malware Lookup sections.
- IOC table still loads regardless of mock mode.
- Threat Actors and Malware sections use hardcoded samples controlled by mock mode.

BUTTONS & ACTIONS:
- DRP cards: `Escalate to Alert`, `Mark Reviewed`, `Dismiss`.
- IOC hunt widget: search button, `Add to Watchlist`, `Remove`.
- Malware sample `Open`.
- Header buttons: `Export CSV`, `Add IOC`.
- Tab buttons and type filter chips.
- Pagination buttons.
- `Run NERD Scan`, `Create Alert` on NERD rows.
- `Generate Hunt Recommendations`.
- `Refresh Feed`, `Configure Targets`.
- Detail panel buttons: `Enrich`, `Add` tag, `Run Hunt`.

MODALS TRIGGERED:
- `AddIntelModal`.
- `CreateAlertModal` for DRP escalation.
- `CreateAlertModal` for NERD result escalation.

KNOWN ISSUES:
- Hardcoded Threat Actor and malware sample sections remain.

## 2. SHARED COMPONENTS — CURRENT STATE

### Detailed Components

### Topbar — `src/layout/Topbar.tsx`
PROPS RECEIVED:
- `onAIToggle`
- `aiOpen`

DATA SOURCES:
- `getCurrentUser()` local auth helper.
- `notificationService.list()` -> `GET /api/v1/notifications` -> `normaliseNotificationList()`.
- `notificationService.markAllRead()` -> `PATCH /api/v1/notifications/read-all`.

MOCK/LIVE GATING:
- No explicit check; reloads notifications on `eye_mock_config_changed`.

FUNCTIONS:
- `getNotificationSeverity(type)`
- `formatTimeAgo(timestamp)`
- `handleLogout()` local storage clear + full-page redirect.
- `handleMarkAllRead()` service call + local state mutation.
- `handleBellClick()` computes dropdown position + toggles.

KNOWN ISSUES:
- Search input is present but has no handler/state.

### AppShell — `src/layout/AppShell.tsx`
PROPS RECEIVED:
- none

DATA SOURCES:
- `orgConfigService.isConfigured()` only.

MOCK/LIVE GATING:
- none

FUNCTIONS:
- `useEffect()` redirects to `/setup` if org config missing.

KNOWN ISSUES:
- none obvious.

### MockToggle — `src/components/ui/MockToggle.tsx`
PROPS RECEIVED:
- `page?: PageKey`

DATA SOURCES:
- `mockConfig.isEnabled(page)`
- `mockConfig.setGlobal(...)`

MOCK/LIVE GATING:
- yes; reads page-specific state for display.

FUNCTIONS:
- `handleToggle()` calls `mockConfig.setGlobal(!enabled)`.

KNOWN ISSUES:
- The `page` prop affects displayed state, but toggle action is global, not page-specific, at `frontend/src/components/ui/MockToggle.tsx:16-18`.

### AICopilot — `src/components/ui/AICopilot.tsx`
PROPS RECEIVED:
- `open`
- `onClose`

DATA SOURCES:
- `useLocation()`
- `mockConfig.isEnabled(pageKey)`
- `llmService.generate(...)`
- `auditService.emit(...)`
- browser local storage for history and config.

MOCK/LIVE GATING:
- yes; `aiInteractive = mockEnabled || liveProviderConfigured`.

FUNCTIONS:
- `getPageContext()`, `getSuggestedPrompts()`, `getConfidence()`, `getModelName()`, `getPageKey()`, `loadHistory()`, `saveHistory()`
- `sendMessage()`
- `handleAccept()`, `handleDismiss()`, `clearHistory()`, `handleDeepResearch()`

KNOWN ISSUES:
- Deep research only shows confirmation and then calls `llmService.generate()`; no extra page data payload is assembled in this component.

### ConversationList — `src/components/messages/ConversationList.tsx`
PROPS RECEIVED:
- none

DATA SOURCES:
- `useMessagesCalendar()` context only.
- Local modal state.

MOCK/LIVE GATING:
- no explicit check.

FUNCTIONS:
- `relativeTime()`, `getInitials()`, `avatarColour()`
- `toggleMember()`, `handleCreate()` in `NewTeamModal`
- `handleTeamCreated()`

KNOWN ISSUES:
- Search input has no filtering logic.
- New channel creation is local-only; no service/backend call.

### ChatWindow — `src/components/messages/ChatWindow.tsx`
PROPS RECEIVED:
- `conversationId`
- `onScheduleCall?`

DATA SOURCES:
- `useMessagesCalendar()` context.
- `llmService.generate(...)`
- `mockConfig.isEnabled('collaboration')`

MOCK/LIVE GATING:
- yes; AI compose available when collaboration mock is enabled or live AI configured.

FUNCTIONS:
- `handleInputChange()`
- `handleKeyDown()`
- `handleSend()` -> context `sendMessage()`.
- `handleMentionSelect()`
- `handleAiCompose()` -> `llmService.generate()`.
- `handleAttachSelect()` -> schedule call or placeholder text insertion.

KNOWN ISSUES:
- Attachment actions other than schedule only insert placeholder text.

### ContextDrawer — `src/components/messages/ContextDrawer.tsx`
PROPS RECEIVED:
- `open`
- `onClose`
- `conversation`
- `dmUser?`

DATA SOURCES:
- `useMessagesCalendar().getUserById`
- `llmService.generate(...)`
- `mockConfig.isEnabled('collaboration')`

MOCK/LIVE GATING:
- yes; AI summary uses `aiAvailable`.

FUNCTIONS:
- `avatarColour()`, `getInitials()`
- `generateAiSummary()`

KNOWN ISSUES:
- Group-side linked IOC and linked alerts sections are static placeholder text.
- DM rendering depends on `dmUser`; in `Messages.tsx` it is always passed as `undefined`.

### MeetingCard — `src/components/messages/MeetingCard.tsx`
PROPS RECEIVED:
- `content`
- `linkedEntityId?`

DATA SOURCES:
- `useMessagesCalendar().state.calendarEvents`
- parsed `content` string.

MOCK/LIVE GATING:
- no

FUNCTIONS:
- `parseContent(content)`

KNOWN ISSUES:
- `Join Google Meet` button has no `onClick` or link.

### ScheduleCallModal — `src/components/shared/ScheduleCallModal.tsx`
PROPS RECEIVED:
- `open`
- `defaultConversationId?`
- `onClose`
- `onScheduled`

DATA SOURCES:
- `useMessagesCalendar().state`
- `useMessagesCalendar().scheduleCall()`

MOCK/LIVE GATING:
- no explicit check.

FUNCTIONS:
- `addMinutes()`
- `toggleUser()`
- `handleCreate()` -> local context `scheduleCall(...)`.

KNOWN ISSUES:
- Date input uses `min={nowTime}` on `type="date"` at `frontend/src/components/shared/ScheduleCallModal.tsx:115`; value shape does not match date input format.
- Linked incident select only renders `None`; no incident list source.

### SendReportModal — `src/components/modals/SendReportModal.tsx`
PROPS RECEIVED:
- `isOpen`
- `onClose`
- `pageTitle`

DATA SOURCES:
- `identityService.list({ page: 1, pageSize: 100 })` -> recipients.
- Local state only for send flow.

MOCK/LIVE GATING:
- indirect only via `identityService`.

FUNCTIONS:
- `loadRecipients()`
- `handleSubmit()` -> local sent state + timeout, no report service.

KNOWN ISSUES:
- This modal does not queue/send through `reportService` or backend; it is local-only.

### CreateAlertModal — `src/components/modals/CreateAlertModal.tsx`
PROPS RECEIVED:
- `onClose`
- `onCreated`
- `initialValues?`

DATA SOURCES:
- `alertService.createAlert(...)` -> `POST /api/v1/alerts`
- `auditService.emit(...)`
- `getCurrentUser()`, `getCurrentRole()`

MOCK/LIVE GATING:
- no explicit check.

FUNCTIONS:
- `nextAlertId()`
- `addIOC()`, `handleIOCKeyDown()`, `removeIOC()`
- `validate()`
- `handleSubmit()`

KNOWN ISSUES:
- `alertService.createAlert(newAlert)` is not awaited before `onCreated(alertId)`.

### CreateIncidentModal — `src/components/modals/CreateIncidentModal.tsx`
- `MISSING`
- Actual create-incident modal implementation is inline inside `frontend/src/pages/Incidents.tsx`.

### CreateCaseModal — `src/components/modals/CreateCaseModal.tsx`
- `MISSING`
- Actual component exists at `frontend/src/components/CreateCaseModal.tsx`.

### messages-calendar-store — `src/mocks/messages-calendar-store.tsx`
PROPS RECEIVED:
- Provider prop: `children`

DATA SOURCES:
- `collaborationService.listConversations()` -> `GET /api/v1/collaboration/conversations` -> `normaliseConversation()`.
- `collaborationService.listMessages(conversationId)` -> `GET /api/v1/collaboration/messages/{conversationId}` -> `normaliseMessage()`.
- `collaborationService.postMessage(...)` -> `POST /api/v1/collaboration/messages`.
- `identityService.list({ page: 1, pageSize: 100 })` -> `GET /api/v1/identity/users?...`.

MOCK/LIVE GATING:
- no explicit check; reloads on `eye_mock_config_changed`.

FUNCTIONS:
- `toTeamMember()`
- provider effects `loadBaseData()` and `loadMessages()`
- context API:
  - `sendMessage()`
  - `markRead()`
  - `scheduleCall()`
  - `toggleCallMinimised()`
  - `dismissCall()`
  - `setActiveConversation()`
  - `getUserById()`
  - `getConversationById()`
  - `getMessagesForConversation()`

KNOWN ISSUES:
- `calendarEvents` are never loaded from backend; only `scheduleCall()` appends local events.
- `sendMessage()` optimistically updates local state and posts to backend, but does not reconcile response payload.

### Additional `src/components/` and `src/layout/` files

| File | Props | Data Source | Mock/Live Gating | Notes |
|---|---|---|---|---|
| `frontend/src/layout/BackgroundLayer.tsx` | none | none | no | visual only |
| `frontend/src/layout/Sidebar.tsx` | `collapsed`, `onToggle` | auth/org local helpers | no | nav only |
| `frontend/src/components/AIDrawer.tsx` | internal props | local state/UI | no | drawer UI |
| `frontend/src/components/ActiveIncidents.tsx` | dashboard props | props only | no | presentational |
| `frontend/src/components/AlertDetail.tsx` | selected alert + handlers | props only | no | detail panel |
| `frontend/src/components/AlertsTimeline.tsx` | timeline props | props only | no | presentational |
| `frontend/src/components/AuditDetailPanel.tsx` | audit log + callbacks | props only | no | presentational |
| `frontend/src/components/CaseDetail.tsx` | case + callbacks | props only | no | detail drawer |
| `frontend/src/components/ChartCard.tsx` | file is empty | none | no | empty file |
| `frontend/src/components/DataTable.tsx` | table props | props only | no | shared table |
| `frontend/src/components/GlassCard.tsx` | wrapper props | props only | no | presentational |
| `frontend/src/components/IncidentDetail.tsx` | incident + handlers | props only | no | detail panel |
| `frontend/src/components/IncidentTimeline.tsx` | props | props only | no | presentational |
| `frontend/src/components/PromotionTimer.tsx` | props | local timer | no | presentational |
| `frontend/src/components/ResponseActionPanel.tsx` | props | props only | no | action UI |
| `frontend/src/components/SendReportModal.tsx` | `onClose`, `onQueued` | `reportService`, `auditService`, auth | no | root report modal actually used by Reports page |
| `frontend/src/components/SensorHealth.tsx` | props | props only | no | presentational |
| `frontend/src/components/SeverityBadge.tsx` | props | props only | no | presentational |
| `frontend/src/components/ThreatScore.tsx` | props | props only | no | presentational |
| `frontend/src/components/calendar/*` | component props | props only | no | calendar presentational/workspace components |
| `frontend/src/components/dashboard/AIBriefPanel.tsx` | dashboard summary props | props only | no | presentational |
| `frontend/src/components/messages/AlertCard.tsx` | content/link props | context/props | no | presentational card |
| `frontend/src/components/messages/AttachmentMenu.tsx` | `open`, `onSelect` | props only | no | menu only |
| `frontend/src/components/messages/ChatTopBar.tsx` | conversation/dm/drawer props | props only | no | top bar UI |
| `frontend/src/components/messages/IncidentCard.tsx` | content/link props | context/props | no | presentational card |
| `frontend/src/components/messages/MentionPopup.tsx` | `query`, `members`, `onSelect` | props only | no | safe filtered list |
| `frontend/src/components/messages/MessageBubble.tsx` | message/author/isSelf | props only | no | presentational |
| `frontend/src/components/modals/AddIntelModal.tsx` | add IOC modal props | threat intel service/auth likely | no | used by ThreatIntel page |
| `frontend/src/components/shared/LiveCallWidget.tsx` | call props/context | store/context | no | call UI |
| `frontend/src/components/ui/ConfirmDialog.tsx` | global dialog API | local promise store | no | shared confirm |
| `frontend/src/components/ui/GenerateReportButton.tsx` | `pageTitle` | local modal open | no | wrapper control |
| `frontend/src/components/ui/LiveEmptyState.tsx` | presentational props | props only | no | presentational |
| `frontend/src/components/ui/Portal.tsx` | `children` | document body | no | portal only |
| `frontend/src/components/ui/WarRoomFloat.tsx` | none | `warRoomStore` | no | local store widget |
| `frontend/src/components/ui/WorkflowBar.tsx` | props | props only | no | presentational |

## 3. SERVICES — CURRENT STATE

### alertService — `src/services/alertService.ts`
METHODS:
- `list()` -> `GET /api/v1/alerts?...` -> `normaliseAlertList()`
- `getById()` -> `GET /api/v1/alerts/{id}` -> `normaliseAlert()`
- `updateStatus()` -> `PATCH /api/v1/alerts/{id}/status` -> raw `{ ok/error }`
- `createAlert()` -> `POST /api/v1/alerts` -> raw `{ ok/error }`
- `getSources()` -> `GET /api/v1/alerts/sources` -> raw `string[]`
MOCK/LIVE AWARE:
- Does not branch internally; passes `PAGE` to `apiFetch`.

### assetService — `src/services/assetService.ts`
METHODS:
- `list()` -> `GET /api/v1/assets` -> `normaliseAssetList()`
- `getById(id)` -> `GET /api/v1/assets/{id}` -> `normaliseAsset()`
- `getIncidentAssets(id)` -> `GET /api/v1/incidents/{id}/assets` -> raw `extractArray()`
RAW RESPONSES:
- `getIncidentAssets()` returns extracted raw array.

### auditService — `src/services/auditService.ts`
METHODS:
- `emit()` -> `POST /api/v1/audit` -> no return handling.
- `list()` -> `GET /api/v1/audit?...` -> `normaliseAuditList()`
- `getAll()` -> wraps `list()`
- `_reset()` -> no-op

### authService — `src/services/authService.ts`
METHODS:
- `getCurrentRole()`
- `getCurrentUser()`
- `hasMinimumRole()`
ENDPOINT CALLED:
- none
RAW RESPONSES:
- n/a; local mock token map only.

### caseService — `src/services/caseService.ts`
METHODS:
- `list()` -> `GET /api/v1/cases?...` -> `normaliseCaseList()`
- `getById()` -> `GET /api/v1/cases/{id}` -> `normaliseCase()`
- `create()` -> `POST /api/v1/cases` -> raw `Case` response, no stabiliser
- `addUpdate()` -> `POST /api/v1/cases/{id}/notes` -> raw `{ ok/error }`
- `updateStatus()` -> `PATCH /api/v1/cases/{id}/status` -> raw `{ ok/error }`
RAW RESPONSES:
- `create()` returns backend response directly as `Case`.

### collaborationService — `src/services/collaborationService.ts`
METHODS:
- `listConversations()` -> `GET /api/v1/collaboration/conversations` -> `normaliseConversation()`
- `listMessages(conversationId)` -> `GET /api/v1/collaboration/messages/{conversationId}` -> `normaliseMessage()`
- `postMessage()` -> `POST /api/v1/collaboration/messages` -> raw response

### dashboardService — `src/services/dashboardService.ts`
METHODS:
- `getSummary()` -> `GET /api/v1/dashboard/summary` + `GET /api/v1/incidents?page=1&pageSize=3` -> `normaliseDashboardSummary()`
- `getTimeline()` -> `GET /api/v1/dashboard/timeline` -> raw `extractArray()`
- `getToolStatus()` -> `GET /api/v1/integrations/status` -> raw `extractArray()`
- `getTopThreats()` -> `GET /api/v1/threat-intel/top-threats` -> raw manual mapping
- `getDRPSignals()` -> `GET /api/v1/intel/drp?status=new,reviewed&limit=10` -> `normaliseDRPList()`
- `getNetworkStats()` -> `GET /api/v1/dashboard/network` -> raw manual mapping
RAW RESPONSES:
- `getTimeline()`, `getToolStatus()`, `getTopThreats()`, `getNetworkStats()`

### deceptionService — `src/services/deceptionService.ts`
METHODS:
- `list()` -> `GET /api/v1/deception/traps?...` -> `normaliseTrapList()`
- `getById()` -> `GET /api/v1/deception/traps/{id}` -> `normaliseTrap()`
- `deploy()` -> `POST /api/v1/deception/traps` -> raw `DeceptionAsset`

### identityService — `src/services/identityService.ts`
METHODS:
- `list()` -> `GET /api/v1/identity/users?...` -> `normaliseUserList()`
- `toggleLock()` -> `PATCH /api/v1/identity/users/{id}/status`
- `lockUser()` -> `PATCH /api/v1/identity/users/{id}/status`
- `unlockUser()` -> `PATCH /api/v1/identity/users/{id}/status`
- `setUserClearance()` -> `PATCH /api/v1/identity/users/{id}/role`
- `_reset()` -> no-op

### incidentService — `src/services/incidentService.ts`
METHODS:
- `list()` -> `GET /api/v1/incidents?...` -> `normaliseIncidentList()`
- `getById()` -> `GET /api/v1/incidents/{id}` -> `normaliseIncident()`
- `updateStatus()` -> `PATCH /api/v1/incidents/{id}/status`
- `assign()` -> `PATCH /api/v1/incidents/{id}/assign`
- `userName()` -> local mapping only
- `getUsers()` -> local hardcoded list only
- `getAssets()` -> `GET /api/v1/incidents/{id}/assets` -> raw `extractArray()`
- `getEvidence()` -> `GET /api/v1/incidents/{id}/evidence` -> raw `extractArray()`
- `getNotes()` -> `GET /api/v1/incidents/{id}/notes` -> raw `extractArray()`
- `getTasks()` -> `GET /api/v1/incidents/{id}/tasks` -> raw `extractArray()`

### intruderService — `src/services/intruderService.ts`
METHODS:
- `list()` -> `GET /api/v1/intruder/sessions?...` -> `normaliseSessionList()`
- `terminate()` -> `POST /api/v1/intruder/sessions/{id}/kill`
- `_generateRandomEvent()` -> throws
- `_reset()` -> no-op

### llmService — `src/services/llmService.ts`
METHODS:
- `getConfig()`, `setConfig()`, `hasConfiguredLiveProvider()`, `canGenerateLive()`
- `generate(prompt, systemPrompt?, page?)`
- `_callOllama()`
- `_callOpenAI()` -> `POST https://api.openai.com/v1/chat/completions`
- `_callAnthropic()` -> `POST https://api.anthropic.com/v1/messages`
RAW RESPONSES:
- All provider responses are returned raw strings; no stabiliser concept here.
MOCK/LIVE AWARE:
- yes; branches on `mockConfig.isEnabled(page)` or global.

### nerdService — `src/services/nerdService.ts`
METHODS:
- `checkIP(ip)` -> tries `GET /api/v1/nerd/ip/{ip}` first, then live `https://nerd.cesnet.cz/nerd/api/v1/ip/{ip}`
- `scanOrganisationIPs()` -> wraps `checkIP()` across org public IPs
RAW RESPONSES:
- yes; returns manual mapping, no stabiliser.

### notificationService — `src/services/notificationService.ts`
METHODS:
- `list()` -> `GET /api/v1/notifications` -> `normaliseNotificationList()`
- `markAllRead()` -> `PATCH /api/v1/notifications/read-all`

### orgConfigService — `src/services/orgConfigService.ts`
METHODS:
- `get()`
- `set()`
- `isConfigured()`
ENDPOINT CALLED:
- none; local storage only.

### reportService — `src/services/reportService.ts`
METHODS:
- `queueReport()` -> `POST /api/v1/reports` + local simulated status lifecycle
- `getQueue()` -> `GET /api/v1/reports` -> `normaliseReportList()`
- `nextId()`
- `getKPIs()` -> `GET /api/v1/reports/kpis` -> raw manual mapping
- `getHistory()` -> `GET /api/v1/reports/history` -> `normaliseReportList()`
- `_reset()`
RAW RESPONSES:
- `getKPIs()` raw mapping
- `queueReport()` status lifecycle is local simulation independent of backend response

### serverService — `src/services/serverService.ts`
METHODS:
- `list()` -> `GET /api/v1/servers?...` -> `normaliseServerList()`
- `getById()` -> `GET /api/v1/servers/{id}` -> `normaliseServer()`

### threatIntelService — `src/services/threatIntelService.ts`
METHODS:
- `list()` -> `GET /api/v1/intel/iocs?...` -> `normaliseIOCList()`
- `getById()` -> `GET /api/v1/intel/iocs/{id}` -> `normaliseIOC()`
- `listDRP()` -> `GET /api/v1/intel/drp` -> `normaliseDRPList()` + manual mapping
- `listCVEs()` -> `GET /api/v1/intel/cves` -> `normaliseCVEList()`
- `addTag()` -> `POST /api/v1/intel/iocs/{id}/tags`
- `addIOC()` -> `POST /api/v1/intel/iocs`
- `_reset()`

## 4. STABILISER ENGINE — CURRENT STATE

### `src/utils/stabiliser/base.ts`
EXPORTS:
- `extractArray`, `extractObject`, `capitalise`, `titleCase`, `safeStr`, `safeNum`, `safeArr`, `safeBool`, `normaliseSeverity`, `normaliseStatus`, `normaliseDate`, `normalisePagination`, `stabiliserLog`
WHAT IT NORMALISES:
- Base extraction, primitive coercion, enum/date/pagination defaults.

### `alerts.ts`
EXPORTS:
- `normaliseAlert`, `normaliseAlertList`
WHAT IT NORMALISES:
- Alert IDs, timestamps, severity, status, description/source/asset/tags/incident/tactics.

### `assets.ts`
EXPORTS:
- `normaliseAsset`, `normaliseAssetList`
WHAT IT NORMALISES:
- Asset status/risk labels, cpu/memory/disk/alerts/network/tags/lastSeen.

### `audit.ts`
EXPORTS:
- `normaliseAuditLog`, `normaliseAuditList`
WHAT IT NORMALISES:
- Audit identifiers, actor fields, action/result, metadata object.

### `calendar.ts`
EXPORTS:
- `normaliseEvent`, `normaliseEventList`
WHAT IT NORMALISES:
- Date/time extraction, duration, attendee IDs, platform/meet link, event status/severity.

### `cases.ts`
EXPORTS:
- `normaliseCase`, `normaliseCaseList`
WHAT IT NORMALISES:
- Case names/status/assignee/dates/incident links/updates/evidence links.

### `collaboration.ts`
EXPORTS:
- `normaliseConversation`, `normaliseMessage`, `normaliseMessageList`
WHAT IT NORMALISES:
- Conversation type/name/participants/preview/unread/incident link; message IDs/authors/content/timestamps/mentions.

### `dashboard.ts`
EXPORTS:
- `normaliseDashboard`, `normaliseDashboardSummary`
WHAT IT NORMALISES:
- Threat score/trend, alert counters, sensor health, timeline, incidents, top threats.

### `deception.ts`
EXPORTS:
- `normaliseTrap`, `normaliseTrapList`
WHAT IT NORMALISES:
- Trap IDs/type/status/deploy date/location/description/trigger list.

### `files.ts`
EXPORTS:
- `normaliseFile`, `normaliseFileList`
WHAT IT NORMALISES:
- File id/name/uploader/date/size/clearance/category/new flag.

### `incidents.ts`
EXPORTS:
- `normaliseIncident`, `normaliseIncidentList`
WHAT IT NORMALISES:
- Incident severity/status/stage/counts/assignee/tactics/dates.

### `intel.ts`
EXPORTS:
- `normaliseIOC`, `normaliseIOCList`, `normaliseDRP`, `normaliseDRPList`, `normaliseCVE`, `normaliseCVEList`
WHAT IT NORMALISES:
- IOC fields, DRP platform/content/severity/status/date/url, CVE fields.

### `intruder.ts`
EXPORTS:
- `normaliseSession`, `normaliseSessionList`
WHAT IT NORMALISES:
- Session fields including safe `entryPoint`.

### `notifications.ts`
EXPORTS:
- `normaliseNotification`, `normaliseNotificationList`
WHAT IT NORMALISES:
- Notification identity/type/title/message/read/target/time.

### `reports.ts`
EXPORTS:
- `normaliseReport`, `normaliseReportList`, re-export `normaliseStatus`
WHAT IT NORMALISES:
- Report status/requestedBy/requestedAt/format/sections/recipients.

### `servers.ts`
EXPORTS:
- `normaliseServer`, `normaliseServerList`
WHAT IT NORMALISES:
- Hostname/ip/os/role/status/cpu/memory/disk/openAlerts/lastSeen/tags.

### `users.ts`
EXPORTS:
- `normaliseUser`, `normaliseUserList`
WHAT IT NORMALISES:
- User login/name/email/role/department/status/MFA/last login.

MISSING:
- No stabiliser files for:
  - MalwareLab models
  - Forensics models
  - Reports summary/KPI payload shape
  - NERD result model
  - Deception summary model
  - Incident detail subresources (`assets/evidence/notes/tasks`)
  - Case detail subresources (`evidence/timeline/notes/malware-results/forensics-results`)

### `src/utils/mockConfig.ts`
`apiFetch()` step by step:
1. Reads `eye_jwt` from local storage.
2. Calls `mockConfig.isEnabled(page)` to compute `mockEnabled`.
3. Sends `fetch(${API_BASE_URL}${path}, { ...options, headers: ... })`.
4. Headers added:
   - `Content-Type: application/json`
   - `Authorization: Bearer <token>` if token exists
   - `X-Mock-Mode: true|false`
   - `X-Mock-Page: <page>`
   - `X-Data-Source: mock|real`
   - then `options.headers` spread last
5. If response is not OK:
   - for `404` or `503`, returns `{ data: [], pagination: { page: 1, pageSize: 25, total: 0, totalPages: 0 } }`
   - otherwise throws `Error('API error: <status>')`
6. On success, returns `res.json()`.
7. In `catch`:
   - if live mode (`!mockEnabled`), logs warning and returns the same empty paginated structure
   - if mock mode, rethrows.

Mock/live determination:
- `mockConfig.isEnabled(page)` returns `false` when `global` is false, else per-page flag unless that page is explicitly `false`.

## 5. BACKEND — CURRENT STATE

### Mock Router — `backend/app/mock/router.py`

`backend/app/mock/router.py` uses `MockModeRoute`; when `X-Mock-Mode` is not `"true"`, it returns `live_empty_response(request)` instead of executing the endpoint handler.

| Method | Path | Mock Mode Returns | Live Mode Returns | Checks `X-Mock-Mode`? |
|---|---|---|---|---|
| GET | `/dashboard/summary` | `SUMMARY` seed object | empty object/empty shape via `live_empty_response()` | yes |
| GET | `/dashboard/timeline` | `TIMELINE` seed array | empty paginated/list shape | yes |
| GET | `/dashboard/network` | manual network stats object | empty object | yes |
| GET | `/integrations/status` | `TOOL_STATUS` | empty list | yes |
| GET | `/threat-intel/top-threats` | `{ data: TOP_THREATS }` | `{ data: [] }` | yes |
| GET | `/alerts` | paginated alerts | empty paginated | yes |
| GET | `/alerts/sources` | unique sources array | empty list | yes |
| GET | `/alerts/{id}` | matching alert or 404 | empty object | yes |
| POST | `/alerts` | appends and returns alert | `{}` | yes |
| PATCH | `/alerts/{id}/status` | updates and returns alert | `{}` | yes |
| POST | `/alerts/bulk` | `{ updated, failed: [] }` | `{}` | yes |
| GET | `/incidents` | paginated incidents | empty paginated | yes |
| GET | `/incidents/{id}` | matching incident | empty object | yes |
| POST | `/incidents` | created incident object | `{}` | yes |
| PATCH | `/incidents/{id}/status` | updated incident | `{}` | yes |
| PATCH | `/incidents/{id}/assign` | updated incident | `{}` | yes |
| GET | `/cases` | paginated cases | empty paginated | yes |
| GET | `/cases/{id}` | matching case | empty object | yes |
| POST | `/cases` | created case object | `{}` | yes |
| PATCH | `/cases/{id}/status` | updated case | `{}` | yes |
| POST | `/cases/{id}/notes` | created note | `{}` | yes |
| GET | `/identity/users` | paginated users | empty paginated | yes |
| GET | `/identity/users/{id}` | matching user | empty object | yes |
| PATCH | `/identity/users/{id}/status` | updated user | `{}` | yes |
| PATCH | `/identity/users/{id}/role` | updated user | `{}` | yes |
| PATCH | `/identity/users/{id}/clearance` | updated user | `{}` | yes |
| GET | `/assets` | paginated assets | empty paginated | yes |
| GET | `/assets/{id}` | matching asset | empty object | yes |
| GET | `/servers` | paginated servers | empty paginated | yes |
| GET | `/servers/{id}` | matching server | empty object | yes |
| GET | `/deception/traps` | paginated traps | empty paginated | yes |
| GET | `/deception/traps/{id}` | matching trap | empty object | yes |
| PATCH | `/deception/traps/{id}/status` | updated trap | `{}` | yes |
| POST | `/deception/traps` | created trap | `{}` | yes |
| GET | `/deception/summary` | computed summary object | empty object | yes |
| GET | `/intruder/sessions` | paginated sessions | empty paginated | yes |
| GET | `/intruder/sessions/{id}` | matching session | empty object | yes |
| POST | `/intruder/sessions/{id}/kill` | `{ ok: true }` | `{}` | yes |
| GET | `/intel/iocs` | paginated IOCs | empty paginated | yes |
| GET | `/intel/iocs/{id}` | matching IOC | empty object | yes |
| POST | `/intel/iocs` | created IOC | `{}` | yes |
| POST | `/intel/iocs/{id}/tags` | updated IOC | `{}` | yes |
| GET | `/intel/drp` | `{ data: items[:limit] }` | `{ data: [] }` | yes |
| PATCH | `/intel/drp/{id}` | updated signal | `{}` | yes |
| GET | `/intel/threat-actors` | paginated actors | empty paginated | yes |
| GET | `/intel/cves` | paginated CVEs | empty paginated | yes |
| GET | `/notifications` | notifications array | empty list | yes |
| PATCH | `/notifications/read-all` | `{ ok: true }` | `{}` | yes |
| GET | `/nerd` | status object | ready/empty live stub | yes |
| GET | `/nerd/ip/{ip}` | seed result or 404 | `None`/empty | yes |
| POST | `/nerd/scan` | results + `scannedAt` | empty results | yes |
| POST | `/nerd/whois` | manual whois object | empty records | yes |
| POST | `/nerd/dns` | manual dns object | empty records | yes |
| POST | `/ai/{action}` | mock AI result object | live-empty AI result object | yes |
| GET | `/collaboration/conversations` | conversations list | empty list | yes |
| GET | `/collaboration/messages/{id}` | matching messages | empty list | yes |
| POST | `/collaboration/messages` | created message | `{}` | yes |
| GET | `/calendar/events` | events array | empty list | yes |
| POST | `/calendar/events` | created event | `{}` | yes |
| GET | `/reports` | paginated reports | empty paginated | yes |
| POST | `/reports` | created report | `{}` | yes |
| GET | `/reports/kpis` | KPI object | KPI empty object | yes |
| GET | `/reports/history` | history paginated object | empty paginated | yes |
| GET | `/reports/summary` | summary object | live-empty summary object | yes |
| GET | `/audit` | paginated audit logs | empty paginated | yes |
| POST | `/audit` | created audit log | `{}` | yes |
| GET | `/files` | `{ data: FILE_CATEGORIES, pagination: ... }` | empty paginated | yes |
| GET | `/malwarelab/jobs` | paginated jobs | empty paginated | yes |
| POST | `/malwarelab/jobs` | created job | `{}` | yes |
| GET | `/forensics` | paginated jobs | empty paginated | yes |
| POST | `/forensics` | created job | `{}` | yes |
| GET | `/forensics/history` | history object | `{ data: [] }` | yes |
| GET | `/forensics/timeline` | timeline object | `{ data: [] }` | yes |
| GET | `/forensics/artifacts` | artifacts object | `{ data: [] }` | yes |
| GET | `/forensics/detections` | detections object | `{ data: [] }` | yes |
| GET | `/forensics/custody` | custody object | `{ data: [] }` | yes |
| GET | `/forensics/cases` | `{ data: CASES }` | `{ data: [] }` | yes |
| GET | `/cases/{id}/evidence` | `{ data: [...] }` | `{ data: [] }` | yes |
| GET | `/cases/{id}/timeline` | `{ data: [...] }` | `{ data: [] }` | yes |
| GET | `/cases/{id}/notes` | `{ data: updates }` | `{ data: [] }` | yes |
| GET | `/cases/{id}/malware-results` | `{ data: JOBS[:2] }` | `{ data: [] }` | yes |
| GET | `/cases/{id}/forensics-results` | `{ data: JOBS[:2] }` | `{ data: [] }` | yes |
| GET | `/intruder/blocked` | `{ data: [...] }` | `{ data: [] }` | yes |
| GET | `/intruder/session-data` | `{ data: { commands, network, files } }` | `{ data: { commands: [], network: [], files: [] } }` | yes |
| GET | `/incidents/{id}/assets` | `{ data: ASSETS[:2] }` | `{ data: [] }` | yes |
| GET | `/incidents/{id}/evidence` | `{ data: [...] }` | `{ data: [] }` | yes |
| GET | `/incidents/{id}/notes` | `{ data: [...] }` | `{ data: [] }` | yes |
| GET | `/incidents/{id}/tasks` | `{ data: [...] }` | `{ data: [] }` | yes |

### Seeds — `backend/app/seeds/`

| File | Top-level Data | Record Count | Noted Field Facts |
|---|---|---:|---|
| `alerts.py` | `ALERTS` list | 20 | fields include `asset`, `confidence`, `incidentId`, `mitreTactics`, `timestamp` |
| `assets.py` | `ASSETS` list | 10 | fields include `cpu`, `memory`, `network`, `riskLevel`, `tags` |
| `audit.py` | `AUDIT_LOGS` list | 25 | fields include `actorRole`, `ip`, `metadata`, `userAgent` |
| `calendar.py` | `EVENTS` list | 6 | mixed fields: `attendeeIds` and `attendees`, `start`, `startTime`, `time`, `duration` |
| `cases.py` | `CASES` list | 3 | fields include `evidenceLinks`, `incidentIds`, `updates` |
| `collaboration.py` | `CONVERSATIONS` list, `MESSAGES` dict | 5 conversations, 10 seeded messages across 5 keys | conversation fields include both `members` and `participants`; message fields include both `authorId` and `senderId`, both `content` and `text` |
| `dashboard.py` | `DASHBOARD`, aliases `SUMMARY/TIMELINE/TOOL_STATUS`, `TOP_THREATS` | dashboard 1 object, top threats 3 | dashboard trend stored as `"up"` not `"rising"` |
| `deception.py` | `TRAPS`, `TRAP_TRIGGERS` | 8 traps, 6 triggers | trap fields include both `enabled` and `status`, plus `strategy`, `subnet` |
| `files.py` | `FILE_CATEGORIES`, alias `FILES` | 4 categories, 7 flattened files | category records contain nested `files[]`; file fields include `type`, `caseId`, `status`, `tags` beyond file stabiliser schema |
| `forensics.py` | `INVESTIGATIONS`, `FORENSICS_HISTORY`, alias `JOBS` | 4 jobs, 6 history rows | history fields use `risk`/`status` text case not aligned to stabiliser |
| `incidents.py` | `INCIDENTS` list | 3 | fields include `timeline`; no `updatedAt` field in seed records |
| `intruder.py` | `SESSIONS` list | 12 | both `sourceIP` and `sourceIp` appear in field set |
| `malwarelab.py` | `SAMPLES`, `ANALYSIS_HISTORY`, alias `JOBS` | 4 jobs, 5 history rows | `mitreAttck` field is spelled exactly like that in seeds |
| `notifications.py` | `NOTIFICATIONS` list | 4 | fields align closely with notification stabiliser |
| `reports.py` | `REPORTS`, `REPORT_METRICS` | 4 reports | report records use `generatedAt` / `generatedBy`, not `requestedAt` / `requestedBy` |
| `servers.py` | `SERVERS` list | 10 | both `alerts` and `openAlerts` related fields appear across shapes |
| `threat_intel.py` | `IOCS`, `THREAT_ACTORS`, `DRP_FEEDS`, `CVES`, `NERD_RESULTS` | 15, 3, 6, 5, 3 | DRP seed variable is `DRP_FEEDS` while mock store key is `drp_signals`; threat actors use `targetSectors` |
| `users.py` | `USERS` list | 8 | fields align with user stabiliser: `loginId`, `mfaEnabled`, `lastLogin` |

### Auth — `backend/app/auth/router.py`
- `POST /api/v1/auth/login`
  - verifies email/password
  - blocks locked/disabled/terminated users
  - updates `last_login`
  - if MFA enabled returns `{ mfaRequired: true, mfaToken }`
  - else returns `{ mfaRequired: false, token, user }`
- `POST /api/v1/auth/mfa/verify`
  - validates temporary MFA token
  - decrypts stored secret
  - verifies TOTP
  - increments MFA attempts and can lock user after repeated failures
  - returns `{ token, refreshToken, expiresAt, user }`
- `POST /api/v1/auth/mfa/setup`
  - generates secret
  - stores temporary setup secret in Redis for 600s
  - returns QR code base64, secret, issuer
- `POST /api/v1/auth/mfa/confirm`
  - validates TOTP against Redis setup secret
  - encrypts secret onto user
  - enables MFA
- `POST /api/v1/auth/mfa/disable`
  - validates current TOTP
  - disables MFA and clears secret
- `POST /api/v1/auth/refresh`
  - validates refresh token in Redis
  - revokes old refresh token
  - issues new access + refresh token
- `POST /api/v1/auth/logout`
  - returns `{ ok: true }`
- `GET /api/v1/auth/me`
  - returns current user profile payload

### Main — `backend/app/main.py`
Routers mounted:
- `auth_router` at `/api/v1/auth`
- `users_router` at `/api/v1/users`
- `mock_router` at `/api/v1`

Middleware:
- `CORSMiddleware`
  - `allow_origins=settings.cors_origins`
  - `allow_credentials=True`
  - `allow_methods=['*']`
  - `allow_headers=['*']`
  - `expose_headers=['X-Mock-Mode']`

Other endpoints:
- `GET /health`
- `GET /api/v1/mock/status`

## 6. DATA FLOW MAP

- Dashboard -> `dashboardService.getSummary()` -> `GET /api/v1/dashboard/summary` + `GET /api/v1/incidents?page=1&pageSize=3` -> `normaliseDashboardSummary()` -> `setSummary()` ✅
- Dashboard -> `dashboardService.getTopThreats()` -> `GET /api/v1/threat-intel/top-threats` -> manual mapping -> `setTopThreats()` ⚠️
- Dashboard -> `threatIntelService.listDRP()` -> `GET /api/v1/intel/drp` -> `normaliseDRPList()` -> `setSignals()` ✅
- Alerts -> `alertService.list()` -> `GET /api/v1/alerts` -> `normaliseAlertList()` -> `setRows()` ✅
- Alerts -> direct `apiFetch` -> `GET /api/v1/deception/summary` -> NO STABILISER -> `setSummary()` BYPASSED
- Cases -> `caseService.list()` -> `GET /api/v1/cases` -> `normaliseCaseList()` -> `setRows()` ✅
- Cases -> direct `apiFetch` -> `GET /api/v1/incidents?pageSize=200` -> NO STABILISER -> `setIncidents()` BYPASSED
- CaseDetail -> `caseService.getById()` -> `GET /api/v1/cases/{id}` -> `normaliseCase()` -> `setCaseData()` ✅
- CaseDetail -> direct `apiFetch` -> case subresource endpoints -> NO STABILISER -> multiple `set*()` calls BYPASSED
- Incidents -> `incidentService.list()` -> `GET /api/v1/incidents` -> `normaliseIncidentList()` -> `setRows()` ✅
- IncidentDetail -> `incidentService.getById()` -> `GET /api/v1/incidents/{id}` -> `normaliseIncident()` -> `setIncident()` ✅
- IncidentDetail -> `incidentService.getAssets/getEvidence/getNotes/getTasks()` -> incident subresource endpoints -> `extractArray()` only -> page state BYPASSED
- Identity -> `identityService.list()` -> `GET /api/v1/identity/users` -> `normaliseUserList()` -> `setRows()` ✅
- ThreatIntel -> `threatIntelService.list()` -> `GET /api/v1/intel/iocs` -> `normaliseIOCList()` -> `setServiceRows()` ✅
- ThreatIntel -> `threatIntelService.listDRP()` -> `GET /api/v1/intel/drp` -> `normaliseDRPList()` -> `setDrpSignals()` ✅
- Files -> direct `apiFetch` -> `GET /api/v1/files` -> NO FILE STABILISER -> page extraction/state BYPASSED
- Calendar -> direct `apiFetch` -> `GET /api/v1/calendar/events` -> `normaliseEventList()` -> `setEvents()` ✅
- Reports -> direct `apiFetch` -> `GET /api/v1/reports/summary` -> NO STABILISER -> `setReportData()` BYPASSED
- MalwareLab -> direct `apiFetch` -> `GET /api/v1/malwarelab/jobs` -> NO STABILISER -> page state BYPASSED
- ForensicsLab -> direct `apiFetch` -> forensics endpoints -> NO STABILISER -> page state BYPASSED
- Messages -> `MessagesCalendarProvider` -> `collaborationService.listConversations()` -> `GET /api/v1/collaboration/conversations` -> `normaliseConversation()` -> provider state ✅
- Messages -> `MessagesCalendarProvider` -> `collaborationService.listMessages()` -> `GET /api/v1/collaboration/messages/{conversationId}` -> `normaliseMessage()` -> provider state ✅
- Messages -> `scheduleCall()` -> NO API CALL -> local context `calendarEvents/messages/activeCall` only ❌

## 7. CURRENT ISSUES FOUND

| File | Issue Type | Description | Severity |
|---|---|---|---|
| `frontend/src/pages/AssetDetail.tsx:12` | HARDCODED_DATA | Incidents/alerts/CVEs/activity/risk trend are page-local hardcoded arrays. | High |
| `frontend/src/pages/Assets.tsx:97` | HARDCODED_DATA | CPU/memory/network/uptime/process/file/connection data are generated or hardcoded in page. | High |
| `frontend/src/pages/Cases.tsx:127` | BYPASSED_STABILISER | Incident list for case creation uses raw `apiFetch` with no incident service/stabiliser. | Medium |
| `frontend/src/pages/CaseDetail.tsx:97` | BYPASSED_STABILISER | Case detail subresources use raw `apiFetch` and manual mapping. | High |
| `frontend/src/pages/Alerts.tsx:65` | BYPASSED_STABILISER | Deception summary uses raw `apiFetch` with no stabiliser. | Medium |
| `frontend/src/pages/Files.tsx:186` | BYPASSED_STABILISER | Files page bypasses `normaliseFileList()`. | High |
| `frontend/src/pages/ForensicsLab.tsx:170` | BYPASSED_STABILISER | Forensics page consumes raw endpoint payloads. | High |
| `frontend/src/pages/MalwareLab.tsx:147` | BYPASSED_STABILISER | MalwareLab loads raw jobs with no stabiliser. | High |
| `frontend/src/pages/IntruderLive.tsx:400` | BYPASSED_STABILISER | Intruder page mixes partially normalised sessions with raw blocked/session-data payloads. | High |
| `frontend/src/pages/Reports.tsx:94` | BYPASSED_STABILISER | Reports summary payload is used raw. | High |
| `frontend/src/components/ui/MockToggle.tsx:16` | MOCK_BROKEN | Component receives `page`, but toggle action always calls `mockConfig.setGlobal()`. | High |
| `frontend/src/pages/Messages.tsx:28` | DEAD_CODE | `dmUser` is always `undefined`, so DM-specific props are never populated from page. | Medium |
| `frontend/src/components/messages/MeetingCard.tsx:79` | DISABLED_FEATURE | `Join Google Meet` button renders with no action/link. | Medium |
| `frontend/src/components/shared/ScheduleCallModal.tsx:115` | DEAD_CODE | Date input `min` is bound to time string (`nowTime`), not a date string. | Low |
| `frontend/src/components/modals/CreateAlertModal.tsx:114` | BYPASSED_STABILISER | Modal fires create call and immediately calls `onCreated()` without awaiting service result. | Medium |
| `frontend/src/components/modals/CreateIncidentModal.tsx` | BROKEN_IMPORT | Requested path does not exist in repo. | Medium |
| `frontend/src/components/modals/CreateCaseModal.tsx` | BROKEN_IMPORT | Requested path does not exist in repo; actual file is `frontend/src/components/CreateCaseModal.tsx`. | Medium |
| `frontend/src/components/modals/SendReportModal.tsx` | DEAD_CODE | Second report modal implementation exists but Reports page uses different file. | Low |
| `frontend/src/pages/Login.tsx` | HARDCODED_DATA | Login flow is local token mapping only; no backend auth call from page. | Medium |

## 8. SUMMARY

### Pages Status Table

| Page | Data Source | Stabiliser Used | Mock Gated | Live Safe | Issues Count |
|---|---|---|---|---|---:|
| Dashboard | services + NERD | partial | partial | medium | 1 |
| Alerts | service + direct apiFetch | partial | partial | medium | 2 |
| Incidents | service + direct create apiFetch | partial | no explicit | medium | 2 |
| IncidentDetail | service + raw subresources | partial | no explicit | low | 2 |
| Cases | service + raw incident feed | partial | no explicit | medium | 1 |
| CaseDetail | service + raw subresources | partial | no explicit | low | 2 |
| ThreatIntel | services + hardcoded sections | partial | yes | medium | 2 |
| Identity | services + local-only modal actions | yes for AI only | partial | medium | 1 |
| Deception | service + hardcoded assets | yes | medium | 2 |
| Assets | service + hardcoded charts/details | partial | yes | low | 2 |
| AssetDetail | service + hardcoded tabs | partial | no | low | 2 |
| Servers | service + hardcoded charts | yes for toggle only | medium | 1 |
| Files | direct apiFetch | no | no | low | 1 |
| Calendar | direct apiFetch + event stabiliser | yes | no | medium | 1 |
| AuditLogs | service | yes | AI only | high | 0 |
| MalwareLab | direct apiFetch | no | no | low | 1 |
| ForensicsLab | direct apiFetch | no | no | low | 1 |
| Reports | direct apiFetch + root modal | no | AI only | low | 2 |
| Messages | provider services + local schedule/store | partial | no explicit | medium | 2 |
| Settings | local storage + audit service | partial | no | medium | 1 |
| SetupWizard | local storage only | no | no | medium | 1 |
| Login | local storage only | no | no | medium | 1 |

### Services Status Table

| Service | All Methods Stabilised | Endpoints Correct | Issues |
|---|---|---|---|
| alertService | No | Yes | `getSources()` raw; create/update return raw status |
| assetService | No | Yes | `getIncidentAssets()` raw |
| auditService | Mostly | Yes | `emit()` fire-and-forget only |
| authService | n/a | n/a | local-only mock auth mapping |
| caseService | No | Yes | `create()` raw response |
| collaborationService | No | Yes | `postMessage()` raw |
| dashboardService | No | Yes | several raw/manual mappings |
| deceptionService | No | Yes | `deploy()` raw response |
| identityService | Mostly | Yes | mutation methods raw/no stabiliser |
| incidentService | No | Yes | subresource getters raw |
| intruderService | Mostly | Yes | terminate raw |
| llmService | n/a | Mixed | external fetch providers, no stabiliser concept |
| nerdService | No | Yes | raw/manual mapping, no stabiliser |
| notificationService | Yes | Yes | none noted |
| orgConfigService | n/a | n/a | local storage only |
| reportService | No | Yes | KPI raw mapping; local simulated queue lifecycle |
| serverService | Yes | Yes | none noted |
| threatIntelService | Mostly | Yes | DRP manual remap after stabiliser |

### Backend Status Table

| Endpoint | Mock Works | Live Empty | Shape Correct |
|---|---|---|---|
| `/api/v1/alerts*` | Yes | Yes | Mostly |
| `/api/v1/incidents*` | Yes | Yes | Mostly |
| `/api/v1/cases*` | Yes | Yes | Mostly |
| `/api/v1/identity/users*` | Yes | Yes | Mostly |
| `/api/v1/assets*` | Yes | Yes | Mostly |
| `/api/v1/servers*` | Yes | Yes | Mostly |
| `/api/v1/deception*` | Yes | Yes | Mostly |
| `/api/v1/intel/*` | Yes | Yes | Mostly |
| `/api/v1/notifications*` | Yes | Yes | Yes |
| `/api/v1/collaboration/*` | Yes | Yes | Mostly |
| `/api/v1/calendar/events` | Yes | Yes | Mostly |
| `/api/v1/reports*` | Yes | Yes | Mixed |
| `/api/v1/files` | Yes | Yes | Files page expects category nesting; backend returns that |
| `/api/v1/malwarelab/*` | Yes | Yes | Mixed |
| `/api/v1/forensics*` | Yes | Yes | Mixed |

### Top 10 Most Critical Issues

1. `frontend/src/pages/ForensicsLab.tsx` uses only raw `apiFetch` payloads for multiple backend objects with no stabiliser.
2. `frontend/src/pages/MalwareLab.tsx` uses raw malware job payloads with no stabiliser.
3. `frontend/src/pages/Reports.tsx` uses raw summary payloads with no stabiliser.
4. `frontend/src/pages/CaseDetail.tsx` bypasses stabiliser for all case subresources.
5. `frontend/src/pages/IntruderLive.tsx` mixes partially stabilised and raw payloads.
6. `frontend/src/pages/Files.tsx` bypasses the existing file stabiliser.
7. `frontend/src/components/ui/MockToggle.tsx` toggles global mock state even when a page prop is passed.
8. `frontend/src/pages/AssetDetail.tsx` still renders large hardcoded data sets regardless of mock/live mode.
9. `frontend/src/pages/Assets.tsx` still renders hardcoded/generated telemetry and drawer datasets.
10. `frontend/src/pages/Messages.tsx` passes `dmUser` as `undefined`, so DM-specific context is not wired from the page.

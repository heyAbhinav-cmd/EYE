# THREATSAGE AUDIT REPORT
Generated: 2026-03-16
Agent: WARDEN
Sprint: AUDIT_SPRINT v1.0
Owner: Abhinav Kadam

---

## Executive Summary

ThreatSage is a well-structured React 19 + TypeScript SOC dashboard with a clean architecture, solid RBAC skeleton, and strong visual design. The frontend is **100% functional as a mock application** — every page renders, every service responds, every RBAC rule fires — but zero real data flows anywhere. All 10 services are backed by `mock-data.json`; no API client, no backend calls, no WebSocket connections exist. The codebase is production-grade in structure (typed interfaces, audit emission, role-gated actions, test infrastructure) but demo-grade in implementation (hardcoded credentials, seeded mock data, simulated delays). Three critical gaps stand out: (1) no real auth or JWT decoding, (2) the Assets page has no service layer at all, and (3) several spec modules — SetupWizard, MFA screen, CVE feed, demo toggle, and emergency credential flow — are entirely absent. The project is ready for a polished demo but not for any real deployment.

---

## Project Tree

```
threatsaga/
├── THREATSAGE_AUDIT_SPRINT.md
├── THREATSAGE_AUDIT_REPORT.md          ← this file
├── AUDIT_SUMMARY.md                    ← companion file
├── docs/
│   ├── CLAUDE.md
│   ├── DESIGN-SYSTEM.md
│   ├── UIsupport.md
│   ├── demo-mode.md
│   ├── intruder-presence-layer-spec.md
│   ├── rbac-model.md
│   ├── system-architecture.md
│   ├── telemetry-contracts.md
│   ├── training-engine-spec.md
│   ├── ui-ux-completion-spec.md
│   ├── visual-design-system-v2.md
│   ├── creative/
│   │   ├── intruder-presence-layer-spec.md
│   │   └── threat-intelligence-dashboard-directions.md
│   ├── production/
│   │   ├── BELLFIX.md
│   │   ├── PORTAL.md
│   │   ├── UI-FIX-SPRINT.md
│   │   ├── UI-FIX-SPRINT 2.md
│   │   └── UI-FIX-SPRINT-V2.md
│   ├── qa/
│   │   ├── critic-review-threat-intelligence-dashboard.md
│   │   ├── nightwatch-component-spec.md
│   │   └── system-steward-qa-report.md
│   └── research/
│       └── threat-intelligence-dashboard-logic-map.md
└── frontend/
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.ts
    ├── tsconfig.json
    ├── tsconfig.app.json
    ├── tsconfig.node.json
    ├── eslint.config.js
    ├── postcss.config.js
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── index.css
        ├── App.css
        │
        ├── pages/                          (14 files)
        │   ├── Dashboard.tsx
        │   ├── Login.tsx
        │   ├── Alerts.tsx
        │   ├── Incidents.tsx
        │   ├── Cases.tsx
        │   ├── ThreatIntel.tsx
        │   ├── Identity.tsx
        │   ├── IntruderLive.tsx
        │   ├── Deception.tsx
        │   ├── AuditLogs.tsx
        │   ├── Reports.tsx
        │   ├── Settings.tsx
        │   ├── Messages.tsx
        │   └── Calendar.tsx
        │   └── Assets.tsx
        │
        ├── components/                     (35+ files)
        │   ├── ui/
        │   │   └── Portal.tsx
        │   ├── calendar/
        │   │   ├── AgendaView.tsx
        │   │   ├── WeekView.tsx
        │   │   ├── EventCard.tsx
        │   │   ├── EventDetailDrawer.tsx
        │   │   └── IncidentWorkspace.tsx
        │   ├── messages/
        │   │   ├── ConversationList.tsx
        │   │   ├── ChatWindow.tsx
        │   │   ├── ChatTopBar.tsx
        │   │   ├── MessageBubble.tsx
        │   │   ├── AlertCard.tsx
        │   │   ├── IncidentCard.tsx
        │   │   ├── MeetingCard.tsx
        │   │   ├── ContextDrawer.tsx
        │   │   ├── AttachmentMenu.tsx
        │   │   └── MentionPopup.tsx
        │   ├── shared/
        │   │   ├── LiveCallWidget.tsx
        │   │   └── ScheduleCallModal.tsx
        │   ├── AIDrawer.tsx
        │   ├── ActiveIncidents.tsx
        │   ├── AlertDetail.tsx
        │   ├── AlertsTimeline.tsx
        │   ├── ChartCard.tsx
        │   ├── CreateCaseModal.tsx
        │   ├── CaseDetail.tsx
        │   ├── DataTable.tsx
        │   ├── GlassCard.tsx
        │   ├── IncidentDetail.tsx
        │   ├── IncidentTimeline.tsx
        │   ├── SensorHealth.tsx
        │   ├── SeverityBadge.tsx
        │   └── ThreatScore.tsx
        │
        ├── layout/                         (4 files)
        │   ├── AppShell.tsx
        │   ├── BackgroundLayer.tsx
        │   ├── Sidebar.tsx
        │   └── Topbar.tsx
        │
        ├── services/                       (10 files — ALL MOCK)
        │   ├── alertService.ts
        │   ├── auditService.ts
        │   ├── authService.ts
        │   ├── caseService.ts
        │   ├── deceptionService.ts
        │   ├── identityService.ts
        │   ├── incidentService.ts
        │   ├── intruderService.ts
        │   ├── serverService.ts
        │   └── threatIntelService.ts
        │
        ├── types/                          (11 files)
        │   ├── alert.ts
        │   ├── case.ts
        │   ├── dashboard.ts
        │   ├── deception.ts
        │   ├── identity.ts
        │   ├── incident.ts
        │   ├── intruder.ts
        │   ├── messages.ts
        │   ├── server.ts
        │   ├── telemetry.ts
        │   └── threatIntel.ts
        │
        ├── hooks/
        │   └── useTheme.ts
        │
        ├── lib/
        │   └── cluster.ts
        │
        ├── constants/
        │   └── calendar.ts
        │
        ├── styles/
        │   ├── theme.css
        │   └── zindex.ts
        │
        ├── mocks/
        │   ├── mock-data.json              (~8000+ lines of seed data)
        │   └── messages-calendar-store.tsx
        │
        └── test/                           (21 files)
            ├── setup.ts
            ├── Alerts.test.tsx
            ├── AuditLogs.test.tsx
            ├── Cases.test.tsx
            ├── Deception.test.tsx
            ├── Identity.test.tsx
            ├── Incidents.test.tsx
            ├── IntruderLive.test.tsx
            ├── Login.test.tsx
            ├── Servers.test.tsx
            ├── ThreatIntel.test.tsx
            ├── ThreatScore.test.tsx
            ├── alertService.test.ts
            ├── auditService.test.ts
            ├── caseService.test.ts
            ├── deceptionService.test.ts
            ├── identityService.test.ts
            ├── incidentService.test.ts
            ├── intruderService.test.ts
            ├── serverService.test.ts
            └── threatIntelService.test.ts
```

---

## Auth Flow Status

### Checklist

| Item | Status | Detail |
|------|--------|--------|
| SetupWizard component | ❌ MISSING | Not implemented. No `/setup` route exists. |
| Login component | ✅ EXISTS | `Login.tsx` — form-based, hardcoded single credential |
| MFA component | ❌ MISSING | No MFA screen exists anywhere in the codebase |
| AppShell component | ✅ EXISTS | `AppShell.tsx` — full layout with sidebar, topbar, AI drawer |
| `ts_jwt` token set on login | ✅ MOCK | `localStorage.setItem('ts_jwt', 'mock-jwt-level-A')` — hardcoded string, not a real JWT |
| `ts_jwt` token read for auth | ✅ EXISTS | `isAuthenticated()` in App.tsx checks `!!localStorage.getItem('ts_jwt')` |
| `ts_theme` preference set/read | ✅ EXISTS | `useTheme.ts` hook reads/writes `ts-theme` (note: key is `ts-theme`, not `ts_theme`) |
| Route guards on protected pages | ✅ EXISTS | `ProtectedRoute` wrapper in App.tsx redirects unauthenticated users to `/login` |
| Clearance level decoded from JWT | ❌ BROKEN | `authService.ts` does NOT decode a real JWT. It does a direct string lookup: `MOCK_TOKEN_MAP['mock-jwt-level-A'] === 'A'`. No actual JWT decode (no `atob`, no `jose`, no `jwt-decode` library). |
| Role stored in context/state | ⚠️ PARTIAL | Role is derived on every `getCurrentRole()` call via localStorage read. No React context. Means any component can call `hasMinimumRole()` but there is no centralised role context that could be invalidated. |
| Logout clearing token | ✅ EXISTS | `handleLogout()` in Topbar.tsx removes `ts_jwt` from localStorage |
| Login audit emission | ❌ MISSING | `auth.login` and `auth.logout` are listed as valid audit actions but never emitted |

### Key Finding
The auth flow is structurally correct but entirely mock. The actual login credentials are hardcoded as `admin@threatsage.io` / `demo1234`. Entering these sets `ts_jwt = 'mock-jwt-level-A'` in localStorage — a plain string, not a signed JWT. Role extraction is a dictionary lookup on this string, not a cryptographic decode. This is appropriate for demo purposes but would need a full replacement before any real deployment.

---

## RBAC Implementation Status

### Role Hierarchy
Defined correctly in `authService.ts`:
```
A (rank 5) > B (rank 4) > C (rank 3) > D (rank 2) > E (rank 1)
```

### Permission Matrix — Actual Implementation vs Spec

| Module / Action | Spec Level | Implemented | Check Location | Notes |
|----------------|------------|-------------|---------------|-------|
| Dashboard (view) | All | ✅ All | None | No gating — any auth'd user |
| Alerts (view list) | C+ | ✅ C+ | alertService.list() | Returns empty for D/E |
| Alerts (update status) | C+ | ✅ C+ | alertService.updateStatus() | Emits audit on deny |
| Alerts (create) | C+ | ⚠️ Partial | Alerts.tsx — no explicit check | Button always visible to all auth'd users |
| Cases (view) | C+ | ✅ C+ | caseService.list() | Row-level: C sees only own cases |
| Cases (create) | B+ | ✅ B+ | caseService.create() + Cases.tsx | Button hidden for C/D/E |
| Cases (update/close) | B+ | ✅ B+ | caseService.updateStatus() | |
| Incidents (view) | C+ | ✅ C+ | incidentService.list() | |
| Incidents (update status) | B+ | ✅ B+ | incidentService.updateStatus() | |
| Incidents (assign) | B+ | ✅ B+ | incidentService.assign() | |
| Threat Intel (view) | C+ | ✅ C+ | ThreatIntel.tsx explicit check | "Access Denied" page for D/E |
| Threat Intel (tag IOC) | B+ | ✅ B+ | threatIntelService.addTag() | |
| Deception (view) | C+ | ✅ C+ | Deception.tsx explicit check | "Access Denied" page |
| Deception (deploy) | B+ | ✅ B+ | deceptionService.deploy() | |
| Intruder Live (view) | All | ✅ All (implicit) | No explicit page guard | Any auth'd user |
| Intruder Live (terminate) | B+ | ✅ B+ | intruderService.terminate() | |
| Identity & Access (view) | B+ | ✅ B+ | Identity.tsx — hasMinimumRole('B') | "Access Denied" for C/D/E |
| Identity (lock/unlock) | A | ✅ A | identityService.toggleLock() + canLock var | |
| Identity (create user) | ❌ Not in spec | N/A | CreateUserModal added in sprint | Newly added |
| Audit Logs (view) | A | ✅ A | AuditLogs.tsx — hasMinimumRole('A') | "Access Denied" for B/C/D/E |
| Reports (view) | B+ | ❌ No check | Reports.tsx — no RBAC | Any auth'd user can see reports |
| Settings (profile) | All | ✅ All | Settings.tsx hasRole('E') | |
| Settings (security) | D+ | ✅ D+ | Settings.tsx hasRole('D') | |
| Settings (user mgmt) | B+ | ✅ B+ | Settings.tsx hasRole('B') | |
| Settings (backup/danger) | A | ✅ A | Settings.tsx hasRole('A') | |
| Assets page | ❌ None | ❌ No check | Assets.tsx — no RBAC at all | Fully open page |
| Messages | ❌ None | No check | Messages.tsx — no RBAC | Fully open page |
| Calendar | ❌ None | No check | Calendar.tsx — no RBAC | Fully open page |
| Block IP action | ❌ Not built | MISSING | No IP block feature exists | |
| Clearance promotion (A only) | A | ✅ A | Identity.tsx — changeClearance | 30-min timer implemented |
| Hard cap A/B = 2 accounts | Spec | ❌ Not enforced | CreateUserModal shows warning text only | Quota not enforced programmatically |
| Dashboard widgets by role | All | ❌ Not implemented | Dashboard renders same for all levels | All widgets always visible |

### Critical RBAC Gaps
1. **Reports page** — no RBAC guard. Level E users can view all reports and trigger the export modal.
2. **Assets page** — completely unguarded. No service layer, no role check.
3. **Dashboard widgets** — spec requires level-dependent widget visibility. Currently all widgets are visible to any authenticated user regardless of level.
4. **Hard cap enforcement** — the 2-account cap for levels A and B is mentioned in the CreateUserModal as a warning label but never enforced programmatically.
5. **Sidebar navigation** — all nav items visible to all authenticated users. Level E should not see Incidents, Cases, ThreatIntel, Identity, etc. in the sidebar.

---

## Module Completeness

| Module | Status | Notes |
|--------|--------|-------|
| Dashboard | ✅ EXISTS | ThreatScore, ActiveIncidents, AlertsTimeline, SensorHealth. Loads mock data. Role-based widget filtering absent. |
| Alerts | ✅ EXISTS | List, filter, search, paginate, update status, create local alert, detail drawer. Full workflow present with mock service. |
| Incidents | ✅ EXISTS | List, filter, drill-down, timeline, status change, assignment. Full workflow present. |
| Threat Intel / CVE Feed | ⚠️ PARTIAL | IOC list, tagging, filtering — present. Real CVE feed via NVD API — absent. Only mock IOC data. No API call structure. |
| Identity & Access | ✅ EXISTS | User list, lock/unlock, clearance change with 30-min countdown, password reset modal, generate access ID, create user modal, message user. Most spec features present. |
| Communication & Collaboration | ✅ EXISTS | Full Teams-style messaging: conversations, DMs, messages, attachments menu (mock), mentions popup, meeting cards, calendar integration, live call widget. |
| Audit Log | ⚠️ PARTIAL | Log display, filtering, detail panel — present. Append-only enforcement — not technically enforced (service allows _reset() in tests). auth.login/logout not emitted. |
| Reports | ⚠️ PARTIAL | Charts present (severity, incident, case breakdown). Export modal UI present. Actual file export / email sending — absent. No RBAC guard on page. |
| Settings | ✅ EXISTS | Theme toggle, role-based section visibility, profile info, session display. Actions are non-functional (no-op saves). |
| AI Co-pilot Drawer | ⚠️ PARTIAL | Right-side panel exists, toggles open/close, shows MITRE tactics. No real LLM integration. Static mock content only. |
| SetupWizard | ❌ MISSING | No component, no route. |
| MFA Screen | ❌ MISSING | No component, no route. Login goes directly to dashboard after single credential check. |
| Deception | ✅ EXISTS | Asset list, deploy modal, trigger history, status management. |
| Intruder Live | ✅ EXISTS | Live session table, auto-refresh (5s), terminate action, severity filtering, random event generation. |
| Assets (formerly Servers) | ⚠️ PARTIAL | Visual table + charts present. No service layer. No RBAC. Pure mock data inline in component. |
| Calendar | ✅ EXISTS | Agenda view, week view, event cards, incident workspace modal, live time indicator, collision detection. |

---

## Mock Data Locations

| File | Approx. Lines | Data Type | MockEngine Key |
|------|--------------|-----------|---------------|
| `mocks/mock-data.json` | ~8000+ | All seed data (alerts, incidents, cases, users, servers, sessions, iocs, deception assets, audit logs, dashboard summary) | `mock_engine.seed` |
| `mocks/messages-calendar-store.tsx` | ~560 | SOC team members, conversations, messages, calendar events, active call | `mock_engine.messages` |
| `services/authService.ts` | 15-30 | MOCK_TOKEN_MAP (5 tokens), MOCK_USER_MAP (5 identities) | `mock_engine.auth` |
| `services/incidentService.ts` | ~19 | MOCK_USERS map (userId → display name) | `mock_engine.users` |
| `pages/Login.tsx` | ~45-60 | Hardcoded credential: `admin@threatsage.io` / `demo1234`, 800ms delay | `mock_engine.auth` |
| `pages/Dashboard.tsx` | ~30-50 | 600ms simulated fetch delay | `mock_engine.delays` |
| `pages/Alerts.tsx` | ~180-200 | ALT-901+ local ID sequence, hardcoded confidence=75 | `mock_engine.alerts` |
| `pages/Assets.tsx` | ~30-90 | ASSETS_DATA inline array (7 assets), CPU_MEM_DATA (Math.random), NET_TRAFFIC_DATA (Math.random), UPTIME_DATA | `mock_engine.assets` |
| `pages/Cases.tsx` | ~40 | MOCK_USERS (user-001 → 'Abhinav Kadam', etc.) | `mock_engine.users` |
| `pages/AuditLogs.tsx` | ~160-200 | MOCK_IPS per userId, getMockMeta() returning fake user agent, API version, response times | `mock_engine.audit_meta` |
| `pages/IntruderLive.tsx` | Service | Auto-generates random events: random endpoints, processes, actions, severities, users | `mock_engine.intruder` |
| `pages/Reports.tsx` | ~60-100 | Aggregates from mock-data.json; chart data derived from mock alerts/incidents/cases | `mock_engine.reports` |
| `pages/Settings.tsx` | ~50 | Session token display (reads literal mock token string), login timestamp | `mock_engine.session` |
| `components/AIDrawer.tsx` | ~10-20 | MITRE_TACTICS static array (TA0001, TA0003, TA0040 only) | `mock_engine.ai` |
| `components/calendar/IncidentWorkspace.tsx` | All | MOCK_TIMELINE, MOCK_EVIDENCE, MOCK_AI, MOCK_CHAT — all hardcoded | `mock_engine.incidents` |
| `layout/Topbar.tsx` | ~13-18 | MOCK_NOTIFICATIONS (4 notifications), MOCK_USER (name, initials) | `mock_engine.notifications` |

**Summary:** Approximately **95%** of visible UI data is mock. The remaining 5% is derived logic (date calculations, filtering, sorting) applied to mock data.

---

## UI Spec Compliance

| Requirement | Status | Notes |
|-------------|--------|-------|
| Base background #020408 | ✅ PASS | `--bg-base: #020408` in theme.css |
| Glassmorphism with blur on cards/panels | ✅ PASS | `.glass-card` applies `backdrop-filter: blur(16px)`. GlassCard component used throughout. |
| Cyan/blue accent glows on interactive elements | ✅ PASS | AI Copilot button has `box-shadow` glow. Accent colors `#00E5FF`, `#2979FF` used extensively. |
| Watermark "Abhinav Kadam" | ✅ PASS | Present in Sidebar.tsx bottom section (lower-right when expanded) |
| Collapsible sidebar | ✅ PASS | `collapsed` state in AppShell, animated with Framer Motion, 240px → 64px |
| Right-side AI co-pilot drawer | ✅ PASS | `AIDrawer.tsx` slides in from right, triggered by topbar button |
| Enterprise density layout | ✅ PASS | Dense tables, compact badges, small font sizes (10-13px), consistent with SOC UX |
| Clearance badge for logged-in user | ⚠️ PARTIAL | Topbar shows name + "Level A · Senior Admin" but uses hardcoded `MOCK_USER` — not derived from actual JWT role. Level badge not shown on mobile (hidden md:block). |
| Charts present on dashboard | ✅ PASS | AlertsTimeline (recharts AreaChart), ThreatScore (gauge-like), SensorHealth (status grid), ActiveIncidents list |
| Audit-friendly interface (timestamps, actor IDs) | ✅ PASS | AuditLogs shows ISO timestamps, actor IDs, action strings, result badges, and a detail panel with metadata |
| Theme light/dark toggle | ✅ PASS | `useTheme.ts` hook, stored as `ts-theme` in localStorage |
| Responsive/collapsible mobile layout | ⚠️ PARTIAL | Sidebar collapses, some text hidden on mobile (`hidden md:block`). Full mobile responsiveness not audited. |
| PIXELS_PER_MINUTE calendar constant | ✅ PASS | `constants/calendar.ts` exports `PIXELS_PER_MINUTE = 2`, `HOUR_PX = 120` |
| Z-index hierarchy | ✅ PASS | `styles/zindex.ts` defines Z.BACKGROUND, Z.PAGE_PANELS, Z.MODALS, Z.AI_COPILOT, Z.MENUS_DROPDOWNS |
| Notification dropdown via React Portal | ✅ PASS | `components/ui/Portal.tsx` + `Topbar.tsx` portal implementation complete |

---

## Missing Features

| Feature | Built? | Notes |
|---------|--------|-------|
| Alert expand panel | ✅ YES | `AlertDetail.tsx` drawer — opens on row click in Alerts.tsx |
| Alert investigation workflow | ⚠️ PARTIAL | Status change present. No dedicated investigation workflow (no evidence attachment, no linked case creation from alert, no analyst assignment on alert). |
| Incident drill-down with full timeline | ✅ YES | `IncidentDetail.tsx` + `IncidentTimeline.tsx` — timeline events, status change, assignment |
| IP block action button | ❌ NO | Not present anywhere. No "Block IP" button in alerts, intruder, or threat intel pages. |
| User clearance promotion with 30-min countdown | ✅ YES | `Identity.tsx` — ClearanceModal with `permanent` / `temporary` modes. 30-min countdown timer with `setInterval`. Reissue button. |
| CVE feed via NVD API | ❌ NO | ThreatIntel shows IOCs but there is no CVE-specific section, no NVD API call structure, no CVE feed component. |
| Append-only audit log | ⚠️ PARTIAL | AuditLogs displays correctly and `emit()` only appends. However, `_reset()` method exists (test helper) and service does not use an immutable store. auth.login / auth.logout events never emitted. |
| Demo/mock toggle button | ❌ NO | Described in docs/demo-mode.md. No toggle UI component exists. |
| Master code emergency credential flow | ❌ NO | No emergency override mechanism exists anywhere. |
| Permanent TS-ID identity system | ⚠️ PARTIAL | `generateAccessId()` function in Identity.tsx generates TS-XXXX-XXXX format IDs. CreateUserModal shows generated ID. But IDs are not persisted, not stored in user records in mock-data.json, and `getLoginId()` derives IDs from userId number rather than using the generated format. |

---

## Broken Imports & Dependencies

### Import Issues

| File | Issue | Severity |
|------|-------|----------|
| `pages/Assets.tsx` | Does not import `serverService` or any service — pure inline mock. No type imports from `types/server.ts`. Uses its own inline `Asset` interface that duplicates/conflicts with `Server` type. | MEDIUM |
| `pages/Servers.tsx` | File still exists at original path. App.tsx now imports `Assets.tsx` for `/assets` route. `Servers.tsx` is orphaned — not imported anywhere. Should be deleted to avoid confusion. | LOW |
| `layout/Topbar.tsx` | Imports `Z` from `@/styles/zindex` but then uses hardcoded `99999` in the Portal dropdown instead of `Z.MENUS_DROPDOWNS`. Inconsistency — not a broken import but a code smell. | LOW |
| `components/calendar/AgendaView.tsx` | Imports `CALENDAR_HOUR_START`, `CALENDAR_HOUR_END`, `HOUR_PX`, `PIXELS_PER_MINUTE` from `@/constants/calendar`. These constants must exist and be correct — verified present. | ✅ OK |

### Missing Dependencies

| Package | Used In | In package.json? | Notes |
|---------|---------|------------------|-------|
| `ReactDOM` (for Portal) | `components/ui/Portal.tsx` | ✅ YES (part of `react-dom`) | Correct — no separate install needed |
| `axios` / fetch wrapper | Services | ❌ NOT PRESENT | No HTTP client. All services are mock. When real API is built, will need `axios` or native `fetch` wrappers. Not a current bug. |
| `jwt-decode` / `jose` | authService | ❌ NOT PRESENT | No JWT decode library. Auth is a plain string lookup. Critical gap for real auth. |
| `d3` | Mentioned in CLAUDE.md as stack | ❌ NOT IN package.json | D3.js not installed. Not used in current code. CLAUDE.md lists it as intended stack. |

### TypeScript Issues

| File | Issue | Severity |
|------|-------|----------|
| `pages/Reports.tsx` | Multiple `any` types on Recharts tooltip callbacks (`PieTooltip`, `BarTooltip`, `ChartTooltip`) | LOW (suppressed with eslint-disable) |
| `pages/Assets.tsx` | `any` type on `ChartTooltip` | LOW (suppressed with eslint-disable) |
| `pages/Servers.tsx` | Duplicate `ChartTooltip` with `any` | LOW (orphaned file) |
| `services/caseService.ts` | `_reset()` method exposes internal state — test-only but exported | LOW |
| Multiple services | `_reset()` methods are public — could be called accidentally | LOW |

### Config Issues

| Item | Status | Notes |
|------|--------|-------|
| Tailwind config | ⚠️ MINIMAL | `tailwind.config.js` has no custom theme. Design tokens are CSS vars in `theme.css`, not Tailwind tokens. Means Tailwind utilities for custom colors (e.g., `bg-accent`) don't exist — only inline styles and CSS vars work. |
| `ts-theme` vs `ts_theme` | ⚠️ MISMATCH | Spec defines `ts_theme` (underscore). `useTheme.ts` uses `ts-theme` (hyphen). Minor inconsistency. |

---

## Code Quality Flags

### `any` Types
| File | Count | Lines (approx) | Context |
|------|-------|----------------|---------|
| `pages/Reports.tsx` | 3 | ~200, ~220, ~240 | Recharts tooltip callbacks |
| `pages/Assets.tsx` | 1 | ~175 | Recharts ChartTooltip |
| `pages/Servers.tsx` | 1 | ~108 | Recharts ChartTooltip (orphaned) |

**Total: 5 instances** — all suppressed with `eslint-disable`, all in Recharts tooltip contexts where Recharts' own typing is weak.

### `console.log` Statements
**Count: 0** — None found in production source code.

### Empty Catch Blocks
**Count: 0** — All try-catch blocks have explicit error handling or state updates.

### Components Over 300 Lines
| File | Approx. Lines | Action |
|------|--------------|--------|
| `pages/Alerts.tsx` | ~552 | Split: extract `CreateAlertModal`, `AlertFilters`, `AlertTable` |
| `pages/ThreatIntel.tsx` | ~560 | Split: extract `AddIntelModal`, `IOCTable`, `IOCDetail` |
| `pages/Identity.tsx` | ~820 | Split: modals already partially extracted, but main component still very large |
| `pages/AuditLogs.tsx` | ~396 | Borderline — extract `AuditDetail` panel |
| `pages/Reports.tsx` | ~395 | Extract chart components |
| `pages/Settings.tsx` | ~418 | Split settings sections into sub-components |
| `pages/Assets.tsx` | ~435 | Extract `AssetTable`, separate chart section |
| `mocks/messages-calendar-store.tsx` | ~560 | Separate seed data from store logic |

### Missing `key` Props
**Count: 0** — All mapped lists use proper `key` props. `DataTable` uses `getRowKey` callback pattern.

### Hardcoded Z-Index Inconsistency
| File | Issue |
|------|-------|
| `layout/Topbar.tsx` | Portal dropdown uses `zIndex: 99999` directly despite `styles/zindex.ts` existing with `Z.MENUS_DROPDOWNS = 10000`. Should use the constant. |
| `layout/Sidebar.tsx` | Uses Tailwind class `z-20` rather than `Z` constants |
| `layout/Identity.tsx` | ModalBackdrop uses `Z.MODALS` — correct |
| `components/AIDrawer.tsx` | Uses `Z.AI_COPILOT` — correct |

### Inline Styles vs Tailwind
The codebase uses a heavy mix of inline `style={{}}` objects and Tailwind classes. This is partly intentional (CSS custom properties require inline styles) but several patterns could be Tailwind:
- `display: 'flex', alignItems: 'center', gap: '10px'` → `flex items-center gap-2.5`
- `fontSize: '10px'`, `fontWeight: 700` → `text-[10px] font-bold`
- Most conditional colors use inline styles correctly (CSS vars or dynamic values)

This is a low-priority issue — the codebase is visually consistent and the mixed approach is pragmatic.

---

## Priority Action List

| # | Action | Urgency | Files Affected |
|---|--------|---------|---------------|
| 1 | **Add RBAC guard to Reports page** — Level E users must not see all reports. Add `hasMinimumRole('B')` check with "Access Denied" state, consistent with AuditLogs and ThreatIntel pattern. | 🔴 Critical | `pages/Reports.tsx` |
| 2 | **Add RBAC guard and service layer to Assets page** — Page is completely open and uses inline mock data. Add role check (C+), create `assetService.ts` backed by mock-data.json. | 🔴 Critical | `pages/Assets.tsx`, new `services/assetService.ts` |
| 3 | **Hide sidebar nav items by role** — Level D/E users see all nav links. Sidebar should filter `NAV_ITEMS` based on `getCurrentRole()`. | 🔴 Critical | `layout/Sidebar.tsx` |
| 4 | **Fix dashboard widget gating** — All widgets visible to all roles. Spec requires level-based visibility. Add role checks around each Dashboard section. | 🟠 High | `pages/Dashboard.tsx` |
| 5 | **Emit auth.login and auth.logout audit events** — Login.tsx sets token but never calls `auditService.emit({ action: 'auth.login', ... })`. Logout in Topbar.tsx same gap. | 🟠 High | `pages/Login.tsx`, `layout/Topbar.tsx` |
| 6 | **Enforce A/B hard cap in CreateUserModal** — Currently shows warning text only. Must check count of existing A or B users and disable submission if cap reached. | 🟠 High | `pages/Identity.tsx` |
| 7 | **Build CVE feed section in ThreatIntel** — Spec requires NVD API integration. At minimum, add a `cveService.ts` stub with mock CVE data (CVE ID, CVSS score, description, affected products) and a CVE tab in ThreatIntel.tsx. | 🟠 High | `pages/ThreatIntel.tsx`, new `services/cveService.ts` |
| 8 | **Add IP Block action to Alerts and Intruder pages** — Spec requires this as a B+ action. Add "Block IP" button on alert detail drawer and intruder session row. Create `blocklistService.ts` mock. | 🟠 High | `pages/Alerts.tsx`, `pages/IntruderLive.tsx`, `components/AlertDetail.tsx` |
| 9 | **Delete orphaned Servers.tsx** — File is no longer imported. Causes confusion and potential test failures if test suite references it. | 🟡 Medium | `pages/Servers.tsx`, `test/Servers.test.tsx` |
| 10 | **Build SetupWizard component and MFA screen** — Both are in the auth flow spec and completely absent. SetupWizard handles first-run org setup. MFA screen handles TOTP/OTP verification post-login. Without these, the auth flow spec is incomplete. | 🟡 Medium | New: `pages/SetupWizard.tsx`, `pages/MFA.tsx`, `App.tsx` |

---

*THREATSAGE AUDIT REPORT v1.0 — WARDEN | 2026-03-16*
*All findings are read-only observations. No files were modified during this audit.*

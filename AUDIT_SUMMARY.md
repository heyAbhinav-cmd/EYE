# AUDIT SUMMARY — THREATSAGE SOC DASHBOARD
**Written for:** Abhinav Kadam (Project Owner)
**Date:** 2026-03-16
**Produced by:** WARDEN (Audit & Assessment Agent)
**Companion to:** THREATSAGE_AUDIT_REPORT.md

---

## 1. Project Health Overview

### What is the overall state of the project?

ThreatSage is in a strong demo-ready state. The frontend is visually polished, architecturally well-organised, and contains more real functionality than most portfolio SOC projects. You have 14 distinct pages, 35+ components, 10 typed service files, 21 tests, a proper design system with CSS variables and glass-morphism, and a complete role-based access control (RBAC) skeleton. The project looks and feels like a real enterprise product.

However, underneath the surface, every single piece of data in the application is fake. There is no backend, no database, no real API calls, no real JWT authentication, and no real-time data of any kind. The application is 100% functional as a mock — meaning every click works, every table loads, every modal opens — but all the data driving those interactions comes from a single 8,000-line JSON file called `mock-data.json`, not from any real system.

### What percentage of the expected features are built?

Looking at the 10 modules defined in the spec:

- **Fully built (EXISTS):** Dashboard, Alerts, Incidents, Identity & Access, Communication & Collaboration, Deception, Intruder Live, Settings, Calendar — **9 out of 10 core modules** have working implementations
- **Partially built (PARTIAL):** Threat Intel (missing CVE feed), Audit Log (auth events not emitted), Reports (no real export), AI Co-pilot (no real LLM), Assets (no service layer), Intruder Live (random data only)
- **Completely missing (MISSING):** SetupWizard, MFA screen

Overall, roughly **60–65% of the specced functionality is built and working** in some form. The remaining 35–40% is either scaffolded but incomplete, or not started at all.

### What percentage is mock/fake data vs real functionality?

Approximately **95% of visible data is fake.** Every number you see on the dashboard, every alert in the table, every user in the identity panel, every audit log entry, every incident timeline — all of it comes from either `mock-data.json` or a small inline mock array inside the component itself. The remaining 5% is logic that operates on that fake data: sorting, filtering, date formatting, role checking, and UI state transitions.

### Is the project demo-ready right now? Why or why not?

**Yes — for a visual demo to a recruiter or interviewer, ThreatSage is ready right now.** The UI is impressive, the design system is consistent, the interactions work, and the breadth of features is clearly visible. Someone watching a screenshare walkthrough would see a production-quality SOC dashboard.

However, there are specific gaps that could cause embarrassment in a live demo if the wrong page is visited or the wrong button is clicked:
- The Reports page has no access control — anyone can see it
- The Assets page has no access control and all data is hardcoded directly in the component
- The sidebar shows all navigation options to all users regardless of their clearance level
- If you switch user roles, the sidebar does not change and the dashboard does not change — this makes the RBAC system look broken even though it is mostly working behind the scenes

---

## 2. What Is Built and Working

### Login (`pages/Login.tsx`)
The login screen is complete. It has a form with email and password fields, a loading state during the fake 800ms authentication delay, and error handling if the wrong credentials are entered. It sets `ts_jwt` in the browser's localStorage upon success. The hardcoded credentials are `admin@threatsage.io` / `demo1234`. This is appropriate for a demo. The screen is visually polished with the glassmorphism design language.

### AppShell (`layout/AppShell.tsx`)
The main layout wrapper is fully working. It renders the sidebar, topbar, main content area, and AI drawer. The sidebar collapses from 240px to 64px with a smooth Framer Motion animation. The AI drawer slides in from the right side. The background layer (animated gradient particles) renders behind everything. Layout variables are defined with CSS custom properties and flow cleanly through all child components.

### Dashboard (`pages/Dashboard.tsx`)
The dashboard loads mock data and displays four components: a ThreatScore gauge, an ActiveIncidents list, an AlertsTimeline area chart (using Recharts), and a SensorHealth grid. Everything renders correctly. The visual design is strong — it looks like a real SOC NOC screen. The main gap is that the same widgets show to all users regardless of their clearance level. The spec says Level E should only see summary stats, while Level A should see everything — none of that gating is implemented.

### Alerts (`pages/Alerts.tsx`, `components/AlertDetail.tsx`, `components/AlertsTimeline.tsx`)
One of the more complete modules. The alerts list loads from mock-data.json via `alertService.ts`. You can filter by severity and status, search by title, paginate through results, and click any row to open a detail drawer (`AlertDetail.tsx`) on the right side. From the detail drawer you can update the alert status, which writes back through the service and updates the UI. You can also create new alerts via a "New Alert" button. The RBAC is partially working: only Level C and above can view the full list and update statuses. The main gap is there is no IP block button anywhere.

### Incidents (`pages/Incidents.tsx`, `components/IncidentDetail.tsx`, `components/IncidentTimeline.tsx`)
Another solid module. The incident list loads mock data, supports status and severity filtering, and has a drill-down panel (`IncidentDetail.tsx`) that shows a full timeline of events (`IncidentTimeline.tsx`) with timestamps and actor information. Status changes and analyst assignments work through the service layer. RBAC is implemented: Level C can view, Level B+ can update statuses and assign analysts.

### Cases (`pages/Cases.tsx`, `components/CreateCaseModal.tsx`, `components/CaseDetail.tsx`)
Case management is working. The list shows mock cases. Level B and above can create new cases via a modal. Clicking a case opens a detail panel. Row-level RBAC is partially implemented: Level C analysts can only see cases assigned to them. Case status transitions (open → in_progress → closed) work through the service layer.

### Threat Intel (`pages/ThreatIntel.tsx`)
The IOC (Indicator of Compromise) table is working. You can view a list of mock indicators, filter by type (IP, domain, hash, URL), search, and click through to a detail panel. Level B+ can add tags and mark IOCs as resolved. The page correctly shows an "Access Denied" state for Level D and E users. The major gap: there is no CVE feed. The spec requires integration with the NVD (National Vulnerability Database) API to show real CVE data. Nothing for this exists — not even a stub.

### Deception (`pages/Deception.tsx`)
The honeypot/deception asset management page is complete. You can see a list of deception assets (DECOY-01 through DECOY-04), their current status (active/triggered/inactive), and a history of trigger events. Level B+ can deploy new deception assets via a modal. The page correctly blocks Level D and E users with an access denied state.

### Intruder Live (`pages/IntruderLive.tsx`)
The live session monitor is working. It auto-refreshes every 5 seconds with new randomly-generated "intruder events" (endpoint names, process names, actions, severities, user IDs). This is entirely fake — it calls `intruderService.generateRandomEvents()` which uses `Math.random()` to produce entries. It looks convincing in a demo because the table updates in real time. Level B+ can terminate sessions. The visual effect is strong.

### Identity & Access (`pages/Identity.tsx`)
One of the most feature-complete modules. The user management table shows all mock users with their clearance levels and status. Features working: lock/unlock user accounts (Level A only), change clearance level with a 30-minute temporary elevation countdown timer, reset passwords, generate access IDs in the TS-XXXX-XXXX format, message a user, and create new users via a full CreateUserModal. The modal collects name, email, role, clearance level A-E, MFA toggle, and temporary credential flag. RBAC on this page is solid: the whole page requires Level B+, and the lock/promote actions require Level A.

### Communication & Collaboration (`pages/Messages.tsx`, `components/messages/`)
A full Teams-style messaging interface is built. You can see a conversation list on the left, a chat window in the centre, and a context drawer on the right. Messages support rich attachments (menu with options), mentions (popup with team member search), meeting cards, incident cards embedded in chat, and a live call widget. All data is mock — the team members, conversations, and messages are seeded in `messages-calendar-store.tsx`. But the interactions all work.

### Calendar (`pages/Calendar.tsx`, `components/calendar/`)
A functional SOC operations calendar. The agenda view shows events on a vertical timeline scaled to 2 pixels per minute (120px per hour). Events have severity indicators (CRITICAL/HIGH/MEDIUM/LOW), status colour-coding, and attendee avatar stacks. Clicking an event with a linked incident ID opens the IncidentWorkspace modal — a full-screen 4-tab panel (Timeline, Evidence, AI Analysis, Analyst Chat). The live time indicator (red dot + horizontal line at current time) refreshes every minute. Parallel events that overlap in time are rendered side-by-side using a collision detection algorithm.

### Audit Logs (`pages/AuditLogs.tsx`)
The audit log viewer is well implemented. It shows timestamped entries with actor IDs, action strings (e.g., `alert.status_update`, `incident.assign`), and pass/fail result badges. Clicking any row opens a detail panel with full metadata (IP address, user agent, API version, response time — all fake). The page is correctly gated to Level A only. The log is populated by `auditService.emit()` calls from all service files. The gap is that login and logout events are never emitted, so you can never see when a user actually logged in or out.

### Settings (`pages/Settings.tsx`)
Settings is working at the display level. It shows different sections based on clearance level: Profile (all users), Security (Level D+), User Management (Level B+), and Backup & Danger Zone (Level A). The theme toggle (light/dark) works through `useTheme.ts` and persists to localStorage. The actual save actions are no-ops — clicking "Save Changes" updates nothing.

### AI Co-pilot Drawer (`components/AIDrawer.tsx`)
The right-side AI assistant panel opens and closes smoothly. It displays a static list of three MITRE ATT&CK tactics (TA0001, TA0003, TA0040) and some hardcoded analysis text. There is no actual AI integration — no API call, no language model, nothing dynamic. This is currently a visual placeholder. The design and slide-in animation are polished.

### Assets (`pages/Assets.tsx`)
The assets page has a functional table showing 7 assets (WEB-01, DB-01, AUTH-01, DECOY-02, FW-01, VPN-01, CLOUD-01) with type badges, risk level indicators, and alert count badges. Three Recharts graphs show CPU/memory utilisation, network traffic, and memory pressure — all using `Math.random()` on every render. This page is purely a visual component — there is no service layer and no RBAC guard.

### React Portal / Notification Dropdown (`layout/Topbar.tsx`, `components/ui/Portal.tsx`)
The notification bell dropdown is fully implemented using React's `ReactDOM.createPortal`, which mounts the dropdown directly onto `document.body`. This bypasses all parent stacking contexts, meaning the dropdown will float above every panel, modal, and overlay on the page. The dropdown shows 4 mock notifications, anchors to the bell button using `getBoundingClientRect()`, repositions on window resize, closes on Escape key, and closes on click outside. This is a proper production-level implementation.

---

## 3. What Is Partially Built

### Threat Intel — CVE Feed Missing
**What is done:** The IOC table, filtering, tagging, and RBAC are all working.
**What is missing:** There is no CVE (Common Vulnerabilities and Exposures) section. The spec requires a live feed from the NVD (National Vulnerability Database) API showing CVE IDs, CVSS scores, affected products, and descriptions. Not even a mock stub exists for this.
**Impact:** A key selling point of a SOC threat intelligence module — seeing real vulnerability data — is absent. In a demo, the Threat Intel page looks like an IOC tracker, not a full threat intelligence platform.

### Audit Log — Login/Logout Events Not Tracked
**What is done:** All service-level RBAC actions emit audit events correctly (alert updates, incident assignments, clearance changes, etc.).
**What is missing:** `auth.login` and `auth.logout` events are listed in `auditService.ts` as valid action types but are never actually called from `Login.tsx` or `Topbar.tsx`. This means if you look at the audit log, you will never see when a user logged in or out.
**Impact:** In a real SOC, login/logout tracking is fundamental for user accountability. For the demo, the audit log will look incomplete to anyone who understands what it should contain.

### Reports — No Real Export
**What is done:** The reports page has four charts (alert severity breakdown, incident trends, case resolution, response time). An export modal opens when you click "Export."
**What is missing:** The export does not produce any file. Clicking "Export PDF" or "Export CSV" does nothing. There is also no RBAC guard — any authenticated user, including Level E trainees, can open the reports page.
**Impact:** If a recruiter or interviewer asks "how do you export a report?" the click goes nowhere. Also the lack of RBAC means the most sensitive management reports are visible to the most junior users.

### AI Co-pilot — No Real Intelligence
**What is done:** The panel slides open, the button glows correctly, the layout is clean, three MITRE tactics are listed.
**What is missing:** No actual AI. No API call. No dynamic responses. The "analysis" text is hardcoded. For a project called ThreatSage, this is the most glaring gap from a marketing perspective.
**Impact:** The AI copilot is the product's headline feature based on the name. Right now it is a static text display. Anyone who looks closely will immediately see it does nothing.

### Assets — No Service Layer
**What is done:** The visual table and three graphs are working and look good.
**What is missing:** There is no `assetService.ts`. The page does not read from `mock-data.json`. All 7 assets are hardcoded as a constant array directly inside `Assets.tsx`. There is no RBAC guard — any authenticated user can see all assets. The `Asset` type is defined inline inside the component rather than in the `types/` folder.
**Impact:** The page is fragile. There are no tests for it (the old `Servers.test.tsx` tests an orphaned file). Making any change requires editing the component directly rather than updating a service or data file.

### Permanent TS-ID Identity System
**What is done:** `generateAccessId()` creates IDs in the TS-XXXX-XXXX format. The CreateUserModal displays the generated ID after creation.
**What is missing:** The generated IDs are not stored anywhere. If you create a user and then look at the user table, their stored ID (from mock-data.json) uses a different format (`user-001`). The `getLoginId()` function in `authService.ts` derives IDs from the userId number, not from the generated TS format. The two systems are disconnected.
**Impact:** The TS-ID concept does not work end-to-end. Creating a user shows a TS-ID, but that ID immediately disappears and the user appears in the table with their old format ID.

### Dashboard — No Role-Based Widget Gating
**What is done:** Dashboard loads and displays all widgets.
**What is missing:** Every user at every clearance level sees exactly the same dashboard. The spec says Level E should only see summary stats, Level D should see basic dashboard only, up to Level A who sees everything. None of this filtering exists.
**Impact:** This makes the RBAC system look hollow. If you demonstrate "switching roles" during a demo, the dashboard does not change, which undermines the narrative that ThreatSage is a role-aware platform.

---

## 4. What Is Completely Missing

### SetupWizard
**What it should be:** A first-run screen that walks an administrator through initial system setup — creating the first admin account, setting the organisation name, configuring email/alerting settings.
**Current state:** No component exists. No `/setup` route exists in `App.tsx`. The application always boots directly to `/login`.
**Why it matters:** Every enterprise application has a setup flow. Without it, the auth flow spec is incomplete. It also means there is no way to demonstrate first-run configuration — you always land in a pre-configured state.

### MFA Screen
**What it should be:** A multi-factor authentication screen presented after the password check, asking the user to enter a TOTP code or OTP from an authenticator app.
**Current state:** No component, no route, no UI. Login succeeds with just email + password.
**Why it matters:** MFA is baseline security for any SOC platform. The absence of even a mock MFA step means the auth flow does not match the specification and would be immediately noticed by any security-minded interviewer.

### IP Block Action
**What it should be:** A "Block IP" button, gated to Level B and above, on alert detail panels and intruder session rows. Clicking it would add the IP to a blocklist and emit an audit event.
**Current state:** This button does not exist anywhere in the application — not in `AlertDetail.tsx`, not in `IntruderLive.tsx`, not in `ThreatIntel.tsx`.
**Why it matters:** IP blocking is one of the most fundamental SOC analyst actions. It was listed in the spec as a key action for Level B+. Its absence is a significant gap for any demo involving a "respond to threat" workflow.

### CVE Feed
**What it should be:** A tab or section in the Threat Intel page showing CVE entries from the NVD (National Vulnerability Database) API. Each entry should show the CVE ID, CVSS severity score, affected product, description, and publication date.
**Current state:** Nothing. Not even a mock stub or a placeholder UI section.
**Why it matters:** CVE awareness is the most visible part of real threat intelligence work. Showing no CVE data makes ThreatSage look like an internal incident tracker rather than a real threat intelligence platform.

### Demo/Mock Toggle Button
**What it should be:** A button (described in `docs/demo-mode.md`) that toggles between "demo mode" (pre-scripted scenario data) and "live mode" (real or randomly-generated data). In demo mode, the data tells a specific story — an ongoing attack, escalating severity, analyst responses.
**Current state:** `docs/demo-mode.md` describes this feature in detail but no UI component exists. The application always runs in what could be called "static mock mode."
**Why it matters:** For demos, controlled scenario data is much more impressive than random data. Being able to click a button and have the dashboard tell a specific attack story is a major feature for portfolio presentations.

### Master Code Emergency Credential Flow
**What it should be:** An emergency override mechanism — a special credential or master code that allows bypassing the normal login in emergency scenarios, with full audit logging of its use.
**Current state:** Not implemented anywhere. No UI, no service logic, no credential.
**Why it matters:** Emergency access patterns are standard in enterprise security software. For a demo, being able to show "and in an emergency, here is how a director bypasses normal auth with full audit trail" is impressive. Currently this is just absent.

### Sidebar Navigation Filtering by Role
**What it should do:** Level D and E users should not see navigation links to pages they cannot access (Identity, AuditLogs, Reports, Deception, etc.).
**Current state:** All navigation items are visible to every authenticated user regardless of clearance. The individual pages have RBAC guards, so a low-clearance user who clicks an off-limits link gets an "Access Denied" message — but they can still see the link.
**Why it matters:** In a real product, showing users links they cannot follow is poor UX and leaks information about what features exist. For the demo, it looks like the RBAC system does not work when a Level E user can see "Audit Logs" in the sidebar even though they cannot open it.

---

## 5. Mock Data Full Breakdown

Almost every data point visible in ThreatSage comes from one of the following sources. Here is a complete account of what is fake and where it lives.

### `frontend/src/mocks/mock-data.json` (~8,000+ lines)
This is the master data file. It contains: 30+ alerts with full details (title, severity, source IP, destination IP, status, timestamps, descriptions), 15+ incidents with timelines and assignments, 10+ cases, 8 user accounts with their clearance levels, 6 server records (now used by the old Servers module, not Assets), 50+ audit log entries with full metadata, 8+ deception assets with trigger histories, 5+ active intruder sessions, and the dashboard summary statistics (total alerts, active incidents, threats blocked, system health score). Approximately 70–75% of all visible data in the application ultimately comes from this file.

### `frontend/src/mocks/messages-calendar-store.tsx` (~560 lines)
This file seeds the entire messaging and calendar system. It contains: 6 fake SOC team members (Abhinav Kadam, Sarah Chen, Marcus Johnson, Priya Sharma, James Wright, Elena Kowalski), 4 fake conversations with fake message histories, 4 calendar events with linked incident IDs and severity levels, and an active call state. The messages page and calendar page are both 100% driven by this file.

### `frontend/src/services/authService.ts` (lines ~15–30)
Contains `MOCK_TOKEN_MAP` and `MOCK_USER_MAP`. These are dictionaries that map hardcoded token strings like `'mock-jwt-level-A'` to role letters and user identities. There are 5 tokens (one per clearance level A through E). This is how role switching works — you change which token is in localStorage.

### `frontend/src/pages/Login.tsx` (lines ~45–60)
The actual valid credentials are hardcoded: `admin@threatsage.io` and `demo1234`. There is also an 800ms `setTimeout` to simulate a real API call. If you enter these credentials, localStorage gets `ts_jwt = 'mock-jwt-level-A'`.

### `frontend/src/pages/Assets.tsx` (lines ~30–90)
The 7 assets (WEB-01, DB-01, AUTH-01, DECOY-02, FW-01, VPN-01, CLOUD-01) are defined as a constant array inline in this file. The three charts use `Math.random()` to generate CPU/memory and network data on every render — meaning the numbers change every time the page re-renders.

### `frontend/src/pages/AuditLogs.tsx` (lines ~160–200)
Contains `MOCK_IPS` (fake IP addresses per user ID) and `getMockMeta()` which returns fake user agents, API version strings, and response times. This supplements the real audit entries from `auditService.ts` with fake contextual metadata.

### `frontend/src/components/AIDrawer.tsx` (lines ~10–20)
`MITRE_TACTICS` is a static array of 3 hardcoded MITRE ATT&CK tactic IDs and descriptions. The "AI analysis" shown in the drawer is not generated by any model — it is a hardcoded string.

### `frontend/src/components/calendar/IncidentWorkspace.tsx` (entire file)
All four data arrays in this file are hardcoded: `MOCK_TIMELINE` (5 timeline events), `MOCK_EVIDENCE` (3 evidence items), `MOCK_AI` (2 AI analysis entries), `MOCK_CHAT` (3 chat messages). The workspace modal shows the same content regardless of which incident you click on.

### `frontend/src/layout/Topbar.tsx` (lines ~12–19)
`MOCK_USER` (name, role, initials) and `MOCK_NOTIFICATIONS` (4 notifications) are hardcoded constants. The displayed username and role in the top-right corner are never read from the actual auth state.

### Estimate: What percentage of the UI is powered by fake data?
- **Dashboard:** 100% fake (all numbers from mock-data.json)
- **Alerts:** 100% fake (mock-data.json via alertService)
- **Incidents:** 100% fake (mock-data.json via incidentService)
- **Cases:** 100% fake (mock-data.json via caseService)
- **Threat Intel:** 100% fake (mock-data.json via threatIntelService)
- **Deception:** 100% fake (mock-data.json via deceptionService)
- **Intruder Live:** 100% fake (Math.random() via intruderService)
- **Identity:** 100% fake (mock-data.json via identityService)
- **Audit Logs:** 95% fake (audit entries are generated from mock actions; metadata is fake)
- **Reports:** 100% fake (derives charts from mock-data.json alerts/incidents)
- **Settings:** 100% fake (displays mock token string as "session token")
- **Messages:** 100% fake (messages-calendar-store.tsx)
- **Calendar:** 100% fake (messages-calendar-store.tsx)
- **Assets:** 100% fake (inline array + Math.random())
- **AI Drawer:** 100% fake (static hardcoded text)
- **Notifications:** 100% fake (MOCK_NOTIFICATIONS constant)
- **User identity in topbar:** 100% fake (MOCK_USER constant)

**Overall: approximately 95–98% of everything visible on screen is fake data.** The only non-fake elements are: the role check logic (which computes real access control results), date calculations, sorting and filtering applied to mock data, and localStorage reads for the mock token.

---

## 6. RBAC & Security Gaps

### Is role-based access actually enforced anywhere?

Yes — in several modules it is properly implemented. The following pages correctly check the user's clearance level and show an "Access Denied" state for users below the required level:
- **ThreatIntel.tsx:** requires Level C+
- **Deception.tsx:** requires Level C+
- **Identity.tsx:** requires Level B+
- **AuditLogs.tsx:** requires Level A
- **Settings.tsx:** shows different sections per level

Service-level RBAC is also working: `alertService.ts`, `incidentService.ts`, `caseService.ts`, and others all call `hasMinimumRole()` before allowing mutations, and emit an audit event if a lower-clearance user attempts an action.

### Can a Level E user see things they should not?

**Yes, in several cases:**
1. **Reports page** — completely open. A Level E trainee can navigate to `/reports` and see all incident statistics, severity breakdowns, case resolutions, and the export modal.
2. **Sidebar navigation** — Level E can see links to every module including Incidents, Cases, Threat Intel, Identity, and Audit Logs. Clicking them shows "Access Denied," but seeing the links at all leaks information and looks broken.
3. **Dashboard widgets** — Level E sees the exact same dashboard as Level A. The spec says Level E should only see summary statistics.
4. **Assets page** — anyone authenticated (any clearance level) can see the full assets table, risk levels, and alert counts.
5. **Messages and Calendar** — no access control at all.

### Are there any unprotected routes?

The following routes have a `ProtectedRoute` wrapper (requires authentication) but no clearance level check:
- `/reports` — should require Level B+
- `/assets` — should require Level C+ (per general analyst spec)
- `/messages` — no spec-defined clearance but arguably should require Level C+
- `/calendar` — no clearance check
- `/dashboard` — this is intentionally open to all levels, but widget filtering is missing

### Is the auth flow actually secure or just visual?

The auth flow is entirely visual. Here is what actually happens:
1. You enter `admin@threatsage.io` / `demo1234`
2. An 800ms setTimeout runs (simulating a network call — there is no network call)
3. The string `'mock-jwt-level-A'` is written to `localStorage.getItem('ts_jwt')`
4. Every subsequent role check does `MOCK_TOKEN_MAP['mock-jwt-level-A'] === 'A'`
5. This is a dictionary lookup, not a JWT decode — there is no cryptography involved

Anyone who opens browser DevTools can type `localStorage.setItem('ts_jwt', 'mock-jwt-level-A')` and immediately gain Level A access. Anyone can change it to `'mock-jwt-level-B'` to simulate being Level B. The entire auth system can be bypassed or spoofed in seconds.

This is completely acceptable for a demo/portfolio project. It would need a full replacement — real JWT signing with a secret key, proper decode with a library like `jose`, and ideally a backend session validation — before it could be used in any real context.

---

## 7. UI & Design Spec Gaps

### What parts of the design spec are not implemented?

1. **Role-dependent dashboard layout** — The spec describes a dashboard that adapts based on clearance. Currently it is identical for all users.
2. **Mobile responsiveness** — The spec does not explicitly require mobile, but several components use `hidden md:block` classes that silently hide content on small screens. The sidebar collapses correctly, but the overall mobile layout has not been audited or tested.
3. **Demo mode toggle** — Described in the spec as a toggleable UI mode with scripted data for presentations. Not implemented.
4. **MFA screen design** — The spec mentions an MFA step after login. No design exists, no component exists.
5. **SetupWizard design** — No first-run setup experience.
6. **IP Block button** — A specific action button that appears in alert details and intruder sessions. Missing entirely.
7. **CVE feed tab in Threat Intel** — The spec explicitly mentions a CVE feed. No section exists.

### What looks right but is actually broken underneath?

1. **The clearance badge in the topbar** — It shows "Level A · Senior Admin" for every user, always. This is hardcoded in `MOCK_USER` inside `Topbar.tsx`. If you change the localStorage token to a Level C user, the topbar still shows Level A. The displayed identity is completely disconnected from the actual auth state.

2. **The AI Co-pilot button** — It glows, it animates, it opens a panel. But the panel shows only 3 hardcoded MITRE tactics. There is no AI. Every "analysis" sentence is a static string written by the developer.

3. **The notification bell badge** — It always shows "4 new" on first load because `MOCK_NOTIFICATIONS` always has 4 items. "Mark all read" clears the counter, but the next page refresh brings it back to 4. The notifications never change.

4. **The IncidentWorkspace modal** — Clicking any calendar event with a linked incident opens this modal. But the content (timeline, evidence, AI analysis, chat) is always the same 4 hardcoded arrays regardless of which incident was clicked. The `eventId` prop is accepted but never used to load actual incident data.

5. **Settings "Save" buttons** — Every settings section has a save button. None of them do anything. No state is persisted beyond the theme toggle (which works).

6. **The 30-minute clearance elevation timer** — This looks functional (countdown ticks correctly), but it only exists as a UI state variable. When the timer reaches zero, `setTimeout` runs a state update. There is no backend call, no actual expiry enforcement, and refreshing the page before the timer completes would reset everything.

### What needs visual polish before a demo?

1. The empty state for the IncidentWorkspace (showing same content regardless of which incident is selected) would be immediately obvious to anyone opening multiple calendar events.
2. The topbar clearance badge should read from the actual auth state, not from a hardcoded constant.
3. The sidebar should hide inaccessible items for lower-clearance demo accounts.
4. The Reports export modal should at minimum show a success toast (even without actually creating a file).

---

## 8. Code Quality Assessment

### How clean is the codebase overall?

The codebase is genuinely clean for a portfolio project. There are zero `console.log` statements left in the source code, zero empty catch blocks, and zero missing `key` props on mapped lists. Every data structure has proper TypeScript interfaces. Every service has a corresponding test file in the `test/` folder (21 test files total). The RBAC checking function `hasMinimumRole()` is used consistently across all service files. The glassmorphism design language is applied consistently with CSS variables in `theme.css`.

The developer clearly knows what they are doing. The code structure suggests an experienced developer who understands separation of concerns, typed interfaces, and service-layer architecture.

### What are the biggest technical debt issues?

**1. Several page components are far too large.**
`Identity.tsx` is approximately 820 lines. `ThreatIntel.tsx` is ~560 lines. `Alerts.tsx` is ~552 lines. `Assets.tsx` is ~435 lines. `Settings.tsx` is ~418 lines. React components this large become difficult to maintain, test, and reason about. Each of these should have their modals and sub-panels extracted into separate component files.

**2. Assets.tsx has no service layer.**
Every other page in the application reads data through a service file (`alertService.ts`, `incidentService.ts`, etc.). Assets is the only exception — it has inline mock data defined as a constant in the component file itself. This breaks the project's own architectural pattern and means Assets is untestable.

**3. The `Topbar.tsx` Portal dropdown uses a hardcoded z-index of 99999** despite the project having a z-index constants file (`styles/zindex.ts`). This inconsistency means the z-index system is not fully adopted. The correct value to use would be `Z.MENUS_DROPDOWNS`.

**4. `Servers.tsx` is orphaned.**
After the Servers → Assets rename, `Servers.tsx` was left in the `pages/` folder. It is no longer imported by anything. `test/Servers.test.tsx` still tests it. This should be deleted.

**5. The design tokens are CSS variables, not Tailwind tokens.**
`tailwind.config.js` has no custom theme extensions. This means Tailwind utilities like `bg-accent` or `text-cyan` do not work — everything must use inline `style={{}}` objects or `var(--accent)` in className strings. This leads to the heavy mix of inline styles and Tailwind classes throughout the codebase.

**6. Multiple services expose `_reset()` as a public method.**
`_reset()` is a test helper that clears all service state. It is exported publicly, which means production code could accidentally call it. It should be gated behind a test environment check.

### What will slow down future development if not fixed now?

1. **The 820-line Identity.tsx** — the next time a feature needs to be added to the identity module, the developer will have to navigate through 800 lines of mixed component code.
2. **Assets having no service** — adding tests, adding features, or integrating real data for Assets requires first creating an entire service layer from scratch.
3. **The token/role mismatch in Topbar** — until `MOCK_USER` in Topbar is replaced with a real call to `getCurrentRole()` and `getCurrentUser()`, every RBAC improvement will appear invisible in the UI because the topbar always shows Level A regardless.
4. **No React context for auth state** — role is derived by calling `localStorage.getItem('ts_jwt')` on every `getCurrentRole()` call. There is no React context or state that holds the current user. This means a role change will not automatically re-render components that depend on the role — they would need to be explicitly triggered.

---

## 9. Risk Assessment

### Risk 1: The RBAC system looks broken during a role-based demo

If a recruiter or interviewer asks you to show the role-based access control system working — which is a very likely request for a SOC platform — here is what happens: You switch the localStorage token to a lower clearance level. The individual pages correctly block access with "Access Denied" messages. But the sidebar still shows all navigation links. The dashboard shows exactly the same widgets. The topbar still says "Level A · Senior Admin." It will look like the role change did nothing, even though the underlying service-layer RBAC is actually working.

This is the highest risk item because RBAC is the core differentiator of the spec. It is prominently described in the spec document. Any interviewer reviewing a SOC dashboard will ask about it. Fixing this requires: (1) reading role from auth state in Topbar, (2) filtering sidebar nav by role, and (3) gating dashboard widgets by role. These are three specific, doable changes.

### Risk 2: The AI Co-pilot reveals itself as a static text display within 10 seconds

The AI Copilot is the product's flagship feature. The button glows. The name "ThreatSage" implies AI. The drawer opens with a satisfying animation. And then: three MITRE tactic labels and two hardcoded sentences. If anyone asks "what does the AI actually do?" or tries to type a question into it, the answer is immediately obvious — nothing. This is the most visible gap between the product's promise and its implementation. Even a simple mock that echoes back a canned response to a typed query would be significantly more convincing.

### Risk 3: The notification dropdown always shows the same 4 alerts on every page load

On every single page load, the notification bell shows "4 new" and always the same 4 notifications: "Critical Alert: Brute Force on WEB-01," "New login from unknown IP," "DECOY-02 Honeypot triggered," and "FW-01 rule updated by Admin." After clicking "Mark all read," they will be back on next refresh. This is a small but immediately noticeable fake data tell. In a live demo where someone refreshes the page or opens a new tab, it resets the notification counter and shows the same 4 alerts again, making it obvious the application does not have real state.

---

## 10. Recommended Sprint Plan — Day by Day for 10 Days

This plan prioritises making the demo watertight first, then filling in the most visible missing features, then cleaning up technical debt.

---

### Day 1 — Fix the auth state disconnect (highest demo risk)
**Files to change:** `layout/Topbar.tsx`, `services/authService.ts`

The single most impactful change: make the Topbar read the actual current user role from auth state instead of from `MOCK_USER`. Remove the `MOCK_USER` constant. Replace `MOCK_USER.name` and `MOCK_USER.role` with calls to `authService.getCurrentUser()` and `authService.getCurrentRole()`. Update the "Senior Admin" label to derive the role display name from the actual clearance level. This makes the RBAC system visible — when you switch roles, the topbar actually changes.

---

### Day 2 — Gate sidebar navigation by clearance level
**Files to change:** `layout/Sidebar.tsx`

Add a `minRole` property to each entry in `NAV_ITEMS`. Filter the rendered navigation list using `hasMinimumRole(item.minRole)`. Level E should see only Dashboard and Messages. Level D should see Dashboard, Alerts (view only), Messages. Level C adds Incidents, Cases, Threat Intel, Deception. Level B adds Identity. Level A adds Audit Logs and Reports. This change takes the RBAC system from "working behind the scenes" to "visibly working" in the first thing every user sees.

---

### Day 3 — Add RBAC guards to Reports and Assets pages
**Files to change:** `pages/Reports.tsx`, `pages/Assets.tsx`

Copy the "Access Denied" pattern from `ThreatIntel.tsx` (check `hasMinimumRole`, return an access denied card if false). For Reports, require Level B+. For Assets, require Level C+. This closes the two most glaring unguarded routes. Also add a basic `assetService.ts` that reads from `mock-data.json` and move the `ASSETS_DATA` constant out of the component and into that service.

---

### Day 4 — Gate dashboard widgets by clearance level
**Files to change:** `pages/Dashboard.tsx`

Wrap each dashboard widget section in a role check. Level E sees only a summary stat block (total alerts, incidents open). Level D sees that plus the alerts timeline. Level C adds the sensor health grid and active incidents. Levels A and B see everything. This is what the spec describes. After Days 1–4, the RBAC demo story is complete and convincing.

---

### Day 5 — Emit auth.login and auth.logout audit events, add IP Block stub
**Files to change:** `pages/Login.tsx`, `layout/Topbar.tsx`, `components/AlertDetail.tsx`

Add `auditService.emit({ action: 'auth.login', actor: userId, role, result: 'pass' })` at the end of the successful login flow in `Login.tsx`. Add the same for logout in `handleLogout()` in `Topbar.tsx`. Then add a "Block IP" button to `AlertDetail.tsx` — Level B+ only, calls a new `blocklistService.addBlock(ip)` function. The service can be a simple mock that appends to an array and emits an audit event. This fills one of the missing spec features and makes the audit log feel complete.

---

### Day 6 — Build a mock CVE feed in Threat Intel
**Files to change:** `pages/ThreatIntel.tsx`, new `services/cveService.ts`

Create `cveService.ts` with 10–15 mock CVE entries. Each entry should have: CVE ID (e.g., `CVE-2024-12345`), CVSS score (0–10), severity (Critical/High/Medium/Low), affected product name, short description, and publication date. Add a "CVE Feed" tab to ThreatIntel.tsx alongside the existing IOC tabs. Show the CVE data in a table with colour-coded CVSS scores. This is one of the most visible gaps in the Threat Intel module and closes it completely with a day's work.

---

### Day 7 — Build a mock MFA screen
**Files to change:** `pages/Login.tsx` or new `pages/MFA.tsx`, `App.tsx`

Add an MFA step to the auth flow. After successful password check, instead of immediately setting `ts_jwt`, navigate to an MFA screen. The MFA screen shows a 6-digit code input field. Hardcode the valid code as `123456`. On successful entry, set the token and navigate to the dashboard. Add a "Resend code" button (no-op or toast). This completes the auth flow spec (SetupWizard can come later) and looks convincing in a demo because multi-step authentication is familiar to any interviewer.

---

### Day 8 — Make IncidentWorkspace load actual event data
**Files to change:** `components/calendar/IncidentWorkspace.tsx`, `pages/Calendar.tsx`

Currently the workspace modal shows the same 4 hardcoded arrays regardless of which calendar event was clicked. Pass the event's `linkedIncidentId` into the workspace. Load the matching incident from `incidentService.getById(linkedIncidentId)`. Populate the Timeline tab with the incident's actual timeline events. The Evidence and AI Analysis tabs can stay hardcoded for now, but clearly marking them as "Loading intelligence for [INCIDENT-ID]..." would look more convincing. Also, clean up the `MOCK_TIMELINE`, `MOCK_EVIDENCE`, etc. constants by moving them to a mock data file rather than defining them inline in the component.

---

### Day 9 — Delete Servers.tsx, split Identity.tsx
**Files to delete:** `pages/Servers.tsx`, `test/Servers.test.tsx`
**Files to refactor:** `pages/Identity.tsx` → extract `UserTable.tsx`, `ClearanceModal.tsx`, `PasswordResetModal.tsx`

The Servers.tsx file is orphaned and should be removed. The Servers.test.tsx file tests a file that is no longer used and will produce confusing test results. Deleting both cleans up the repository.

Identity.tsx at 820 lines is the biggest single file and the hardest to maintain. Extract the three modals (clearance change, password reset, create user) into their own files in a `components/identity/` folder. This does not change any visible behaviour but makes future feature work on the identity module much easier to do without breaking things.

---

### Day 10 — Implement basic AI Co-pilot response (typed queries)
**Files to change:** `components/AIDrawer.tsx`

Replace the static MITRE tactics list with a basic query-and-response UI. Add a text input at the bottom of the AI drawer. On submit, show a "Thinking..." state for 1–2 seconds (simulated delay), then display one of 5–10 pre-written canned responses based on keyword matching in the query. For example: if the query contains "brute force" → return a pre-written brute force response. If it contains "CVE" → return CVE analysis. If it contains "lateral movement" → return lateral movement hunting guidance. This is still entirely fake, but it looks dramatically more convincing than a static list. The UX of typing a security question and getting a relevant-looking response is the entire product promise of ThreatSage.

---

### Summary: After These 10 Days

Following this plan, you will have:
- A visibly working RBAC system where switching roles changes the sidebar, topbar, and dashboard
- All pages properly gated so no user sees content above their clearance
- The audit log tracking login/logout events
- An IP block action available in alert detail views
- A CVE feed tab in Threat Intel
- A working mock MFA screen
- Calendar workspace modal loading actual incident data
- An AI co-pilot that responds to typed queries (mock, but convincing)
- A cleaner codebase with orphaned files removed and Identity.tsx split up

This would elevate ThreatSage from "impressive visual demo with visible gaps" to "polished portfolio piece that demonstrates a complete, coherent feature set."

---

*AUDIT SUMMARY v1.0 — WARDEN | 2026-03-16*
*Written for: Abhinav Kadam (Project Owner)*
*Companion file: THREATSAGE_AUDIT_REPORT.md*
*ThreatSage SOC Dashboard — Frontend Audit*

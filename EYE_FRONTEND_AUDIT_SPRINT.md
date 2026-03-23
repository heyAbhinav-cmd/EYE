# EYE — FRONTEND → BACKEND MAPPING AUDIT
**Purpose:** Read every frontend page and component. For each page, document
exactly what data is currently being used from mock files, what actions are
being performed, and what backend API endpoints + database tables are needed
to replace the mock data with real data.

**Platform name:** EYE (previously ThreatSage — fully rebranded)
**AI name:** EYE AI (previously AI Copilot)
**LLM local provider:** EYE Local Engine (previously Local Llama)
**Storage prefix:** eye_ (previously ts_)
**Email domain:** eye.io (previously threatsage.io)

**Instructions for Claude Code:**
Read every file in src/pages/ and src/components/ and src/data/
For each page, produce the mapping below exactly.
Do NOT write any backend code.
Do NOT skip any page or component.
Do NOT summarise — list every field, every button, every mock data file.
Save output as EYE_FRONTEND_BACKEND_MAP.md in project root.

---

## OUTPUT FORMAT FOR EACH PAGE

```
## [Page Name] — /route

### What exists in frontend right now:
- Every piece of data being displayed (field by field)
- Every user action (every button, form, dropdown, toggle)
- Every mock data file being imported

### Mock data currently used:
- File: src/data/mockXxx.ts
- Fields used: list every field

### localStorage keys used:
- eye_xxx — what it stores

### Backend APIs needed:
- GET /api/v1/xxx — purpose
- POST /api/v1/xxx — purpose
- PATCH /api/v1/xxx/{id} — purpose

### Database tables needed:
- table_name: fields required

### Real-time needed:
- Yes/No — WebSocket for live updates? What data?

### AI (EYE AI) calls needed:
- Yes/No — which EYE AI features on this page?
- What prompt is used?
```

---

## PAGES TO AUDIT (in this exact order)

---

## PAGE 1 — DASHBOARD /dashboard

Look for and document:
- Threat score: where does the number come from, how calculated
- Critical alerts count: data source, calculation
- Alerts 24H count: data source, calculation
- Active incidents list: every field shown per row
- Alerts timeline chart: data shape, time range, severity breakdown
- Sensor health panel: sensor names, type badges, status, last event time
- AI Threat Brief panel: prompt text, mock response, provider badge, regenerate
- MockToggle: where eye_mock_enabled is read
- Quick action buttons: labels, navigation targets, clearance gates
- Metric chips: CRITICAL / OPEN CASES / SENSORS / THREAT SCORE — data source each
- DRP widget: signal fields shown, NERD banner
- War Room call bar: fields, buttons
- Generate Report button: what it does
- Org name/domain display in header

---

## PAGE 2 — ALERTS /alerts

Look for and document:
- Alert table: every column and its data source
- Severity filter chips: filter logic
- Status dropdown: every status value
- Source dropdown: every source value
- Search: fields searched
- Pagination: page size, total
- Alert detail drawer: every single field
- Status update dropdown: every value
- Linked incident: how linked, chip display
- Tags: source, display
- MITRE ATT&CK tags: source, display
- EYE AI triage panel: fields, prompt, re-analyse button
- Similar alerts: matching logic
- ResponseActionPanel: buttons, clearance gates
- Workflow stage bar: stages list, progression logic
- Escalate to Incident: what it creates, navigation
- Create Alert modal: every field, validation
- Bulk action bar: conditions to show, every action
- Source badge click: raw event modal content
- DRP badge: detection logic

---

## PAGE 3 — INCIDENTS /incidents

Look for and document:
- Incident table: every column
- Filters: chips and dropdowns, every value
- Incident detail drawer: every field
- Workflow stage bar: stages, progression
- Linked alerts chips: linking logic
- EYE AI summary: prompt, generate button
- ResponseActionPanel: which actions wired
- Status dropdown: every value
- Assign To: user list source
- War Room button: what it creates
- Timeline: event types shown, fields per event
- Create Incident modal: every field

---

## PAGE 4 — CASES /cases

Look for and document:
- Cases table: every column
- Case detail drawer: every field
- Linked Incidents chips: linking logic
- Status dropdown: every value
- Updates log: fields per update entry
- Post Update: validation, what it adds
- Evidence panel: file types, fields per file
- EYE AI case analysis: prompt, trigger
- Case Decision panel: Close/Escalate/Generate Report — clearance gates
- Workflow stage bar: stages
- New Case modal: every field

---

## PAGE 5 — INTRUDER LIVE /intruder

Look for and document:
- Session table: every column
- LIVE badge: refresh interval, how managed
- Filter chips: every value
- Session filter dropdown: every value
- Kill button: confirm logic, state update, audit event
- Session detail drawer: every section and field
  - Process tree: depth, fields
  - Network connections: columns
  - File activity: columns
  - EYE AI behaviour analysis: prompt
  - ResponseActionPanel
- Attack map SVG: data shape, how rendered
- Mock session generator: every field generated
- Pagination

---

## PAGE 6 — THREAT INTEL /threat-intel

Look for and document:
- Tab structure: every tab name
- IOC table: every column
- Type filter chips: every value
- IOC detail drawer: every field
  - EYE AI enrichment: fields returned, prompt
  - Hunt This Indicator: what it does
  - CVE detail panel: fields shown
- Expiry visual states: conditions for each state
- Add Intel modal: every field, CVE validation pattern
- Export IOCs: format, what is exported
- EYE AI Threat Hunt panel: recommendation format, Deploy Hunt action
- Digital Risk tab:
  - Source filter chips: every source
  - DRP Signal card: every field
  - Signal actions: Escalate/Dismiss/Review
- NERD section: scan trigger, result fields, OUR IP flag logic
- Threat Actors table: every column
- CVE Feed table: every column

---

## PAGE 7 — MALWARE LAB /malwarelab

Look for and document:
- Drop zone: accepted file types, drag-drop implementation
- Hash input: validation
- Analysis Mode: Static YARA / Dynamic CAPE — toggle logic
- Run Analysis: validation, mock flow steps, timing
- Analysis History table: every column
- Filter chips: every value
- Mock analysis result: what fields are generated
- Generate Report button: what it produces
- eye_ localStorage keys used
- EYE AI involvement: any AI calls on this page?

---

## PAGE 8 — FORENSICS LAB /forensics

Look for and document:
- Artifact type tabs: Memory Dump / Log File / Disk Image / Network Capture
- File input per tab: accepted formats
- OS dropdown: every value
- Case Association dropdown: where case list comes from, validation (required)
- Run Forensic Analysis: validation rules, mock flow steps
- Investigation History table: every column
- Filter chips: every value
- Mock forensics result: fields generated
- Generate Report button
- eye_ localStorage keys used
- EYE AI involvement: any AI calls?

---

## PAGE 9 — ASSETS /assets

Look for and document:
- Summary bar: TOTAL/ONLINE/DEGRADED/HIGH RISK — calculation logic
- Asset table: every column
- Type filter: every asset type value
- Status filter: every status value
- Search: fields searched
- Asset detail drawer — all 5 tabs:
  - Overview: every field, EYE AI summary prompt
  - Processes: every column, Kill button logic
  - Network: connection table columns
  - Files: file activity columns, critical path flags
  - Security: compliance fields, patch status, CVE count
- Charts: data shape for each chart
- Scan Now: mock flow, timing, result
- Asset Risk Heatmap: data shape, colour logic
- Cloud asset injection: org config field used
- eye_ localStorage keys used

---

## PAGE 10 — DECEPTION /deception

Look for and document:
- Summary counts: TRIGGERED/ACTIVE/TOTAL TRIGGERS — calculation
- Trap table: every column
- Filter dropdowns: every value
- Trap detail drawer: every field
  - Trigger history: fields per entry
  - EYE AI attacker profile: fields, prompt
  - Contain Attacker button: logic, clearance gate
- Deception Map SVG: data shape, animation logic
- EYE AI Defence Recommendations: format, Deploy action
- Enable/Disable toggle: state logic
- Deploy Deception Asset modal: every field
- eye_ localStorage keys used

---

## PAGE 11 — IDENTITY & ACCESS /identity

Look for and document:
- Summary counts: TOTAL/ACTIVE/LOCKED/MFA ON — calculation
- User table: every column
- Role filter: every value
- Status filter: every value
- Search: fields searched
- User detail drawer: every field
  - EYE AI login anomaly: fields, prompt
  - Management Actions — each one:
    - Message via Teams: navigation target
    - Change Clearance Level: modal fields, Permanent/Temporary logic, auth rules
    - Generate New Access ID: confirm flow, format
    - Reset to Default Password: confirm flow
    - Terminate Access: confirm dialog fields
  - Restore Access button: fix applied, wiring
- Promotion Timer: trigger conditions, fields, expiry logic
- Create User modal: every field
- eye_ localStorage keys used

---

## PAGE 12 — COLLABORATION /collaboration

Look for and document:
- Teams list: fields per team, unread badge logic
- + New button: Create Team modal every field
- DM list: fields per DM, online indicator
- Channel header: name, member count, action buttons
- Action buttons: Search (filter logic), Call, Video, Pin, Members, Settings
- Message thread: fields per message
- INCIDENT LINKED card: fields shown
- MEETING SCHEDULED card: fields, Join button
- Message routing: team vs DM logic fix
- @ mention: implementation
- EYE AI assist button: prompt, draft replacement
- Right panel: every section and field
- EYE AI summary: prompt, regenerate
- Start War Room button: what it creates
- URL param handling: ?dm= and ?team= logic
- eye_ localStorage keys used

---

## PAGE 13 — CALENDAR /calendar

Look for and document:
- Day view: time slots, event block fields
- Week view: 7-day grid implementation
- Event block: every field shown
- Event detail drawer: every field
  - EYE AI pre-brief: prompt, trigger
  - Mark Complete: state update
- Add Event modal: every field
- Today/Week toggle: implementation
- Search: filter logic
- 4 today badge: calculation
- eye_ localStorage keys used

---

## PAGE 14 — REPORTS /reports

Look for and document:
- Page title: org name source
- Generated timestamp: how calculated
- Metric cards: every card, data source
- Charts: data shape for each
- IOC Summary: data source
- Top Threat Actors: data source, fields
- Response Timeline: data shape
- EYE AI Executive Summary: prompt, regenerate
- Send Report modal: every field, queue flow
- Export/Print: implementation
- Report History tab: table columns
- eye_ localStorage keys used

---

## PAGE 15 — AUDIT LOG /audit

Look for and document:
- Table: every column
- Filter dropdowns: every value
- READ-ONLY badge: how enforced
- Audit detail drawer: every section and field
  - Export JSON: implementation, filename format
  - Flag for Review: state logic, clearance gate
- EYE AI anomaly banner: detection rules, display logic
- Timeline view: implementation
- Export All CSV: implementation
- EYE AI violation summary: prompt
- eye_ localStorage keys used

---

## PAGE 16 — SETTINGS /settings

Look for and document:
- Every section (Profile/Security/Platform/Org/EYE AI Config/User Mgmt/System Config/Audit/Backup/Danger Zone)
- For each button: is it wired to real modal or still showing fake alert?
- Profile: avatar storage, name/email update flow
- Security: MFA status display, each button modal status
- Platform: dark mode toggle implementation, notification toggles
- Organisation: org config fields displayed, edit modal
- EYE AI Config: provider dropdown values, API key input, endpoint, model, test connection
- User Management: Invite/Manage Roles/Bulk Actions modal status
- System Config: thresholds sliders, integrations toggles, NERD key
- Audit Settings: export format, retention slider, compliance checkboxes
- Backup: mock flow timing
- Danger Zone: double confirm implementation
- eye_ localStorage keys used on this page

---

## GLOBAL COMPONENTS

### Sidebar
- Brand: "EYE" text, "by Abhinav Kadam" font/style
- Org name badge: style, data source
- Nav items: full list, clearance gates per item
- Collapse toggle: implementation
- eye_ keys used

### Topbar
- Search: implementation, scope
- Notification bell: fields per notification, dropdown portal
- EYE AI button: drawer trigger
- User profile: fields shown
- Clearance badge: style per level

### Notification Dropdown
- Every field per notification
- Mark all read: implementation
- View all: navigation target
- Click per type: navigation logic

### EYE AI Drawer
- Every section: Threat Analysis, Suggested Response, MITRE ATT&CK
- Ask EYE AI input: prompt construction
- Which pages use this component?

### MockToggle
- Implementation: eye_mock_enabled key
- What switches per page when toggled?

### War Room Call Bar
- Every field
- Open Meet: implementation
- End: implementation

### ResponseActionPanel
- Every button: clearance gate, confirm logic, audit event
- Pages that use this component

### WorkflowBar
- Stages per entity type: Alert / Incident / Case
- Forward-only logic implementation
- Pages that use this component

### PromotionTimer
- Fields: userId, originalLevel, promotedLevel, expiresAt
- Countdown logic
- Expiry guard implementation
- Audit event on expiry

### SetupWizard
- Every step and field
- eye_org_config storage
- Skip option
- Launch flow

### DRP Alert Engine
- Rules list
- Duplicate prevention: eye_drp_alerted_ids
- Alert creation flow

### LLM Service
- Provider list
- eye_llm_config key
- EYE Local Engine (Ollama) endpoint
- Fallback logic

### Org Config Service
- Every field in OrgConfig type
- eye_org_config key
- ts_org_config_changed event

---

## FINAL OUTPUT — EYE_FRONTEND_BACKEND_MAP.md

Structure the output as:

### SECTION 1: Per-page mapping (all 16 pages)
Complete mapping for each page as described above.

### SECTION 2: Master API list
Every single endpoint needed across all pages.
Format:
METHOD /api/v1/path — Page — Purpose — Min clearance

### SECTION 3: Master database table list
Every table needed.
Format:
table_name — fields — which pages use it

### SECTION 4: Mock data files inventory
Every file in src/data/mock*.ts
Format:
filename — data type — fields — pages that import it

### SECTION 5: eye_ localStorage keys inventory
Every key used across the entire app.
Format:
key_name — type — what it stores — pages that use it

### SECTION 6: WebSocket requirements
Which features need real-time WebSocket connections.

### SECTION 7: EYE AI requirements
Every EYE AI call — page, prompt, expected output shape.

### SECTION 8: Build priority order
Which backend APIs to build first, ranked by:
1. Blocks most other features if missing
2. Most visible in demo
3. Required for engines to function

---

**Save as: EYE_FRONTEND_BACKEND_MAP.md in project root**
**This file is the single source of truth for all backend sprint files.**
**Do not write backend code — only map and document what exists.**

# SPRINT: THREATSAGE_UI_004
# ThreatSage — Incidents, Cases, Assets

---

## Parameters

- Frontend only — no backend, no API, no database changes
- Mock data only
- Theme: #020408, glassmorphism, cyan/blue accents
- No emojis anywhere in UI text
- Every feature must serve a real SOC operation
- Human in the loop — AI assists, analyst decides
- Do not break any existing Sprint 001, 002, 003 functionality

---

## Task 1 — Incidents Page

File: `src/pages/Incidents.tsx`

### Purpose
Central incident management workspace. Every confirmed threat becomes an incident. Analysts track, investigate, contain, and close incidents from here.

---

### Layout

**Top bar:**
- Page title: "Incidents"
- Stats row: Open, Investigating, Contained, Closed (count per status)
- Filter bar: Status, Severity, Assigned To, Date Range
- Button: "Create Incident" (manual creation)
- Generate Report button (from Sprint 002)

---

### Incident Table

Columns:
- Incident ID (e.g. INC-001)
- Title
- Severity: Critical, High, Medium, Low (colour coded badges)
- Status: New, Investigating, Contained, Closed
- Assigned To (analyst name)
- Source (Alert ID or Manual)
- Assets Affected (count)
- Created (timestamp)
- Last Updated (timestamp)
- Actions (View button)

Mock data: 10 realistic incident rows

Example rows:
- INC-001 | Ransomware Activity Detected | Critical | Investigating | Alice Morgan
- INC-002 | Brute Force on SSH | High | Contained | James Wright
- INC-003 | Suspicious PowerShell Execution | High | New | Unassigned
- INC-004 | Data Exfiltration Attempt | Critical | Investigating | Sarah Chen
- INC-005 | Phishing Link Clicked | Medium | Closed | David Okafor

---

### Incident Detail View

Clicking an incident opens a full detail page or large side panel.

Route: `/incidents/:id`

**Header:**
- Incident ID + Title
- Severity badge
- Status badge with dropdown to change status
- Assigned To with reassign button
- Created / Last Updated timestamps
- Action buttons: Escalate, Contain, Close, Open War Room

**Tabs inside detail view:**

**Overview tab:**
- Description field (editable by analyst)
- Timeline of status changes: who changed what and when
- Linked Alert ID (clickable — goes to alert)
- MITRE ATT&CK tags (mock — e.g. T1059 Command Scripting, T1486 Data Encrypted)
- Priority justification notes

**Assets tab:**
- List of affected assets linked to this incident
- Each asset: hostname, IP, type, risk score, status
- Button: "Link Asset" — dropdown of assets from Assets page
- Button: "Remove Asset"

**Evidence tab:**
- Files linked to this incident from Files page
- Each entry: filename, type, uploaded by, timestamp
- Button: "Attach from Files" — opens Files picker
- Button: "Send to MalwareLab" — links file to MalwareLab for analysis
- Button: "Send to Forensics" — links file to Forensics Lab

**Timeline tab:**
- Full chronological event log for this incident
- Each entry: timestamp, event type, performed by, description
- Event types: Alert Triggered, Incident Created, Analyst Assigned, Status Changed, Evidence Attached, War Room Started, Contained, Closed
- Mock 8-10 timeline entries per incident

**Notes tab:**
- Analyst notes field (textarea)
- Notes saved with timestamp and analyst name
- Previous notes shown below as read-only entries
- Notes visible to clearance B and above only

**Tasks tab:**
- Checklist of investigation tasks
- Default tasks auto-populated when incident created:
  - Verify alert source
  - Identify affected assets
  - Contain threat
  - Collect evidence
  - Notify stakeholders
  - Document findings
  - Close incident
- Each task: checkbox, assigned to, due date, status
- Add custom task button

---

### Create Incident Modal

Triggered by "Create Incident" button.

Fields:
- Title
- Description
- Severity (Critical / High / Medium / Low)
- Source (Alert ID dropdown or Manual)
- Assign To (analyst dropdown)
- Initial status: New (default)
- Affected assets (multi-select from Assets)
- MITRE ATT&CK tags (optional, multi-select mock list)

Submit creates incident and adds to table.

---

### Workflow Connections

- Alert detail drawer has button: "Escalate to Incident" — pre-fills Create Incident modal
- Incident can trigger War Room via "Open War Room" button — starts warRoomStore
- Incident closure generates a summary report saved to Files automatically
- Status changes logged to Audit Log automatically

---

## Task 2 — Cases Page

File: `src/pages/Cases.tsx`

### Purpose
Cases are deep investigation workspaces. An incident can spawn one or more cases when a thorough investigation is required. Cases contain all evidence, findings, and analyst work for a specific investigation thread.

---

### Layout

**Top bar:**
- Page title: "Cases"
- Stats row: Open Cases, Under Review, Pending Closure, Closed
- Filter: Status, Lead Analyst, Linked Incident, Date Range
- Button: "Open New Case"
- Generate Report button

---

### Cases Table

Columns:
- Case ID (e.g. CASE-001)
- Title
- Linked Incident
- Lead Analyst
- Status: Open, Under Review, Pending Closure, Closed
- Evidence Count
- Created
- Last Activity
- Actions (View button)

Mock data: 6 realistic case rows

Example:
- CASE-001 | Ransomware Payload Investigation | INC-001 | Alice Morgan | Open
- CASE-002 | SSH Brute Force Source Analysis | INC-002 | James Wright | Under Review
- CASE-003 | PowerShell Execution Chain | INC-003 | Sarah Chen | Open

---

### Case Detail View

Route: `/cases/:id`

**Header:**
- Case ID + Title
- Linked Incident (clickable)
- Lead Analyst + Team Members
- Status with change dropdown
- Action buttons: Add Evidence, Run Analysis, Generate Case Report, Close Case

**Tabs:**

**Summary tab:**
- Case description (editable)
- Key findings (editable bullet list)
- Hypothesis field — analyst documents their theory of the attack
- Conclusion field — filled when closing
- MITRE ATT&CK chain mapped (mock tags)

**Evidence tab:**
- All evidence linked to this case
- Each item: type (File, Log, Screenshot, Network Capture, Memory Dump), name, source, analyst, timestamp, hash
- Actions per item: View, Send to MalwareLab, Send to Forensics, Remove
- Button: "Add Evidence" — attach from Files or upload new
- Evidence integrity indicator: hash verified / unverified

**Analysis tab:**
- Results from MalwareLab and Forensics linked to this case
- MalwareLab results: sample name, verdict, risk score, link to full report
- Forensics results: artifact type, timeline summary, link to full report
- Button: "Request New Analysis" — opens MalwareLab or Forensics submission

**Timeline tab:**
- Full investigation timeline
- Auto-populated from: evidence added, analyses run, status changes, notes added
- Manual entries can be added by analyst
- Chronological, colour coded by event type

**Team tab:**
- Lead analyst
- Contributing analysts
- Add / remove analyst button (clearance B and above only)
- Activity log per analyst: what they did and when

**Notes tab:**
- Private analyst notes
- Visible to case team members only (clearance C and above)
- Timestamped entries

---

### Case Report Generation

When "Generate Case Report" clicked:
- Auto-compiles: summary, evidence list, analysis results, timeline, conclusions
- Creates formatted report
- Saves to Files under "Incident Reports" category
- Option to send via Generate Report modal to specific analyst

---

### Open New Case Modal

Fields:
- Title
- Description
- Linked Incident (dropdown)
- Lead Analyst (dropdown)
- Add Team Members (multi-select)
- Initial evidence (optional file attach)

---

### Workflow Connections

- Incident detail "Evidence" tab has button: "Open Case" — pre-fills case creation
- Case closure requires conclusion field filled
- Case report auto-saves to Files
- All actions logged to Audit Log

---

## Task 3 — Assets Page

File: `src/pages/Assets.tsx`

### Purpose
Asset inventory with risk context. Every alert and incident references assets. Analysts use this page to understand what systems are affected, their risk posture, and their incident history.

---

### Layout

**Top bar:**
- Page title: "Assets"
- Stats row: Total Assets, High Risk, Active Incidents, Offline
- Filter: Type, Risk Level, Status, Location
- Button: "Add Asset"
- Generate Report button

---

### Assets Table

Columns:
- Asset ID
- Hostname
- IP Address
- Type: Server, Workstation, Network Device, Cloud Instance, IoT
- OS
- Owner (user or team)
- Risk Score (0-100, colour coded)
- Status: Online, Offline, Isolated, Under Investigation
- Active Incidents (count, clickable)
- Last Seen (timestamp)
- Actions (View button)

Mock data: 12 realistic assets

Example:
- AST-001 | srv-web-01 | 10.0.1.10 | Server | Ubuntu 22.04 | Risk: 87 | Under Investigation
- AST-002 | ws-finance-04 | 10.0.2.45 | Workstation | Windows 11 | Risk: 62 | Online
- AST-003 | fw-border-01 | 10.0.0.1 | Network Device | — | Risk: 34 | Online
- AST-004 | cloud-api-prod | 52.14.x.x | Cloud Instance | — | Risk: 91 | Under Investigation

Note: no commercial vendor names — use generic names only

---

### Asset Detail View

Route: `/assets/:id`

**Header:**
- Hostname + Asset ID
- Type badge
- Status badge
- Risk Score (large, colour coded)
- Action buttons: Isolate Asset, Run Scan, Link to Incident, Generate Report

**Tabs:**

**Overview tab:**
- Full asset details: IP, MAC, OS, location, owner, department
- Network zone (e.g. DMZ, Internal, Cloud)
- Last seen online
- Installed software list (mock)
- Open ports (mock)
- Patch status: Up to Date / Patches Pending / Critical Patches Missing

**Risk tab:**
- Risk score breakdown:
  - Vulnerability score
  - Exposure score
  - Incident history score
  - Patch compliance score
- Risk trend graph (last 30 days, line chart)
- Top risk factors listed (mock 3-5 reasons)

**Incidents tab:**
- All incidents this asset was involved in
- Each entry: Incident ID, title, severity, status, date
- Clickable — navigates to incident detail

**Alerts tab:**
- All alerts triggered by or related to this asset
- Each entry: Alert ID, type, severity, time
- Clickable — navigates to alert detail

**Vulnerabilities tab:**
- Mock CVE list for this asset
- Columns: CVE ID, severity, description, patch available, status
- Mock 5-8 CVEs per asset
- Status: Open, Patched, Accepted Risk

**Activity tab:**
- Recent activity log for this asset
- Login events, process executions, network connections
- Mock 10 entries

---

### Add Asset Modal

Fields:
- Hostname
- IP Address
- Type (dropdown)
- OS
- Owner (analyst dropdown)
- Department
- Network Zone
- Location

---

### Isolate Asset Action

When "Isolate Asset" clicked:
- Confirm dialog: "Isolate [hostname] from network? This will cut all network access."
- Confirm → status changes to "Isolated"
- Action logged to Audit Log with analyst name and timestamp
- Notification sent to Collaboration channel (mock)

---

### Workflow Connections

- Alert detail shows affected asset — clickable to Asset detail
- Incident detail Assets tab pulls from Assets page
- Isolating an asset logs to Audit Log automatically
- Risk score visible throughout ThreatSage wherever asset is referenced

---

## Task 4 — Workflow Wiring

These connections must work across pages:

| From | Action | To |
|---|---|---|
| Alert drawer | Escalate to Incident | Creates incident, pre-filled |
| Incident detail | Open Case | Creates case linked to incident |
| Incident detail | Open War Room | Triggers War Room float widget |
| Incident detail | Link Asset | Pulls from Assets page |
| Case detail | Send to MalwareLab | Opens MalwareLab with file pre-loaded |
| Case detail | Send to Forensics | Opens Forensics Lab with artifact pre-loaded |
| Case detail | Generate Case Report | Saves to Files, option to send via Collaboration |
| Asset detail | Isolate Asset | Status change + Audit Log entry + Collaboration notification |
| Asset detail | Link to Incident | Associates asset with existing incident |
| MalwareLab | Escalate to Incident | Creates incident from analysis result |
| Forensics | Link to Incident | Links forensic findings to incident |

---

## Task 5 — Audit Log Updates

File: `src/pages/AuditLog.tsx`

All of the following actions must automatically appear in Audit Log:

- Incident created, status changed, assigned, closed
- Case opened, evidence added, closed
- Asset added, isolated, risk score changed
- War Room started, ended
- Report generated and sent

Each entry format: Timestamp | Action | Performed By | Target (Incident/Case/Asset ID) | Details

---

## Files to Create or Edit

| File | Action |
|---|---|
| `src/pages/Incidents.tsx` | Create or fully rebuild |
| `src/pages/Cases.tsx` | Create or fully rebuild |
| `src/pages/Assets.tsx` | Create or fully rebuild |
| `src/pages/Alerts.tsx` | Edit — Escalate to Incident button in drawer |
| `src/pages/MalwareLab.tsx` | Edit — Escalate to Incident button |
| `src/pages/ForensicsLab.tsx` | Edit — Link to Incident button |
| `src/pages/AuditLog.tsx` | Edit — new action types |
| `src/App.tsx` | Edit — add routes /incidents/:id, /cases/:id, /assets/:id |

---

## Do Not Touch

- Backend, API, database files
- Auth flow (SetupWizard, Login, MFA)
- War Room widget (WarRoomFloat.tsx)
- MalwareLab and Forensics Lab core functionality
- Files page RBAC logic
- Settings AI Gateway
- Sidebar structure beyond existing items

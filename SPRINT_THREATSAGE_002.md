# SPRINT: THREATSAGE_UI_002
# ThreatSage — Combined UI Sprint

## Rules
- Frontend only — no backend, no API, no database changes
- Mock data only
- Do not touch auth flow (SetupWizard, Login, MFA)
- Do not touch AppShell sidebar structure
- Use existing theme: #020408 background, cyan/blue accents, glassmorphism
- No emojis anywhere in UI text
- Engine names (Network Monitor, MalwareLab, Forensics, Deception, DataVault) are UI labels only — no real tool integration

---

## Task 1 — Dashboard: Network Monitor Section

File: `src/pages/Dashboard.tsx`

Add a new section below existing dashboard content titled "Network Monitor".

Mock content:
- Live traffic graph (line chart) — mock data, updates every 3 seconds with slight random variation
- Three stat cards: Packets Analysed, Anomalies Detected, Active Connections
- Top threats table: columns — Source IP, Destination, Protocol, Severity, Time
- Mock 5 rows of data
- Section label: "Network Monitor" in muted small text above the section

---

## Task 2 — Alerts Page: Deception Section + Forensics Timeline in Drawer

File: `src/pages/Alerts.tsx`

### 2a — Deception Section
Add a panel above the alerts table labelled "Deception Activity".

Mock content:
- Three stat cards: Active Traps, Triggered Today, Attacker Sessions
- Small table: Trap Name, Type, Triggered By (IP), Time
- Mock 3 rows

### 2b — Forensics Timeline in Detail Drawer
When an alert row is clicked and the detail drawer opens, add a "Forensics Timeline" tab or section inside the drawer.

Content:
- Vertical timeline of events leading to the alert
- Each timeline entry has: timestamp, event description, severity indicator
- Mock 5–6 timeline entries per alert
- Example entries:
  - Initial reconnaissance detected
  - Port scan from source IP
  - Deception trap triggered
  - Lateral movement attempt
  - Alert raised
- Label at top of section: "Forensics — Attack Timeline"

---

## Task 3 — Threat Intel Page: MalwareLab Section

File: `src/pages/ThreatIntel.tsx`

Add a "MalwareLab" section to the existing Threat Intel page.

Mock content:
- Stat cards: Samples Analysed, Active Threats, IOCs Extracted
- Table: Sample Name, Type, Behaviour Summary, Risk Score, Date
- Mock 5 rows with realistic data (e.g. ransomware, trojan, keylogger samples)
- Each row expandable to show mock behaviour tags: Network Beacon, File Encryption, Registry Modification, etc.
- Section label: "MalwareLab" in muted small text

---

## Task 4 — Reports Page renamed to Files

File: rename `src/pages/Reports.tsx` to `src/pages/Files.tsx`
Update all imports and sidebar references accordingly.

### Page structure — 5 storage categories:
1. Incident Reports
2. Forensic Evidence
3. Malware Analysis Reports
4. Network Capture Logs
5. Honeypot Session Logs

Each category:
- Shows as a collapsible section or tab
- Mock file list inside: filename, uploaded by, date, size, clearance level required
- Download button per file (mock — no actual download needed, just button present)

### RBAC visibility rules:
| Clearance | Access |
|---|---|
| A | All 5 categories, all files |
| B | All 5 categories, all files |
| C | Incident Reports + own uploaded files only |
| D | Incident Reports read only |
| E | No access — show locked state with message "Insufficient clearance" |

Read clearance from existing `ts_jwt` localStorage token.
Show/hide categories based on clearance level from mock user data.

### Sidebar:
- Rename "Reports" to "Files" in sidebar navigation
- Update route from `/reports` to `/files`

---

## Task 5 — Generate Report Button (Every Page)

Add a "Generate Report" button to the top action bar of these pages:
- Dashboard
- Alerts
- Incidents
- Cases
- Threat Intel
- Deception
- Intruder Live
- Assets
- Identity & Access
- Audit Log
- Files

### Button behaviour:
- Label: "Generate Report"
- Style: secondary button (not primary — should not compete with main page actions)
- Clicking opens a modal titled "Send Report"

### Send Report Modal:
Fields:
- Report Title (pre-filled with page name + timestamp, editable)
- Report Summary (textarea, user types context)
- Send To (dropdown — mock employee list: Alice Morgan, James Wright, Sarah Chen, David Okafor, Emma Patel)
- Attach current page data (checkbox, checked by default)
- Priority: Low / Medium / High (radio or select)

On Submit:
- Close modal
- Show toast notification: "Report sent to [Name]"
- Store report in mock collaboration messages state

### Report appears in Collaboration:
- Sent report appears as a new message in the Collaboration section
- Message format:
  - Sender: current logged-in user (from ts_jwt)
  - Message type: "report" (distinct visual style from normal chat messages)
  - Report card inside message shows: Report Title, Summary, Source Page, Priority badge, timestamp
  - Recipient shown as: "Sent to [Name]"
- Report messages should have a distinct card style — slightly different background from normal chat bubbles, with a small "Report" label badge on the card

---

## Task 6 — Floating War Room Live Widget

File: `src/components/ui/WarRoomFloat.tsx` (create)
File: `src/components/layout/AppShell.tsx` (edit)
File: `src/store/warRoomStore.ts` (create or edit)

### Purpose
The War Room floating widget is a persistent indicator that a live meeting is in progress. It is tied to the Collaboration section — when a War Room call is started from Collaboration, this widget appears globally across all pages.

### Widget behaviour:
- Fixed position, z-index 9999 (floats above all content)
- Draggable anywhere on screen via mouse and touch
- Default position: bottom-right (right: 24px, bottom: 24px)
- Save drag position to localStorage key `ts_warroom_pos`
- Restore position from localStorage on mount

### Expanded state:
- LIVE red dot + "LIVE" label + elapsed timer (MM:SS)
- Incident title bold (e.g. "INC-001 War Room Call")
- Incident ID in red/muted below title
- Participant count in muted text
- "Open Meet" button (teal, full width) — clicking navigates to or opens Collaboration section
- "End" button (dark) — ends the call after confirm dialog
- Minimize button (dash icon) top-right corner
- Glass background: rgba(2, 4, 8, 0.85), backdrop-blur, border rgba(255,255,255,0.08)
- Width: 280px

### Minimized state:
- Compact pill: red LIVE dot + incident ID + elapsed timer
- Click pill to expand
- Height: 36px

### Timer:
- Counts up from call start time
- Keeps running when minimized
- useEffect + setInterval, 1 second interval
- Clean up on unmount

### End button:
- Confirm dialog: "End War Room Call for [INC-ID]?"
- Confirm → sets warRoomActive: false, widget disappears
- Cancel → widget stays

### Global state shape:
```ts
{
  active: boolean
  incidentId: string
  title: string
  participantCount: number
  startTime: Date | null
}
```

### Connection to Collaboration:
- War Room call is started from Collaboration section
- Starting a call sets warRoomActive: true in global state
- Widget then appears on every page automatically
- "Open Meet" button inside widget brings user back to Collaboration
- This means the widget is purely an indicator + quick-return button — it does not duplicate Collaboration functionality

### Mount point:
- Render WarRoomFloat once inside AppShell, outside all page routes
- Only renders when warRoomActive is true
- Remove any existing inline War Room widget from Deception page or anywhere else

---

## Files to Create or Edit

| File | Action |
|---|---|
| `src/pages/Dashboard.tsx` | Edit — add Network Monitor section |
| `src/pages/Alerts.tsx` | Edit — add Deception section + Forensics timeline in drawer |
| `src/pages/ThreatIntel.tsx` | Edit — add MalwareLab section |
| `src/pages/Reports.tsx` | Rename to Files.tsx + restructure |
| `src/pages/Files.tsx` | New name — 5 categories + RBAC |
| All listed pages | Edit — add Generate Report button + modal |
| `src/components/Collaboration.tsx` | Edit — render report messages with distinct card style |
| `src/components/ui/WarRoomFloat.tsx` | Create |
| `src/components/layout/AppShell.tsx` | Edit — mount WarRoomFloat, update Files route |
| `src/store/warRoomStore.ts` | Create |
| `src/store/collaborationStore.ts` | Edit — add report message type to state |

---

## Do Not Touch
- Backend, API, database files
- Auth flow (SetupWizard, Login, MFA)
- Existing mock data outside of additions above
- AppShell sidebar structure beyond renaming Reports to Files
- Any engine integration (Cowrie, Suricata, Cuckoo etc.)

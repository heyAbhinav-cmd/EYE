# ThreatSage UI Fix Sprint — EXECUTE FILE

## PRIORITY: Maintain existing UI. No major redesign. Fix and enhance only.

## SCOPE: Frontend only. Do NOT touch backend files.

## RULE: Preserve all existing components, layouts, styles, and routing. Only modify what each ticket specifies.

---

## TICKET 1 — Dashboard: Fix Notification Bell

**File area**: Topbar component  
**Problem**: Bell icon is not clickable / not functional  
**Action**:
- Make bell icon clickable
- On click, show a glass-style dropdown with mock notifications
- Each notification: title, time ago, severity colour dot
- Show unread count badge (small red circle with number)
- Click outside to close dropdown
- Use existing glass style, do not change Topbar layout

---

## TICKET 2 — Messages: Rename "Channel" to "Teams"

**File area**: Messages page + any sidebar references  
**Action**:
- Replace every instance of "Channel" with "Teams" (labels, headings, mock data, variable names in UI)
- Remove all hashtag (#) symbols from team names
- "# general" becomes "General", "# soc-alpha" becomes "SOC Alpha"
- Do not change message functionality or layout

---

## TICKET 3 — Servers: Add 2–3 Graphs

**File area**: Servers page  
**Problem**: Page is too empty  
**Action**:
- Add 3 Recharts graphs inside GlassCard containers
- Graph 1: Server CPU & Memory Usage — line chart, last 24h, 3 servers
- Graph 2: Network Traffic — area chart, inbound vs outbound
- Graph 3: Server Uptime — bar chart or status grid, uptime % per server
- Use mock data arrays directly in the component
- Chart colours: critical #ff2b2b, high #ff6a00, low #4da6ff
- Add glow to lines: filter drop-shadow(0 0 4px [colour])
- Keep existing server content, add graphs below or alongside

---

## TICKET 4 — Identity & Access: Add Management Options

**File area**: Identity & Access page  
**Action — add these action buttons/options for each user row or detail panel**:

### 4a. Message Option
- Button to message this user
- Opens a compose modal or links to Teams with that user pre-selected
- Show user's login ID in the message thread

### 4b. Login ID Display
- Show login ID clearly in user detail panel
- This same login ID must appear in Messages/Teams section next to their name

### 4c. Terminate Access
- Red "Terminate Access" button
- Opens confirmation modal: "Are you sure you want to terminate access for [name]?"
- On confirm: mark user row as "Terminated" (visual state — red text, greyed out row)

### 4d. Generate New Access ID
- Button: "Generate New Access ID"
- On click: generate random ID format TS-XXXX-XXXX (mock random string)
- Display new ID in a modal with copy button

### 4e. Default Password Reset
- Button: "Reset to Default Password"
- Confirmation modal
- On confirm: show success message with temporary password displayed once

### 4f. Promote Access / Change Clearance
- Button or dropdown: "Change Clearance Level"
- Options: A, B, C, D, E
- After selecting level, choose: **Permanent** or **Temporary**
- If Temporary: fixed duration 30 minutes
- Show a visible countdown timer on that user's row (30:00 → 00:00)
- When timer expires: visually revert to previous clearance level
- If expired, show "Reissue" button to grant temporary access again

---

## TICKET 5 — Threat Intel: Add "Add Intel" Option

**File area**: Threat Intel page  
**Action**:
- Add an "Add Intel" button (top right of page or above the data table)
- On click: open a glass-style modal/form with fields:
  - Title (text input)
  - Source (text input)
  - Severity (dropdown: Critical, High, Medium, Low)
  - Description (textarea)
  - Tags (comma-separated input)
  - MITRE Tactic (dropdown, optional)
- On submit: add new entry to the displayed table (frontend mock only)
- Close modal on submit or cancel

---

## TICKET 6 — Alerts: Add "Create Alert" Option

**File area**: Alerts page  
**Action**:
- Add a "Create Alert" button (top right, next to filters)
- On click: open glass-style modal with fields:
  - Alert Title (text input)
  - Alert Level / Severity (dropdown: Critical, High, Medium, Low, Info)
  - Source (text input)
  - Asset / Target (text input)
  - Description (textarea)
  - Tags (comma-separated input)
- On submit: add to alerts table (frontend mock only)
- New alert appears at top of table with "New" badge

---

## TICKET 7 — Reports: Add "Send Report" Option

**File area**: Reports page  
**Action**:
- Add a "Send Report" button on each report row or in report detail view
- On click: open glass-style modal with fields:
  - Report Title (pre-filled from selected report)
  - Specific generation note: text area for what this report is about
  - Send To: multi-select or tag input (multiple recipients)
  - CC: separate tag input field for CC recipients
  - Format (dropdown: PDF, DOCX, or both)
- On submit: show success toast "Report sent to [count] recipients"
- This is UI only — no actual sending

---

## TICKET 8 — Audit Log: Add Right-Side Detail Panel

**File area**: Audit Log page  
**Problem**: No detail panel exists — clicking a log entry shows nothing  
**Action**:
- When user clicks an audit log row, open a right-side detail panel (slide-in drawer, glass style)
- Panel shows full detail of that log entry:
  - Timestamp (full date + time)
  - Actor name + role level (A–E)
  - Action performed
  - Target type + target ID
  - Result (success/denied/error)
  - IP address (mock)
  - Session ID (mock)
  - Additional metadata section (key-value pairs)
  - Related events section (2–3 mock related entries as links)
- Close button (X) or click outside to close
- Panel width: ~380px, same style as AI Copilot drawer

---

## TICKET 9 — Settings: Role-Based Settings (A–E Levels)

**File area**: Settings page  
**Problem**: Settings page is too basic, needs role-based options  
**Action**:

### Level A (Super Admin) — ALL options visible:
- Profile (name, email, avatar, login ID)
- Security (change password, MFA setup, session management, API keys)
- Platform (theme toggle dark/light, notification preferences, language)
- User Management (invite users, manage roles, bulk actions)
- System Config (log retention, alert thresholds, integration settings)
- Audit Settings (log export, retention policy, compliance mode)
- Backup & Recovery (manual backup, restore point, export data)
- Danger Zone (reset platform, purge data — with confirmation modals)

### Level B (Admin) — most options:
- Profile
- Security
- Platform
- User Management
- System Config (read-only for some fields)
- Audit Settings (view only)

### Level C (Analyst Standard):
- Profile
- Security (change password, MFA only)
- Platform (theme, notifications)

### Level D (Analyst Restricted):
- Profile
- Security (change password only)
- Platform (theme only)

### Level E (Observer):
- Profile (view only, cannot edit)
- Platform (theme toggle only)

**Implementation**:
- Use a mock current user role variable (default to "A" for development)
- Conditionally render settings sections based on role level
- Sections the user cannot access should NOT appear (not greyed out — just hidden)
- Add a small role badge showing current level: "Clearance: A" at top of settings page

---

## EXECUTION ORDER

1. Ticket 1 (Notification Bell) — small, quick win
2. Ticket 2 (Channel → Teams) — find and replace
3. Ticket 9 (Settings) — important for role system
4. Ticket 4 (Identity & Access) — biggest ticket, do carefully
5. Ticket 8 (Audit Log detail panel)
6. Ticket 3 (Server graphs)
7. Ticket 5 (Add Intel)
8. Ticket 6 (Create Alert)
9. Ticket 7 (Send Report)

---

## QA CHECKLIST (run after all tickets)

- [ ] Notification bell opens and closes correctly
- [ ] No "Channel" or "#" text remains anywhere — all say "Teams"
- [ ] Server page has 3 working charts with mock data
- [ ] Identity & Access: all 6 action buttons work with modals
- [ ] Temporary clearance timer counts down and shows "Reissue" on expiry
- [ ] Threat Intel: "Add Intel" form adds entry to table
- [ ] Alerts: "Create Alert" form adds entry to table
- [ ] Reports: "Send Report" modal has multi-recipient + CC fields
- [ ] Audit Log: clicking a row opens detail panel with full info
- [ ] Settings: shows correct sections per role level
- [ ] No existing UI layout or routing is broken
- [ ] All modals use glass style
- [ ] All new elements have loading/error states where applicable

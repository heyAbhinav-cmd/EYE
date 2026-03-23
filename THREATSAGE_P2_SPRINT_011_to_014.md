# THREATSAGE PHASE 2 — SPRINT P2-011: CALENDAR
**Status:** COMPLETE
**Operational Cycle:** Schedule → Brief → Review → Act → Follow-up
**Rules:** Frontend only. Mock data. AI via llmService.

---

## WHAT ALREADY EXISTS (do not rebuild)
- Operations Calendar with Today / Week toggle
- Event blocks on timeline: COMPLETED badge, severity dot, title, time range, Meet button
- Event detail right drawer: title, IN PROGRESS badge, time, Google Meet link + Join Meeting button, Linked Team, Linked Incident chip, Participants list with roles, Notes section
- Search events bar
- All filter dropdown
- 4 today badge

## WHAT IS MISSING — BUILD THESE

### 1. Create Event Modal (+ Add Event button)

Add `+ Add Event` button top-right:
```tsx
// Modal fields:
// Title (required)
// Date + Time Range (date/time pickers)
// Type dropdown: War Room Call / Threat Briefing / Deception Review / Incident Debrief / Training / Other
// Severity: Critical / High / Medium / Low
// Linked Incident (optional dropdown)
// Linked Team (optional dropdown)
// Google Meet URL (optional text input)
// Participants (multi-select from mock users)
// Notes (textarea)
```

On submit → append to calendar events list.

### 2. Week View

Wire the `Week` toggle button to show a 7-day grid:
```tsx
// 7 columns (Mon–Sun), each showing events as blocks
// Same click → detail drawer behaviour
// Colour-coded by severity
// Current day highlighted
```

### 3. AI Event Briefing

In event detail drawer, below Notes:
```tsx
<div className="ai-brief border-t border-zinc-800 pt-3 mt-3">
  <span className="text-xs text-cyan-400 font-semibold">AI PRE-BRIEF</span>
  <button onClick={() => generateEventBrief(event)} className="text-xs text-zinc-500 ml-2">↻</button>
  <p className="text-xs text-zinc-300 mt-2 leading-relaxed">{eventBrief}</p>
</div>
```

```ts
const generateEventBrief = async (event: CalendarEvent) => {
  const prompt = `Generate a 2-sentence pre-meeting brief for this SOC call:
  Title: ${event.title}
  Linked Incident: ${event.linkedIncident}
  Participants: ${event.participants.map(p => p.name).join(', ')}
  Focus on: what to cover, current status, key decision needed.`;
  return await llmService.generate(prompt);
};
```

### 4. Completed Event Mark

Button in event detail footer:
```tsx
{event.status !== 'COMPLETED' && hasMinimumRole('D') && (
  <button onClick={() => markComplete(event.id)}
    className="w-full py-2 border border-green-500/40 text-green-400 rounded text-sm mt-4">
    ✓ Mark Complete
  </button>
)}
```

### 5. MockToggle
Add to Calendar page header.

---

## ACCEPTANCE CRITERIA
- [ ] MockToggle on Calendar page
- [ ] + Add Event button opens modal with all fields
- [ ] New event appears on calendar after creation
- [ ] Week view renders 7-day grid with events
- [ ] AI Pre-Brief generated in event detail drawer
- [ ] Mark Complete button updates event status
- [ ] No TypeScript errors

---
**P2-011 COMPLETE → Proceed to P2-012 Reports**

---
---

# THREATSAGE PHASE 2 — SPRINT P2-012: REPORTS
**Status:** COMPLETE
**Operational Cycle:** Collect → Analyse → Visualise → Narrate → Distribute → Improve
**Rules:** Frontend only. Mock data. AI via llmService.

---

## WHAT ALREADY EXISTS (do not rebuild)
- Threat Posture Report page header: "Generated: Monday, 16 March 2026 at 21:41"
- 4 metric cards: TOTAL ALERTS (20), CRITICAL ALERTS (4), ACTIVE INCIDENTS (3), OPEN CASES (3)
- Alerts by Severity: horizontal bar chart (Critical/High/Medium/Low/Info) with "2/20 resolved" note
- Incident Status: donut chart (Investigating/Open)
- Case Status: donut chart (In Progress/Open)
- Send Report button + Export/Print button

## WHAT IS MISSING — BUILD THESE

### 1. AI Executive Summary Panel

Add above the metric cards:
```tsx
<div className="ai-exec-summary glass-panel border border-cyan-500/20 p-4 mb-6">
  <div className="flex items-center justify-between mb-3">
    <span className="text-cyan-400 text-sm font-semibold">AI EXECUTIVE SUMMARY</span>
    <button onClick={generateSummary} className="text-xs text-zinc-500">↻ Regenerate</button>
  </div>
  {loading ? <LoadingShimmer /> : (
    <p className="text-sm text-zinc-300 leading-relaxed">{executiveSummary}</p>
  )}
</div>
```

```ts
const generateSummary = async () => {
  const prompt = `Write a 4-sentence executive summary for a CISO:
  Total Alerts: 20 (4 Critical)
  Active Incidents: 3 (1 Investigating, 2 Open)
  Open Cases: 3 (2 In Progress, 1 Open)
  Resolved this period: 2/20 alerts
  Tone: professional, risk-focused, action-oriented.`;
  return await llmService.generate(prompt);
};
```

### 2. Wire Send Report button

Currently not functional. Open the existing Send Report modal (from Phase 1 Sprint 3).
If modal doesn't exist yet, build it now with fields:
- Title, Recipients (email token input), CC, Format (PDF/CSV/JSON/HTML), Date Range, Include checkboxes, Notes, Priority toggle
- Preview card before send
- On send → mock QUEUED → PROCESSING → DELIVERED status flow

### 3. Wire Export/Print button

```tsx
onClick={() => {
  const isMock = localStorage.getItem('ts_mock_enabled') !== 'false';
  if (isMock) {
    toast.success('Mock export: threat-posture-report.pdf');
    return;
  }
  window.print();
}}
```

### 4. Additional Report Sections

Add below the existing 3 chart sections:

**IOC Summary:**
```tsx
<ReportSection title="THREAT INTELLIGENCE">
  <div className="grid grid-cols-4 gap-4">
    <MetricCard label="Total IOCs" value={15} />
    <MetricCard label="High Confidence" value={8} />
    <MetricCard label="CVEs Tracked" value={3} />
    <MetricCard label="Honeypot Triggers" value={6} />
  </div>
</ReportSection>
```

**Top Threat Actors (AI-generated):**
```tsx
<ReportSection title="TOP THREAT ACTORS">
  {mockThreatActors.map(actor => (
    <div key={actor.name} className="flex items-center justify-between py-2 border-b border-zinc-800">
      <span className="text-sm text-zinc-300">{actor.name}</span>
      <span className="text-xs text-red-400">{actor.ttps.join(' · ')}</span>
      <span className="text-xs text-zinc-500">{actor.confidence}% confidence</span>
    </div>
  ))}
</ReportSection>
```

**Response Timeline:**
```tsx
<ReportSection title="RESPONSE TIMELINE">
  {/* Horizontal timeline showing: Alert → Triage → Contain → Resolve for top incidents */}
</ReportSection>
```

### 5. Report History Tab

Add tab switcher at top: `Current Report | Report History`

Report History = table of past generated reports:
```ts
const MOCK_REPORT_HISTORY = [
  { id: 'RPT-2026-00001', title: 'Weekly Threat Summary', status: 'DELIVERED', date: '09 Mar 2026', format: 'PDF' },
  { id: 'RPT-2026-00002', title: 'Incident INC-001 Report', status: 'DELIVERED', date: '06 Mar 2026', format: 'JSON' },
];
```

### 6. MockToggle
Add to Reports page header.

---

## ACCEPTANCE CRITERIA
- [ ] MockToggle on Reports page
- [ ] AI Executive Summary panel generates via llmService
- [ ] Send Report modal opens and functional (mock queue flow)
- [ ] Export/Print button triggers mock toast or window.print()
- [ ] IOC Summary section added
- [ ] Top Threat Actors section added
- [ ] Response Timeline section added
- [ ] Report History tab with mock past reports
- [ ] No TypeScript errors

---
**P2-012 COMPLETE → Proceed to P2-013 Audit Log**

---
---

# THREATSAGE PHASE 2 — SPRINT P2-013: AUDIT LOG
**Status:** COMPLETE
**Operational Cycle:** Collect Logs → Review Activity → Detect Violations → Investigate Events → Record Findings
**Rules:** Frontend only. Mock data. AI via llmService.

---

## WHAT ALREADY EXISTS (do not rebuild)
- Audit log table: TIMESTAMP, ACTOR, ROLE badge, ACTION (event key), TARGET, RESULT (success/denied)
- Filters: All actors dropdown, All actions search, All results dropdown
- READ-ONLY · LEVEL A badge top-right
- Audit detail right drawer: action key badge, timestamp, #seed-id, SUCCESS/DENIED badge, ACTOR section (avatar, name, level, user-id), EVENT DETAILS (action key, target type, target ID, result, duration), TECHNICAL METADATA (IP, geo-location 🌐, user agent, session ID, request ID), Export JSON button at bottom
- 19 entries

## WHAT IS MISSING — BUILD THESE

### 1. Wire Export JSON Button

Currently shown but not functional. Wire it:
```tsx
const exportAuditJSON = (entry: AuditEntry) => {
  const blob = new Blob([JSON.stringify(entry, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `audit-entry-${entry.id}.json`;
  a.click();
  URL.revokeObjectURL(url);
};
```

### 2. AI Anomaly Detection Panel

Add a banner above the audit table when AI detects unusual patterns:
```tsx
{aiAnomalies.length > 0 && (
  <div className="ai-anomaly-banner bg-yellow-950/40 border border-yellow-500/30 rounded p-3 mb-4">
    <span className="text-yellow-400 text-xs font-semibold">⚠ AI DETECTED ANOMALIES</span>
    {aiAnomalies.map(a => (
      <div key={a.id} className="text-xs text-zinc-300 mt-1">
        {a.description} — <button onClick={() => selectEntry(a.entryId)}
          className="text-yellow-400 underline">View</button>
      </div>
    ))}
  </div>
)}
```

Mock anomalies — flag entries where:
- Same user has 3+ denied actions in 10 minutes
- `identity.access_terminated` followed by `auth.login` from same user within 1 hour
- `case.create` denied for Level C (known clearance violation)

### 3. Timeline View (toggle from table)

Add view toggle: `Table | Timeline`

Timeline view = vertical chronological feed:
```tsx
<AuditTimeline entries={filteredEntries}>
  {/* Each entry: coloured dot (green=success, red=denied), timestamp, actor badge, action, target */}
  {/* Group by hour */}
  {/* Expand on click → shows full detail inline */}
</AuditTimeline>
```

### 4. Export All Logs

Add `Export All` button next to filters:
```tsx
<button onClick={() => exportAllAuditLogs('csv')} className="btn-secondary text-xs">
  ↓ Export CSV
</button>
```

Downloads mock CSV of all 19 entries.

### 5. Flag for Review (in detail drawer)

Below Export JSON button:
```tsx
{hasMinimumRole('B') && (
  <button onClick={() => flagEntry(entry.id)}
    className={`w-full py-2 rounded text-sm mt-2 ${
      flagged ? 'bg-yellow-900/40 text-yellow-400 border border-yellow-500/40'
               : 'border border-zinc-700 text-zinc-400 hover:text-yellow-400'
    }`}>
    {flagged ? '⚑ Flagged for Review' : '⚐ Flag for Review'}
  </button>
)}
```

Flagged entries get a yellow indicator in the table row.

### 6. AI Violation Summary

Add below the anomaly banner — a one-line AI summary of the current log period:
```ts
const prompt = `Review these audit log entries and identify compliance violations or suspicious patterns:
${recentEntries.slice(0, 10).map(e => `${e.actor} (${e.role}): ${e.action} on ${e.target} = ${e.result}`).join('\n')}
Summarise in 2 sentences.`;
```

### 7. MockToggle
Add to Audit Log page header.

---

## ACCEPTANCE CRITERIA
- [ ] MockToggle on Audit Log page
- [ ] Export JSON button downloads `audit-entry-{id}.json`
- [ ] AI Anomaly banner shows flagged entries
- [ ] Timeline view toggle works with chronological display
- [ ] Export All CSV downloads mock CSV
- [ ] Flag for Review button toggles per entry with yellow indicator in table
- [ ] AI Violation Summary generated via llmService
- [ ] No TypeScript errors

---
**P2-013 COMPLETE → Proceed to P2-014 Settings**

---
---

# THREATSAGE PHASE 2 — SPRINT P2-014: SETTINGS
**Status:** COMPLETE
**Priority:** CRITICAL — All buttons are currently non-functional
**Rules:** Frontend only. All changes persist to localStorage. No real API calls.

---

## WHAT ALREADY EXISTS (visual only — nothing functional)
**Profile section:** Avatar (AK initials), Display Name, Email Address, Avatar — with Change / Update / Upload Photo buttons (not working)
**Security section:** Change Password, Multi-Factor Authentication (TOTP enabled), Active Sessions (1), API Keys (2 active), Session Token — with buttons (not working)
**Platform section:** Dark Mode toggle (not working), Critical alert notifications toggle (not working), Report ready notifications toggle (not working), Language — English (UK) with Change button
**User Management section:** Invite Users, Manage Roles, Bulk Actions — buttons (not working)
**System Configuration section:** Alert Thresholds (Critical: 90%, High: 75%), Integration Settings, Log Retention (90 days) — buttons (not working)
**Audit Settings section:** Export Audit Logs, Retention Policy, Compliance Mode — buttons (not working)
**Backup & Recovery section:** Manual Backup (last 2h ago), Restore Point (3 available), Export Platform Data — buttons (not working)
**Danger Zone section:** Reset Platform, Purge All Data — buttons (not working)

---

## WIRE EVERY BUTTON

### Profile Section

**Change (Display Name):**
```tsx
onClick={() => {
  const newName = window.prompt('Enter new display name:', user.name);
  if (newName) {
    updateCurrentUser({ name: newName });
    localStorage.setItem('ts_display_name', newName);
    toast.success('Display name updated.');
  }
}}
```

**Update (Email):**
```tsx
onClick={() => openModal('updateEmail')}
// Modal: current email shown, new email input, confirm button
// On confirm → update mock user email, toast success
```

**Upload Photo:**
```tsx
onClick={() => {
  // File input trigger — accept image/*
  // On select → convert to base64, store in localStorage as ts_avatar
  // Update avatar display (show initials if no photo, photo if set)
  toast.success('Avatar updated.');
}}
```

### Security Section

**Change Password:**
```tsx
onClick={() => openModal('changePassword')}
// Modal: Current Password, New Password, Confirm Password
// Validation: min 8 chars, must match
// On confirm → toast success "Password updated. Re-authentication required."
// Update ts_last_password_change in localStorage
```

**Manage MFA:**
```tsx
onClick={() => openModal('manageMFA')}
// Modal: shows TOTP status (enabled)
// Toggle to disable → confirm dialog
// If disabled → show mock QR code placeholder to re-enable
```

**View Sessions:**
```tsx
onClick={() => openModal('viewSessions')}
// Modal: table of active sessions
// Columns: Device, IP, Location, Started, Last Active, [Revoke] button
// Mock: 1 active session — current browser
// Revoke → removes session from list, toast "Session revoked"
```

**Manage Keys:**
```tsx
onClick={() => openModal('manageAPIKeys')}
// Modal: list of 2 mock API keys (masked: ts_key_****abcd)
// Each: name, created date, last used, [Revoke] button
// [+ Generate New Key] button → creates new mock key, shows once then masks
```

### Platform Section

**Dark Mode Toggle:**
```tsx
// Wire existing toggle to ts_theme in localStorage
// ON → document.documentElement.classList.add('dark') (already working?)
// Ensure toggle reads from ts_theme on mount
// Sync with existing theme system
```

**Critical alert notifications toggle:**
```tsx
onChange={(val) => {
  localStorage.setItem('ts_notif_critical', String(val));
  toast.success(val ? 'Critical notifications enabled.' : 'Disabled.');
}}
```

**Report ready notifications toggle:**
```tsx
onChange={(val) => {
  localStorage.setItem('ts_notif_reports', String(val));
}}
```

**Language Change:**
```tsx
onClick={() => openModal('changeLanguage')}
// Modal: dropdown with English (UK), English (US), Hindi (coming soon - disabled)
// On select → store in localStorage as ts_language, toast success
```

### User Management Section (Level A only)

**Invite Users:**
```tsx
onClick={() => openModal('inviteUser')}
// Modal: Email input, Role/Clearance dropdown, Department, Personalised message textarea
// On send → toast "Invitation sent to {email}"
// Audit: identity.user_invited
```

**Manage Roles:**
```tsx
onClick={() => navigate('/identity')}
// Navigate to Identity & Access page (that's where role management lives)
```

**Bulk Actions:**
```tsx
onClick={() => openModal('bulkActions')}
// Modal: Select users (checkboxes), Action dropdown: Suspend All / Export / Generate Audit Report
// On confirm → apply to all selected users in mock state
```

### System Configuration Section (Level A only)

**Alert Thresholds — Edit:**
```tsx
onClick={() => openModal('alertThresholds')}
// Modal: Critical threshold slider (default 90%), High threshold slider (default 75%)
// On save → store in localStorage as ts_alert_thresholds
// Update displayed values in settings
```

**Integration Settings — Configure:**
```tsx
onClick={() => openModal('integrationSettings')}
// Modal: list of integrations with toggle per tool
// Tools: Wazuh (ON), Suricata (ON), Zeek (ON), MISP (OFF), TheHive (ON), Kafka (ON)
// Each: ON/OFF toggle, endpoint URL input (disabled in mock), connection status badge
// On save → store in localStorage as ts_integrations
```

### ⭐ LLM CONFIGURATION — ADD NEW SECTION

Add a new section called "AI Configuration" between System Configuration and Audit Settings:

```tsx
<SettingsSection title="AI Configuration" icon={<BrainIcon />}>
  <SettingsRow label="Primary LLM Provider" description="Default AI engine for analysis">
    <select value={llmConfig.provider} onChange={e => updateLLM({ provider: e.target.value })}>
      <option value="local_llama">Local Llama (Ollama) — Primary</option>
      <option value="openai">OpenAI</option>
      <option value="anthropic">Anthropic Claude</option>
      <option value="mistral">Mistral</option>
      <option value="groq">Groq</option>
      <option value="gemini">Google Gemini</option>
    </select>
  </SettingsRow>

  <SettingsRow label="API Key" description="Required for cloud providers — not needed for Ollama">
    <input
      type="password"
      value={llmConfig.apiKey || ''}
      onChange={e => updateLLM({ apiKey: e.target.value })}
      placeholder="sk-... or claude-key..."
      className="bg-zinc-800 border border-zinc-700 rounded px-3 py-1.5 text-sm w-64"
    />
  </SettingsRow>

  <SettingsRow label="Local Endpoint" description="Ollama endpoint (default: http://localhost:11434)">
    <input
      type="text"
      value={llmConfig.endpoint || 'http://localhost:11434/api/generate'}
      onChange={e => updateLLM({ endpoint: e.target.value })}
      className="bg-zinc-800 border border-zinc-700 rounded px-3 py-1.5 text-sm w-64"
    />
  </SettingsRow>

  <SettingsRow label="Model" description="Model name for selected provider">
    <input
      type="text"
      value={llmConfig.model || 'llama3.2'}
      onChange={e => updateLLM({ model: e.target.value })}
      placeholder="llama3.2 / gpt-4o-mini / claude-haiku..."
      className="bg-zinc-800 border border-zinc-700 rounded px-3 py-1.5 text-sm w-64"
    />
  </SettingsRow>

  <SettingsRow>
    <button onClick={testLLMConnection} className="btn-primary text-sm">
      Test Connection
    </button>
    <span className={`text-xs ml-3 ${llmTestResult === 'success' ? 'text-green-400' : 'text-red-400'}`}>
      {llmTestResult === 'success' ? '● Connected' : llmTestResult === 'error' ? '● Failed' : ''}
    </span>
  </SettingsRow>
</SettingsSection>
```

`updateLLM` → calls `llmService.setConfig()` and persists to `ts_llm_config` in localStorage.

`testLLMConnection` → calls `llmService.generate('ping')` with 5s timeout. Shows Connected or Failed.

### Audit Settings Section (Level A only)

**Export Audit Logs:**
```tsx
onClick={() => {
  const format = 'csv'; // or show format picker
  const blob = new Blob([mockAuditCSV], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `threatsage-audit-${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  toast.success('Audit log exported.');
}}
```

**Retention Policy — Edit:**
```tsx
onClick={() => openModal('retentionPolicy')}
// Modal: slider for days (30 / 60 / 90 / 180 / 365)
// On save → update displayed "90 days" text
```

**Compliance Mode — Configure:**
```tsx
onClick={() => openModal('complianceMode')}
// Modal: checkboxes for GDPR, ISO 27001, SOC 2, HIPAA
// On save → update displayed compliance text
```

### Backup & Recovery Section (Level A only)

**Backup Now:**
```tsx
onClick={async () => {
  toast.loading('Creating backup...');
  await new Promise(r => setTimeout(r, 2000));
  toast.dismiss();
  toast.success('Backup created. 4 restore points available.');
  // Update "Last backup: just now" text
}}
```

**Restore:**
```tsx
onClick={() => openModal('restorePoint')}
// Modal: list of 3 mock restore points with timestamps
// Select one → confirm → mock 2s restore → toast "Platform restored to {date}"
```

**Export Platform Data:**
```tsx
onClick={async () => {
  toast.loading('Preparing encrypted archive...');
  await new Promise(r => setTimeout(r, 2500));
  toast.dismiss();
  toast.success('Export ready: threatsage-data-export.enc');
}}
```

### Danger Zone Section (Level A only — double confirm required)

**Reset Platform:**
```tsx
onClick={async () => {
  const first = await showConfirmDialog({
    title: '⚠ Reset Platform',
    message: 'This will wipe all configuration and return to defaults. This cannot be undone.',
    confirmLabel: 'I understand, proceed',
    variant: 'destructive',
  });
  if (!first) return;

  const second = await showConfirmDialog({
    title: 'Final Confirmation',
    message: 'Type "RESET" to confirm platform reset.',
    confirmLabel: 'Reset Platform',
    variant: 'destructive',
  });
  if (!second) return;

  // Clear all localStorage ts_ keys except ts_jwt
  Object.keys(localStorage)
    .filter(k => k.startsWith('ts_') && k !== 'ts_jwt')
    .forEach(k => localStorage.removeItem(k));

  toast.success('Platform reset complete. Refreshing...');
  setTimeout(() => window.location.reload(), 2000);
}}
```

**Purge All Data:**
```tsx
onClick={async () => {
  const confirmed = await showConfirmDialog({
    title: '⚠ Purge All Data',
    message: 'Permanently delete all logs, alerts, incidents, and cases. This CANNOT be undone.',
    confirmLabel: 'Purge Everything',
    variant: 'destructive',
  });
  if (!confirmed) return;

  // Clear all mock data from localStorage
  // Reset all page states to empty
  auditService.emit({ action: 'system.data_purge', actor: authService.getCurrentUser().id });
  toast.success('All data purged. Platform is clean.');
}}
```

### MockToggle
Add to Settings page header (near Clearance: A badge).

---

## ACCEPTANCE CRITERIA

**Profile:**
- [ ] Change Display Name → prompt → updates name in UI + localStorage
- [ ] Update Email → modal → updates email
- [ ] Upload Photo → file input → base64 avatar stored

**Security:**
- [ ] Change Password → modal with validation
- [ ] Manage MFA → modal with toggle + mock QR
- [ ] View Sessions → modal with revoke button
- [ ] Manage API Keys → modal with generate + revoke

**Platform:**
- [ ] Dark Mode toggle functional (synced with ts_theme)
- [ ] Notification toggles persist to localStorage
- [ ] Language change modal works

**AI Configuration (NEW):**
- [ ] LLM provider dropdown saves via llmService.setConfig()
- [ ] API key input saves to ts_llm_config
- [ ] Local endpoint + model inputs functional
- [ ] Test Connection calls llmService.generate() and shows result

**User Management (Level A):**
- [ ] Invite Users modal functional
- [ ] Manage Roles navigates to /identity
- [ ] Bulk Actions modal functional

**System Config (Level A):**
- [ ] Alert Thresholds modal with sliders
- [ ] Integration Settings modal with tool toggles

**Audit Settings (Level A):**
- [ ] Export Audit Logs downloads CSV
- [ ] Retention Policy modal saves
- [ ] Compliance Mode modal saves

**Backup & Recovery (Level A):**
- [ ] Backup Now shows loading → success toast
- [ ] Restore modal lists restore points
- [ ] Export Platform Data shows loading → success toast

**Danger Zone (Level A):**
- [ ] Reset Platform requires double confirmation → clears localStorage → reload
- [ ] Purge All Data requires confirmation → clears data → audit event

**General:**
- [ ] MockToggle on Settings page
- [ ] No TypeScript errors
- [ ] No console warnings

---
**P2-014 COMPLETE — ALL PHASE 2 SPRINTS DONE ✅**

---

## PHASE 2 END STATE

After all 14 sprints complete, ThreatSage will have:

✅ Every page fully operational with AI integration
✅ LLM service abstraction (Llama local primary + OpenAI/Anthropic/Mistral/Groq/Gemini)
✅ Mock toggle on every page (mock/live switch)
✅ Full operational workflows visible in UI
✅ Open source tool hooks (Wazuh/Suricata/Zeek/MISP/TheHive)
✅ All Settings buttons functional
✅ Deception + honeypot operational layer
✅ Attack map visualisations
✅ Audit trail on every action
✅ RBAC enforced throughout

**This makes ThreatSage a complete, interview-ready SOC platform prototype.**

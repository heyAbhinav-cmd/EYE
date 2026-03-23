# THREATSAGE PHASE 2 — SPRINT P2-003: INCIDENTS
**Status:** COMPLETE
**Operational Cycle:** Detect → Validate → Investigate → Contain → Eradicate → Recover → Report → Improve
**Rules:** Frontend only. Mock data. AI via llmService.

---

## WHAT ALREADY EXISTS (do not rebuild)
- Incident table: SEV, ID, TITLE, ALERTS count, STATUS, ASSIGNED TO, CREATED
- Severity filter chips + status filter
- AI Copilot drawer (same as Alerts)
- Search bar

## WHAT IS MISSING — BUILD THESE

### 1. Incident Detail Drawer (click row → right drawer)

Currently clicking a row does nothing. Build a detail drawer:

```tsx
// Sections inside incident detail drawer:
// Header: INC-001 · CRITICAL · INVESTIGATING
// Title: Coordinated Credential Attack — CoffeeCommerce-Web
// Description: [text]
// ASSIGNED TO: [user picker]
// LINKED ALERTS: [AL-1001, AL-1002, AL-1003 chips — clickable]
// TIMELINE: vertical event log
// RESPONSE ACTIONS: ResponseActionPanel (entity type = 'incident')
// AI INCIDENT SUMMARY: llmService.generate()
// STATUS CHANGE: dropdown (Open / Investigating / Contained / Eradicated / Recovered / Closed)
```

### 2. Incident Lifecycle Workflow Bar

```tsx
const INC_STAGES = ['Validate','Investigate','Contain','Eradicate','Recover','Report','Improve'];
<WorkflowBar stages={INC_STAGES} current={incident.stage} onStageClick={updateIncidentStage} />
```

### 3. AI Incident Summary

```ts
const prompt = `You are a SOC incident commander. Summarise this incident:
Title: ${incident.title}
Severity: ${incident.severity}
Linked Alerts: ${incident.alertIds.join(', ')}
Status: ${incident.status}
Provide: root cause hypothesis, containment priority, recovery steps in 4 sentences.`;

const summary = await llmService.generate(prompt);
```

### 4. War Room Quick Launch

In incident detail footer:
```tsx
<button onClick={() => launchWarRoom(incident.id)}
  className="war-room-btn w-full py-2 bg-red-950/40 border border-red-500/40 text-red-400 rounded">
  🔴 Launch War Room — {incident.id}
</button>
```

`launchWarRoom` → creates a Collaboration team named `{INC-ID} War Room`, navigates to `/collaboration`.

### 5. Create Incident Modal (from + button)

Fields: Title, Description, Severity, Linked Alerts (multi-select), Assigned To, Priority.

### 6. MockToggle
Add to Incidents page header.

---

## ACCEPTANCE CRITERIA
- [ ] MockToggle on Incidents page
- [ ] Clicking incident row opens detail drawer
- [ ] Drawer shows: linked alerts, timeline, response panel, AI summary, status dropdown
- [ ] Workflow stage bar visible and interactive
- [ ] AI Incident Summary generated via llmService
- [ ] War Room button creates team and navigates to Collaboration
- [ ] Create Incident modal functional with all fields
- [ ] No TypeScript errors

---
**P2-003 COMPLETE → Proceed to P2-004 Cases**

---
---

# THREATSAGE PHASE 2 — SPRINT P2-004: CASES
**Status:** COMPLETE
**Operational Cycle:** Open Case → Check Context → Review Evidence → Decide → Act → Document → Close/Escalate
**Rules:** Frontend only. Mock data. AI via llmService.

---

## WHAT ALREADY EXISTS (do not rebuild)
- Cases table: ID, NAME, STATUS, ASSIGNEE, INCIDENTS count, UPDATED
- Case detail right drawer: description, assignee, created/updated dates, linked incidents chips, case actions (status dropdown), updates textarea + Post Update button, update log entries

## WHAT IS MISSING — BUILD THESE

### 1. AI Case Analysis (inside detail drawer)

Add below the Linked Incidents section:

```tsx
<div className="ai-case-analysis border-t border-zinc-800 pt-4 mt-4">
  <span className="text-xs text-cyan-400 font-semibold">AI CASE ANALYSIS</span>
  <button onClick={() => runCaseAnalysis(caseItem)} className="text-xs text-zinc-500 ml-2">
    ↻ Analyse
  </button>
  <p className="text-xs text-zinc-300 mt-2 leading-relaxed">{aiAnalysis}</p>
</div>
```

```ts
const prompt = `Analyse this SOC case:
Name: ${caseItem.name}
Status: ${caseItem.status}
Linked Incidents: ${caseItem.incidentIds.join(', ')}
Updates: ${caseItem.updates.map(u => u.text).join('; ')}
Provide: investigation direction, evidence gaps, recommended next action.`;
```

### 2. Evidence Attachments Section

Below AI analysis:
```tsx
<EvidencePanel caseId={caseItem.id}>
  {/* List of mock attached files: PCAP, screenshots, logs */}
  {/* + Attach Evidence button → file input mock */}
  {/* Each file: filename, type badge, uploaded by, timestamp */}
</EvidencePanel>
```

Mock evidence files:
```ts
const MOCK_EVIDENCE = [
  { id: 'EV-001', name: 'network-capture.pcap', type: 'PCAP', size: '2.4MB' },
  { id: 'EV-002', name: 'mimikatz-screenshot.png', type: 'IMAGE', size: '340KB' },
  { id: 'EV-003', name: 'wazuh-agent-log.txt', type: 'LOG', size: '12KB' },
];
```

### 3. Case Decision Panel

```tsx
// At bottom of detail drawer
<div className="case-decision-panel border-t border-zinc-800 pt-4 mt-4">
  <span className="text-xs text-zinc-500 font-semibold">CASE DECISION</span>
  <div className="flex gap-2 mt-2">
    {hasMinimumRole('C') && (
      <button onClick={() => closeCase(caseItem.id)} className="btn-secondary text-xs">
        ✓ Close Case
      </button>
    )}
    {hasMinimumRole('D') && (
      <button onClick={() => escalateCase(caseItem.id)} className="btn-warning text-xs">
        ↑ Escalate
      </button>
    )}
    {hasMinimumRole('B') && (
      <button onClick={() => generateCaseReport(caseItem)} className="btn-primary text-xs">
        📋 Generate Report
      </button>
    )}
  </div>
</div>
```

### 4. New Case Modal (wire + New Case button)

Currently not functional. Fields:
- Name (required)
- Description
- Linked Incidents (multi-select from mock incidents)
- Assignee (user picker)
- Priority toggle

On submit → prepend to cases list with status `Open`.

### 5. Workflow Stage Bar

```tsx
const CASE_STAGES = ['Open','Context Check','Evidence Review','Decision','Action','Documentation','Closed'];
<WorkflowBar stages={CASE_STAGES} current={caseItem.stage || 'Open'} />
```

### 6. MockToggle
Add to Cases page header.

---

## ACCEPTANCE CRITERIA
- [ ] MockToggle on Cases page
- [ ] AI Case Analysis generates via llmService on demand
- [ ] Evidence panel shows mock files with type badges
- [ ] Attach Evidence button opens file input (mock — no real upload)
- [ ] Case Decision panel with Close / Escalate / Generate Report buttons
- [ ] Close/Escalate update case status in local state
- [ ] New Case modal functional
- [ ] Workflow stage bar visible
- [ ] No TypeScript errors

---
**P2-004 COMPLETE → Proceed to P2-005 Intruder Live**

---
---

# THREATSAGE PHASE 2 — SPRINT P2-005: INTRUDER LIVE
**Status:** COMPLETE
**Operational Cycle:** Detect Intruder → Watch → Contain → Remove → Recover → Report
**Rules:** Frontend only. Mock data with simulated live refresh. AI via llmService.

---

## WHAT ALREADY EXISTS (do not rebuild)
- Live session table: SESSION ID, ENDPOINT, USER, PROCESS (coloured), ACTION, SEVERITY, TIME, STATUS + Kill button
- LIVE badge with "refreshes every 5s" subtitle
- Severity filter chips + session filter + search
- AI Copilot drawer
- Pagination (Page 1 of 2 · 19 total)
- Kill button per row (Active sessions only)
- NEW badge on recent sessions

## WHAT IS MISSING — BUILD THESE

### 1. Simulated Live Refresh

```tsx
useEffect(() => {
  if (localStorage.getItem('ts_mock_enabled') === 'false') return;

  const interval = setInterval(() => {
    // Randomly add 1 new mock session to the top of the list
    const newSession = generateMockSession();
    setSessions(prev => [newSession, ...prev].slice(0, 50));
  }, 5000);

  return () => clearInterval(interval);
}, []);
```

Mock session generator: random endpoint from `ws-001..ws-005`, random process from `[cmd.exe, powershell.exe, python3, bash, curl]`, random action.

### 2. Session Detail Drawer (click row)

Currently no detail view. Build right drawer:

```tsx
// Header: SESSION ID · SEVERITY · STATUS
// Sections:
// PROCESS TREE: parent → child process visualization
// NETWORK CONNECTIONS: table of mock connections (src IP, dst IP, port, protocol)
// FILE ACTIVITY: list of mock file reads/writes
// REGISTRY CHANGES: mock registry key modifications
// AI BEHAVIOUR ANALYSIS: llmService.generate()
// ACTIONS: Kill Process, Isolate Host, Block IP (ResponseActionPanel)
```

### 3. AI Behaviour Analysis

```ts
const prompt = `Analyse this suspicious process session:
Session: ${session.id}
Endpoint: ${session.endpoint}
User: ${session.user}
Process: ${session.process}
Action: ${session.action}
Determine: attack technique, confidence, kill chain phase, recommended action.`;
```

### 4. Attack Map Visualisation

Add a mini network graph above the session table showing active attack paths:

```tsx
<AttackMap
  sessions={activeSessions}
  // SVG-based: circles = endpoints, red lines = attack paths
  // Pulse animation on active connections
/>
```

Use SVG only — no external graph library. Draw circles for each unique endpoint, draw red/orange lines between endpoints with active lateral movement sessions.

### 5. Session Kill Confirmation + Audit

Wire Kill button properly:
```tsx
const handleKill = async (sessionId: string) => {
  const confirmed = await showConfirmDialog({
    title: 'Kill Session',
    message: `Terminate session ${sessionId}? This will immediately end the process.`,
    confirmLabel: 'Kill',
    variant: 'destructive',
  });
  if (!confirmed) return;

  setSessions(prev =>
    prev.map(s => s.id === sessionId ? { ...s, status: 'Terminated' } : s)
  );

  auditService.emit({
    action: 'response.kill_process',
    targetId: sessionId,
    actor: authService.getCurrentUser().id,
    result: 'pass',
  });

  toast.success(`Session ${sessionId} terminated.`);
};
```

### 6. MockToggle
Add to Intruder Live page header.

---

## ACCEPTANCE CRITERIA
- [ ] MockToggle on Intruder Live page
- [ ] New mock session appended every 5s (mock mode only)
- [ ] Clicking row opens session detail drawer
- [ ] Process tree shown in drawer (3-level mock tree)
- [ ] Network connections table in drawer
- [ ] AI Behaviour Analysis generated via llmService
- [ ] ResponseActionPanel wired in session detail
- [ ] SVG attack map shows endpoints and active connections
- [ ] Kill button shows confirm dialog before firing
- [ ] Kill updates row to Terminated + emits audit event
- [ ] No TypeScript errors

---
**P2-005 COMPLETE → Proceed to P2-006 Threat Intel**

---
---

# THREATSAGE PHASE 2 — SPRINT P2-006: THREAT INTEL
**Status:** COMPLETE
**Operational Cycle:** Receive Intel → Validate → Enrich → Update Detection → Threat Hunt → Prevent → Monitor
**Rules:** Frontend only. Mock data. AI via llmService.

---

## WHAT ALREADY EXISTS (do not rebuild)
- IOC table: INDICATOR, TYPE badge, CONFIDENCE%, TAGS (chips), SOURCE, LAST SEEN
- Type filter chips: All / IP / Domain / Hash / CVE / URL
- Search bar
- IOC detail right drawer: type, status, location, deployed date, description, trigger history entries
- Add Intel button (+ Add Intel)

## WHAT IS MISSING — BUILD THESE

### 1. AI IOC Enrichment (inside IOC detail drawer)

After the description section:
```tsx
<div className="ai-enrichment border-t border-zinc-800 pt-4 mt-4">
  <div className="flex items-center justify-between mb-2">
    <span className="text-xs text-cyan-400 font-semibold">AI ENRICHMENT</span>
    <button onClick={() => enrichIOC(ioc)} className="text-xs text-zinc-500">↻ Enrich</button>
  </div>
  <div className="grid grid-cols-2 gap-2 text-xs">
    <div><span className="text-zinc-500">Threat Actor</span>
         <span className="text-red-400 ml-2">APT29</span></div>
    <div><span className="text-zinc-500">Campaign</span>
         <span className="text-zinc-300 ml-2">SolarWinds-like</span></div>
    <div><span className="text-zinc-500">First Seen</span>
         <span className="text-zinc-300 ml-2">Global: 2024-01</span></div>
    <div><span className="text-zinc-500">Malware Family</span>
         <span className="text-orange-400 ml-2">Cobalt Strike</span></div>
  </div>
</div>
```

```ts
const enrichIOC = async (ioc: IOC) => {
  const prompt = `Enrich this threat indicator:
  Type: ${ioc.type}, Value: ${ioc.value}
  Confidence: ${ioc.confidence}%, Source: ${ioc.source}
  Provide: threat actor, campaign name, malware family, global first seen, recommended action.
  Respond in JSON only.`;
  const result = await llmService.generate(prompt);
  return JSON.parse(result);
};
```

### 2. Threat Hunt Button (per IOC)

In IOC detail drawer footer:
```tsx
{hasMinimumRole('C') && (
  <button onClick={() => launchThreatHunt(ioc)}
    className="w-full py-2 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/10 rounded text-sm">
    🔍 Hunt This Indicator
  </button>
)}
```

`launchThreatHunt` → opens a side panel showing mock hunt results: "Found 3 matching events in Wazuh · 1 match in Suricata".

### 3. CVE Detail Expansion (for CVE type IOCs)

When IOC type = CVE, show extra section in drawer:
```tsx
<CVEDetailPanel cve={ioc.value}>
  {/* CVSS Score, Affected Products, Patch Status, Exploit Available badge */}
  {/* Mock data: CVE-2024-3400 = CVSS 10.0, PAN-OS, Patch: Available, Exploit: YES */}
</CVEDetailPanel>
```

### 4. IOC Expiry Visual in Table

Rows where `expiresAt < now + 24h`:
- Yellow `EXPIRING` badge in TYPE column
Rows where `expiresAt < now`:
- Greyed row + `EXPIRED` badge
- Row opacity: 50%

### 5. Bulk Export IOCs

Add `Export IOCs` button top-right (next to Add Intel):
```tsx
<button onClick={() => exportIOCs('csv')} className="btn-secondary text-xs">
  ↓ Export CSV
</button>
```

Downloads mock CSV of current filtered IOC list.

### 6. AI Threat Hunting Summary

New panel below the IOC table:
```tsx
<AIThreatHuntPanel>
  {/* "Based on current IOCs, AI recommends hunting for:" */}
  {/* Bullet list of 3 mock hunt recommendations */}
  {/* Regenerate button */}
</AIThreatHuntPanel>
```

### 7. MockToggle
Add to Threat Intel page header.

---

## ACCEPTANCE CRITERIA
- [ ] MockToggle on Threat Intel page
- [ ] AI Enrichment panel in IOC detail drawer
- [ ] Enrich button calls llmService and shows threat actor, campaign, malware family
- [ ] Hunt This Indicator button opens hunt results panel
- [ ] CVE IOCs show CVSS score, affected products, patch status
- [ ] Table rows show EXPIRING/EXPIRED badges per expiry date
- [ ] Expired rows are greyed at 50% opacity
- [ ] Export CSV button downloads mock CSV
- [ ] AI Threat Hunt panel below table with 3 recommendations
- [ ] No TypeScript errors

---
**P2-006 COMPLETE → Proceed to P2-007 Assets**

# THREATSAGE PHASE 2 — SPRINT P2-002: ALERTS
**Status:** PENDING
**Operational Cycle:** Alert → Triage → Investigate → Contain → Remediate → Report
**Rules:** Frontend only. Mock data. AI via llmService.

---

## WHAT ALREADY EXISTS (do not rebuild)
- Alert table: SEV, ID, TITLE, SOURCE, ASSET, STATUS, CONF%, TIME
- Severity filter chips: All / Critical / High / Medium / Low / Info
- Status filter + Source filter dropdowns
- Alert detail right drawer: description, source, asset, timestamp, confidence, incident link, tags, MITRE ATT&CK, UPDATE STATUS dropdown
- Create Alert modal: title, description, severity, category, source system, assign to, related IOCs, attach evidence
- AI Copilot drawer: Threat Analysis paragraph, Suggested Response steps, MITRE ATT&CK tags
- Search bar
- Pagination (Page 1 of 2 · 20 total)

---

## OPERATIONAL WORKFLOW BAR

Add a visible workflow stage tracker to the alert detail drawer header:

```tsx
// Shown inside alert detail drawer, below the alert title
const TRIAGE_STAGES = ['Triage', 'Investigate', 'Contain', 'Remediate', 'Report'];

<WorkflowBar stages={TRIAGE_STAGES} current={alert.triageStage || 'Triage'}
  onStageClick={(stage) => updateAlertStage(alert.id, stage)} />
```

Stage pill style: completed = cyan filled, current = cyan outline pulse, pending = zinc.

---

## NEW ADDITIONS

### 1. AI Triage Panel (inside alert detail drawer)

Below the existing MITRE ATT&CK section, add:

```tsx
<div className="ai-triage-section mt-4 border-t border-zinc-800 pt-4">
  <div className="flex items-center gap-2 mb-2">
    <span className="text-cyan-400 text-xs font-semibold">AI TRIAGE ASSESSMENT</span>
    <span className="text-xs text-zinc-500">{llmService.getConfig().provider}</span>
  </div>

  {/* AI-generated fields */}
  <div className="grid grid-cols-2 gap-2 text-xs">
    <div>
      <span className="text-zinc-500">Verdict</span>
      <span className="text-red-400 ml-2 font-semibold">TRUE POSITIVE</span>
    </div>
    <div>
      <span className="text-zinc-500">Urgency</span>
      <span className="text-orange-400 ml-2">IMMEDIATE</span>
    </div>
    <div>
      <span className="text-zinc-500">Kill Chain</span>
      <span className="text-zinc-300 ml-2">Credential Access</span>
    </div>
    <div>
      <span className="text-zinc-500">Blast Radius</span>
      <span className="text-yellow-400 ml-2">MEDIUM</span>
    </div>
  </div>

  <button onClick={() => runAITriage(alert)}
    className="mt-3 text-xs text-cyan-400 hover:text-cyan-300 underline">
    ↻ Re-analyse with AI
  </button>
</div>
```

### AI triage prompt:
```ts
const runAITriage = async (alert: Alert) => {
  const prompt = `Analyse this security alert and respond in JSON:
  Alert: ${alert.title}
  Source: ${alert.source}
  Asset: ${alert.asset}
  Confidence: ${alert.confidence}%
  MITRE: ${alert.mitreTags.join(', ')}

  Return: { verdict, urgency, killChainPhase, blastRadius, recommendedAction }`;

  const result = await llmService.generate(prompt, 'You are a SOC triage AI. Respond in JSON only.');
  return JSON.parse(result);
};
```

### 2. Response Action Panel (inside alert detail drawer)

Below AI Triage, add the response panel from Sprint 2:

```tsx
<ResponseActionPanel
  entity={{
    id: alert.id,
    type: 'alert',
    sourceIP: alert.sourceIP,
    hostname: alert.asset,
    pid: alert.pid,
  }}
  onAction={(action, target) => {
    auditService.emit({ action: `response.${action}`, targetId: alert.id, result: 'pass' });
  }}
/>
```

### 3. Similar Alerts AI Clustering

Below the response panel, show AI-clustered similar alerts:

```tsx
<div className="similar-alerts mt-4 border-t border-zinc-800 pt-4">
  <span className="text-xs text-zinc-500 font-semibold">AI — SIMILAR ALERTS</span>
  {mockSimilarAlerts.map(a => (
    <div key={a.id} className="flex items-center gap-2 mt-2 cursor-pointer hover:bg-zinc-800 p-2 rounded"
      onClick={() => selectAlert(a)}>
      <SeverityBadge severity={a.severity} />
      <span className="text-xs text-zinc-300">{a.title}</span>
      <span className="text-xs text-zinc-500 ml-auto">{a.similarity}% match</span>
    </div>
  ))}
</div>
```

Mock similar alerts: pull 2–3 alerts from same source or same MITRE tag.

### 4. Escalate to Incident button

In the alert detail drawer footer:
```tsx
{hasMinimumRole('D') && (
  <button onClick={() => escalateToIncident(alert)}
    className="w-full mt-4 py-2 border border-orange-500/40 text-orange-400 
               hover:bg-orange-500/10 rounded text-sm transition">
    ↑ Escalate to Incident
  </button>
)}
```

`escalateToIncident` → creates a new mock incident linked to this alert, navigates to `/incidents`.

### 5. Bulk Actions toolbar

When 2+ alerts selected via checkbox, show floating action bar:
```tsx
<BulkActionBar
  count={selectedAlerts.length}
  actions={[
    { label: 'Mark Resolved', action: 'resolve', minRole: 'D' },
    { label: 'Escalate All',  action: 'escalate', minRole: 'C' },
    { label: 'Assign to Me',  action: 'assign',   minRole: 'E' },
    { label: 'Export',        action: 'export',   minRole: 'E' },
  ]}
/>
```

---

## TOOL INTEGRATION HOOKS

| Column | Source Tag |
|--------|-----------|
| SOURCE: Suricata | IDS badge — links to Suricata mock rule |
| SOURCE: Wazuh | EDR badge — links to Wazuh agent mock log |
| SOURCE: Zeek | IDS badge — links to Zeek connection mock log |
| SOURCE: Decoy | DECOY badge — links to Deception page filtered |

Clicking source badge opens a mini modal: "View raw event from [source]" with mock log text.

---

## ACCEPTANCE CRITERIA

- [ ] MockToggle visible on Alerts page
- [ ] Workflow stage bar shown in alert detail drawer
- [ ] Stage updates on click and persists in mock alert state
- [ ] AI Triage panel shows verdict, urgency, kill chain, blast radius
- [ ] Re-analyse button triggers llmService.generate() with loading state
- [ ] ResponseActionPanel wired into alert detail drawer
- [ ] Similar Alerts section shows 2–3 AI-clustered mock alerts
- [ ] Escalate to Incident button visible for D+ clearance
- [ ] Escalation creates mock incident and navigates to /incidents
- [ ] Checkbox selection on rows enables BulkActionBar
- [ ] Source badges open raw event mini-modal
- [ ] No TypeScript errors
- [ ] No console warnings

---
**P2-002 COMPLETE → Proceed to P2-003 Incidents**

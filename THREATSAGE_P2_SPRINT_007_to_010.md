# THREATSAGE PHASE 2 — SPRINT P2-007: ASSETS
**Status:** COMPLETE
**Operational Cycle:** Logs → Processes → Network → Files → Users → Security Status → Report
**Rules:** Frontend only. Mock data. AI via llmService.

---

## WHAT ALREADY EXISTS (do not rebuild)
- Asset table: ASSET ID, NAME, ASSET TYPE badge, STATUS (Online/Degraded), CPU%, MEMORY%, NETWORK, RISK LEVEL, ALERTS count
- Summary bar: TOTAL / ONLINE / DEGRADED / HIGH RISK
- Host Resource Utilisation — Last 24H (multi-line area chart, AUTH-01/DB-01/WEB-01)
- Network Behaviour — Inbound vs Outbound (area chart with hover tooltip)
- Memory Pressure — Last 30 Days (bar chart per host, colour-coded Healthy/Degraded/Critical)
- All types filter + All statuses filter
- Search bar

## WHAT IS MISSING — BUILD THESE

### 1. Asset Detail Drawer (click row)

Currently no detail view. Build right drawer (400px):

```tsx
// Header: ASSET-ID · TYPE BADGE · STATUS DOT
// Tabs: Overview | Processes | Network | Files | Security | Report

// OVERVIEW TAB:
// - Asset metadata: name, IP, OS, last scan
// - Current metrics: CPU, Memory, Network (mini gauges)
// - Recent alerts linked to this asset (last 5)
// - AI Security Summary

// PROCESSES TAB:
// - Table: PID, Process Name, CPU%, Memory%, User, Status
// - Flag suspicious processes with red indicator
// - Kill Process button (Level B+)

// NETWORK TAB:
// - Active connections table: src:port → dst:port, protocol, bytes
// - Flag outbound to known bad IPs (from Threat Intel mock)

// FILES TAB:
// - Recent file modifications: path, action (create/modify/delete), user, timestamp
// - Flag critical paths: /etc/passwd, /etc/cron.d, registry keys

// SECURITY TAB:
// - Compliance status: GDPR, ISO27001 (mock pass/fail)
// - Last vulnerability scan date
// - Open CVEs count
// - Patch status: up to date / pending / critical

// REPORT TAB:
// - Generate Asset Security Report button
```

### 2. AI Security Summary (in Overview tab)

```ts
const prompt = `Analyse this asset's security posture:
Asset: ${asset.name} (${asset.type})
Status: ${asset.status}
CPU: ${asset.cpu}%, Memory: ${asset.memory}%
Risk Level: ${asset.riskLevel}
Active Alerts: ${asset.alertCount}
Provide: risk summary, top vulnerability, recommended action in 3 sentences.`;
```

### 3. Asset Risk Heatmap

Add a visual grid above the table showing all assets as coloured cells:
```tsx
<AssetRiskHeatmap assets={assets}>
  {/* Grid of coloured squares: green=normal, yellow=med, orange=high, red=critical */}
  {/* Hover shows asset name + risk level */}
  {/* Click navigates to asset row */}
</AssetRiskHeatmap>
```

### 4. Scan Now Button (per asset row)

```tsx
<button onClick={() => mockScan(asset.id)} className="text-xs text-cyan-400 hover:underline">
  Scan
</button>
```

`mockScan` → shows loading spinner for 2s, then toast: "Scan complete — 2 new findings on {asset.name}".

### 5. MockToggle
Add to Assets page header.

---

## ACCEPTANCE CRITERIA
- [ ] MockToggle on Assets page
- [ ] Clicking asset row opens 5-tab detail drawer
- [ ] Process table in Processes tab with Kill button (Level B+)
- [ ] Network connections table in Network tab, bad IPs flagged
- [ ] File activity in Files tab with critical path flags
- [ ] Compliance/patch status in Security tab
- [ ] AI Security Summary generated via llmService
- [ ] Asset risk heatmap visual above table
- [ ] Scan Now button with mock 2s scan flow
- [ ] No TypeScript errors

---
**P2-007 COMPLETE → Proceed to P2-008 Deception**

---
---

# THREATSAGE PHASE 2 — SPRINT P2-008: DECEPTION
**Status:** COMPLETE
**Operational Cycle:** Deploy Decoy → Plant Lures → Monitor Interaction → Detect Attacker → Observe Behaviour → Contain → Improve Defences
**Rules:** Frontend only. Mock data. AI via llmService.

---

## WHAT ALREADY EXISTS (do not rebuild)
- Trap table: NAME, TYPE (Canary Token/Honeypot/Honey Share), STATUS (Triggered/Active/Disabled), LOCATION, TRIGGERS count, DEPLOYED date
- Summary: TRIGGERED / ACTIVE / TOTAL TRIGGERS counts
- Trap detail right drawer: type, status, location, deployed date, description, trigger history entries (timestamp, IP, description)
- Deploy Deception Asset modal: Name, Location, Description, Type dropdown (Honeypot/Canary Token/Honey Share)
- Deploy button top-right

## WHAT IS MISSING — BUILD THESE

### 1. AI Attacker Profiling (inside trigger history)

Below the existing trigger history in the detail drawer:
```tsx
<div className="ai-attacker-profile border-t border-zinc-800 pt-4 mt-4">
  <span className="text-xs text-cyan-400 font-semibold">AI ATTACKER PROFILE</span>
  <button onClick={() => profileAttacker(trap)} className="text-xs text-zinc-500 ml-2">
    ↻ Profile
  </button>
  <div className="mt-2 text-xs space-y-1">
    <div><span className="text-zinc-500">IP Reputation:</span>
         <span className="text-red-400 ml-2">Known Threat Actor</span></div>
    <div><span className="text-zinc-500">TTPs:</span>
         <span className="text-zinc-300 ml-2">T1078 · T1110 · T1003</span></div>
    <div><span className="text-zinc-500">Attribution:</span>
         <span className="text-orange-400 ml-2">APT Cluster — High Confidence</span></div>
    <div><span className="text-zinc-500">Likely Goal:</span>
         <span className="text-zinc-300 ml-2">Credential theft + lateral movement</span></div>
  </div>
</div>
```

```ts
const profileAttacker = async (trap: Trap) => {
  const prompt = `An attacker triggered a deception asset:
  Trap: ${trap.name} (${trap.type})
  Trigger IPs: ${trap.triggers.map(t => t.ip).join(', ')}
  Actions: ${trap.triggers.map(t => t.description).join('; ')}
  Profile: IP reputation, TTPs used, threat actor attribution, likely objective.`;
  return await llmService.generate(prompt);
};
```

### 2. Contain Attacker Button

In trap detail drawer, when status is Triggered:
```tsx
{trap.status === 'Triggered' && hasMinimumRole('C') && (
  <button onClick={() => containAttacker(trap)}
    className="w-full py-2 border border-red-500/40 text-red-400 hover:bg-red-500/10 rounded text-sm mt-4">
    🔒 Contain Attacker — Block {trap.lastTriggerIP}
  </button>
)}
```

`containAttacker` → adds IP to mock block list, emits audit event `deception.attacker_contained`, shows toast.

### 3. Deception Map Visualisation

Add above the table — a simplified network topology showing:
- Real assets (solid circles)
- Decoys/honeypots (dashed circles, different colour)
- When triggered: red pulse animation on that decoy

```tsx
<DeceptionMap
  realAssets={mockRealAssets}
  decoys={traps.filter(t => t.type === 'Honeypot')}
  triggeredIds={traps.filter(t => t.status === 'Triggered').map(t => t.id)}
/>
```

SVG only — no external library.

### 4. Improve Defences AI Panel

Below the trap table:
```tsx
<AIDefenceRecommendations>
  {/* "Based on recent trigger patterns, AI recommends:" */}
  {/* 1. Deploy honeypot on DB subnet (10.0.2.x) */}
  {/* 2. Add canary credential in /etc/cron.d */}
  {/* 3. Plant fake VPN config on ws-003 */}
  {/* [Deploy Recommended] button for each */}
</AIDefenceRecommendations>
```

### 5. Disable/Enable Trap Toggle (per row)

Replace "Disabled" status with toggle button:
```tsx
<button onClick={() => toggleTrap(trap.id)}
  className={trap.status === 'Disabled' ? 'text-green-400' : 'text-zinc-500'}>
  {trap.status === 'Disabled' ? 'Enable' : 'Disable'}
</button>
```

### 6. MockToggle
Add to Deception page header.

---

## ACCEPTANCE CRITERIA
- [ ] MockToggle on Deception page
- [ ] AI Attacker Profiling section in trap detail drawer
- [ ] Profile button calls llmService and shows IP rep, TTPs, attribution, goal
- [ ] Contain Attacker button visible when trap is Triggered + Level C+
- [ ] Contain adds IP to mock block list + audit event
- [ ] SVG Deception Map shows real assets and decoys
- [ ] Triggered decoys show red pulse on map
- [ ] AI Defence Recommendations panel below table
- [ ] Enable/Disable toggle per trap row
- [ ] Deploy modal Type dropdown includes all 3 types
- [ ] No TypeScript errors

---
**P2-008 COMPLETE → Proceed to P2-009 Identity & Access**

---
---

# THREATSAGE PHASE 2 — SPRINT P2-009: IDENTITY & ACCESS
**Status:** COMPLETE
**Operational Cycle:** Monitor Logins → Detect Anomalies → Investigate Access → Contain Compromised Accounts → Improve Access Controls
**Rules:** Frontend only. Mock data. AI via llmService.

---

## WHAT ALREADY EXISTS (do not rebuild)
- User table: NAME, EMAIL, ROLE (clearance badge), DEPT, STATUS, MFA (checkbox icon), LAST LOGIN, Lock/Unlock button
- Summary: TOTAL / ACTIVE / LOCKED / MFA ON
- User detail right drawer: name, email, Login ID, Role, Department, Last Login
- Management Actions: Message via Teams, Change Clearance Level, Generate New Access ID, Reset to Default Password, Terminate Access (red)
- After terminate: "Access Terminated / All sessions revoked" panel with Restore Access button
- Terminate Access confirm dialog (working)
- Create User button
- All roles filter + All statuses filter
- Search bar

## WHAT IS MISSING — BUILD THESE

### 1. Fix Restore Access Button (CRITICAL — known bug)

The Restore Access button is not working. Apply the hotfix from `THREATSAGE_HOTFIX_RESTORE_ACCESS.md`.

Ensure:
- `onClick={() => handleRestoreAccess(user.id)}` is attached
- `handleRestoreAccess` uses the service adapter
- User state updates to ACTIVE after restore
- Audit event emitted

### 2. AI Login Anomaly Detection (per user)

In user detail drawer, add below Last Login:

```tsx
<div className="ai-anomaly border-t border-zinc-800 pt-3 mt-3">
  <span className="text-xs text-cyan-400 font-semibold">AI LOGIN ANALYSIS</span>
  <div className="mt-2 text-xs space-y-1">
    <div><span className="text-zinc-500">Login Pattern:</span>
         <span className="text-green-400 ml-2">Normal</span></div>
    <div><span className="text-zinc-500">Geo Anomaly:</span>
         <span className="text-zinc-400 ml-2">None detected</span></div>
    <div><span className="text-zinc-500">Off-hours Access:</span>
         <span className="text-yellow-400 ml-2">2 events this week</span></div>
    <div><span className="text-zinc-500">Risk Score:</span>
         <span className="text-green-400 ml-2">18/100 — LOW</span></div>
  </div>
</div>
```

For LOCKED/TERMINATED users, show elevated risk score in red.

### 3. Wire All Management Action Buttons

Currently buttons in the detail drawer are not connected. Wire each:

**Message via Teams:**
```tsx
onClick={() => navigate(`/collaboration?dm=${user.id}`)}
```

**Change Clearance Level:**
```tsx
onClick={() => openClearanceModal(user)}
// Modal: current level shown, dropdown to select new level
// Confirm → updates user.clearanceLevel in local state
// If promoting temporarily → opens PromotionTimer
// Audit: identity.clearance_changed
```

**Generate New Access ID:**
```tsx
onClick={async () => {
  const confirmed = await showConfirmDialog({ title: 'Generate New Access ID', ... });
  if (!confirmed) return;
  const newId = `TS-${Math.floor(Math.random() * 9000 + 1000)}`;
  updateUser(user.id, { loginId: newId });
  auditService.emit({ action: 'identity.access_id_regenerated', targetId: user.id });
  toast.success(`New Access ID: ${newId}`);
}}
```

**Reset to Default Password:**
```tsx
onClick={async () => {
  const confirmed = await showConfirmDialog({ title: 'Reset Password', variant: 'warning', ... });
  if (!confirmed) return;
  auditService.emit({ action: 'identity.password_reset', targetId: user.id });
  toast.success(`Password reset link sent to ${user.email}`);
}}
```

### 4. Create User Modal (wire + Create User button)

Fields: Display Name, Email, Role/Clearance (dropdown A-E), Department, MFA Required toggle.

On submit:
```ts
const newUser = {
  id: `user-${Date.now()}`,
  loginId: `TS-${Math.floor(Math.random() * 9000 + 1000)}`,
  name: form.name,
  email: form.email,
  clearanceLevel: form.clearance,
  department: form.department,
  status: 'Active',
  mfa: form.mfaRequired,
  lastLogin: '—',
};
setUsers(prev => [...prev, newUser]);
auditService.emit({ action: 'identity.user_created', targetId: newUser.id });
```

### 5. Promotion Timer Integration

When Change Clearance = temporary:
```tsx
<PromotionTimer
  userId={user.id}
  originalLevel={user.clearanceLevel}
  promotedLevel={selectedLevel}
  expiresAt={new Date(Date.now() + 30 * 60 * 1000)}
/>
```

### 6. MockToggle
Add to Identity & Access page header.

---

## ACCEPTANCE CRITERIA
- [ ] MockToggle on Identity page
- [ ] Restore Access button FIXED — fires handler, updates state, emits audit
- [ ] AI Login Anomaly section in user detail drawer
- [ ] Message via Teams navigates to Collaboration DM
- [ ] Change Clearance opens modal with dropdown, updates user clearance
- [ ] Temporary promotion shows PromotionTimer component
- [ ] Generate New Access ID shows confirm → updates loginId → toast
- [ ] Reset Password shows confirm → toast with email confirmation
- [ ] Create User modal wired — appends user to list
- [ ] All audit events emitted for each action
- [ ] No TypeScript errors

---
**P2-009 COMPLETE → Proceed to P2-010 Collaboration**

---
---

# THREATSAGE PHASE 2 — SPRINT P2-010: COLLABORATION
**Status:** COMPLETE
**Operational Cycle:** Coordinate → Communicate → Share Intel → Decide → Act → Document
**Rules:** Frontend only. Mock data. AI via llmService.

---

## WHAT ALREADY EXISTS (do not rebuild)
- Left panel: Teams list (SOC Operations, Incident War Room, Threat Intel, Leadership) with unread badges, Direct Messages list
- Centre panel: Chat thread with messages, INCIDENT LINKED card, MEETING SCHEDULED card with Join Google Meet button, message input
- Right panel: Team info (About, Linked Incident, Latest IOC, AI Summary, Members list)
- @mention support in messages

## WHAT IS MISSING — BUILD THESE

### 1. AI Message Summary (in right panel — enhance existing)

Wire the existing AI Summary section to llmService:
```ts
const summariseChannel = async (messages: Message[]) => {
  const prompt = `Summarise this SOC team conversation in 3 sentences. Focus on decisions made, actions taken, and open items:
  ${messages.slice(-20).map(m => `${m.author}: ${m.content}`).join('\n')}`;
  return await llmService.generate(prompt);
};
```

Add Regenerate button to AI Summary section header.

### 2. AI Message Compose Assist

In the message input, add an AI assist button:
```tsx
<button onClick={() => aiComposeAssist()} className="text-cyan-400 hover:text-cyan-300 mr-2">
  ✨
</button>
```

`aiComposeAssist` → takes current draft text, sends to LLM: "Improve this SOC communication for clarity and urgency: {draft}", replaces draft with result.

### 3. Create Team Modal (+ New Team button)

Add `+ New Team` button above the teams list:
```tsx
// Modal fields: Team Name, Linked Incident (optional), Members (multi-select), Purpose
// On submit → append to teams list, navigate to new team
```

### 4. Incident-Linked Alert Feed (in right panel)

Below Members section, add:
```tsx
<div className="linked-alerts mt-4 border-t border-zinc-800 pt-3">
  <span className="text-xs text-zinc-500 font-semibold">LINKED ALERTS</span>
  {linkedAlerts.map(a => (
    <div key={a.id} className="flex items-center gap-2 mt-2">
      <SeverityBadge severity={a.severity} />
      <span className="text-xs text-zinc-300">{a.title}</span>
    </div>
  ))}
</div>
```

Pull from mock alerts where `incidentId === team.linkedIncident`.

### 5. MockToggle
Add to Collaboration page header.

---

## ACCEPTANCE CRITERIA
- [ ] MockToggle on Collaboration page
- [ ] AI Summary wired to llmService with Regenerate button
- [ ] AI compose assist button in message input
- [ ] + New Team button opens modal with all fields
- [ ] New team appended to list on submit
- [ ] Linked Alerts section in right panel
- [ ] No TypeScript errors

---
**P2-010 COMPLETE → Proceed to P2-011 Calendar**

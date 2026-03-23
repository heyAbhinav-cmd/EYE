# THREATSAGE — MANUAL AUDIT FIX SPRINT BATCH 2
**Status:** PENDING
**Type:** Bug Fixes + UI Improvements
**Issues:** 9 issues found during manual audit
**Rules:** Frontend only. Mock data only.

---

## FIX 1 — SIDEBAR: Setup Provider Badge Styling

The org name badge (e.g. "amazon") under "by Abhinav Kadam" looks bad.
Replace it with a clean styled chip:

```tsx
// In Sidebar.tsx — replace the current org badge with:
<div className="mt-1.5 flex items-center gap-1.5">
  <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
  <span
    className="text-[10px] text-zinc-500 tracking-wide truncate max-w-[120px]"
    style={{ fontFamily: "'Agency FB', 'Arial Narrow', Arial, sans-serif" }}
  >
    {orgConfig.orgName}
  </span>
</div>
```

Rules:
- Small green dot before the name (online indicator feel)
- Same Agency FB font as the byline
- zinc-500 colour — subtle, not competing with ThreatSage name
- Max width with truncate so long names don't break layout
- Remove any border/background box — plain inline text only

---

## FIX 2 — NOTIFICATIONS: "View All" Button Not Working

Find the notification dropdown component and wire the View All button:

```tsx
// In NotificationDropdown.tsx
<button
  onClick={() => {
    onClose(); // close the dropdown
    navigate('/audit?filter=notifications');
    // If no dedicated notifications page, navigate to audit log
    // filtered by notification-type events
  }}
  className="text-xs text-cyan-400 hover:text-cyan-300"
>
  View all →
</button>
```

Also wire each notification item — clicking it should navigate to the relevant page:

```tsx
const getNotificationLink = (notification: Notification) => {
  switch (notification.type) {
    case 'ALERT':     return `/alerts?id=${notification.targetId}`;
    case 'INCIDENT':  return `/incidents?id=${notification.targetId}`;
    case 'SYSTEM':    return '/settings';
    case 'REPORT':    return '/reports';
    default:          return '/dashboard';
  }
};

// Each notification item:
<div
  onClick={() => { navigate(getNotificationLink(n)); onClose(); }}
  className="cursor-pointer hover:bg-zinc-800 p-3 rounded transition"
>
  {/* notification content */}
</div>
```

---

## FIX 3 — SETUP CONFIG: Reflect Org Name Everywhere

The org config (orgName, primaryDomain etc.) should appear throughout the platform.
Currently it only shows in the sidebar.

Add org context to these locations:

**Dashboard header:**
```tsx
// Below "Security Operations Centre" title
<p className="text-xs text-zinc-500 mt-0.5">
  {orgConfig.orgName} · {orgConfig.primaryDomain}
</p>
```

**Reports page title:**
```tsx
// Change "Threat Posture Report" to:
<h1>{orgConfig.orgName} — Threat Posture Report</h1>
```

**Alerts page subtitle:**
```tsx
// Below "Alerts" heading
<p className="text-xs text-zinc-500">
  Monitoring: {orgConfig.primaryDomain}
</p>
```

**Assets page — reflect setup provider:**
If setup wizard included a cloud provider (e.g. AWS/Amazon), add a cloud asset
to the mock assets list dynamically:

```tsx
// In Assets page, after loading mock assets:
const orgConfig = orgConfigService.get();

// If org has cloud provider configured, inject cloud asset
const cloudAsset = {
  id: 'CLOUD-ORG-01',
  name: `${orgConfig.orgName} — Cloud Infrastructure`,
  type: 'CLOUD',
  provider: orgConfig.cloudProvider || 'AWS',
  status: 'Online',
  cpu: 34,
  memory: 52,
  network: '2.1GB',
  riskLevel: 'NORMAL',
  alertCount: 0,
};

const allAssets = orgConfig.cloudProvider
  ? [...MOCK_ASSETS, cloudAsset]
  : MOCK_ASSETS;
```

Also update SetupWizard Step 1 to include a cloud provider field:
```tsx
<FormField label="Cloud Provider (optional)">
  <select>
    <option value="">None</option>
    <option value="AWS">Amazon Web Services (AWS)</option>
    <option value="Azure">Microsoft Azure</option>
    <option value="GCP">Google Cloud Platform</option>
    <option value="DigitalOcean">DigitalOcean</option>
  </select>
</FormField>
```

---

## FIX 4 — ALERTS: Escalate to Incident Not Working

The "Escalate to Incident" button in alert detail drawer is not creating an incident.

Find the `escalateToIncident` function and fix it:

```tsx
const escalateToIncident = (alert: Alert) => {
  // Check if incident already exists for this alert
  const existing = incidents.find(i =>
    i.linkedAlerts?.includes(alert.id)
  );

  if (existing) {
    toast.error(`Alert already escalated to ${existing.id}`);
    navigate('/incidents');
    return;
  }

  const incCounter = parseInt(localStorage.getItem('ts_inc_counter') || '3') + 1;
  localStorage.setItem('ts_inc_counter', String(incCounter));

  const newIncident = {
    id: `INC-${String(incCounter).padStart(3, '0')}`,
    title: alert.title,
    description: `Escalated from Alert ${alert.id}: ${alert.description}`,
    severity: alert.severity,
    status: 'Open',
    linkedAlerts: [alert.id],
    assignedTo: authService.getCurrentUser().name,
    createdAt: new Date(),
    stage: 'Validate',
  };

  // Add to incidents state
  setIncidents(prev => [newIncident, ...prev]);

  // Update alert status
  setAlerts(prev =>
    prev.map(a => a.id === alert.id
      ? { ...a, status: 'Escalated', linkedIncident: newIncident.id }
      : a
    )
  );

  // Audit
  auditService.emit({
    action: 'alert.escalated_to_incident',
    targetId: newIncident.id,
    detail: `From alert ${alert.id}`,
    result: 'pass',
  });

  toast.success(`Incident ${newIncident.id} created from Alert ${alert.id}`);
  navigate('/incidents');
};
```

---

## FIX 5 — INCIDENT WORKFLOW BAR: Not Progressing

The workflow stage bar (Validate → Investigate → Contain → Eradicate → Recover)
is not updating when stages are clicked.

```tsx
// In Incidents detail drawer
const [currentStage, setCurrentStage] = useState(incident.stage || 'Validate');

const handleStageClick = (stage: string) => {
  // Only allow moving forward, not backward
  const stages = ['Validate','Investigate','Contain','Eradicate','Recover','Report','Improve'];
  const currentIndex = stages.indexOf(currentStage);
  const newIndex = stages.indexOf(stage);

  if (newIndex < currentIndex) {
    toast.error('Cannot move backwards in incident workflow.');
    return;
  }

  setCurrentStage(stage);

  // Update incident in state
  setIncidents(prev =>
    prev.map(i => i.id === incident.id ? { ...i, stage } : i)
  );

  auditService.emit({
    action: 'incident.stage_changed',
    targetId: incident.id,
    detail: `${currentStage} → ${stage}`,
    result: 'pass',
  });

  toast.success(`Incident moved to: ${stage}`);
};
```

WorkflowBar component — ensure it passes `onStageClick`:
```tsx
<WorkflowBar
  stages={['Validate','Investigate','Contain','Eradicate','Recover','Report','Improve']}
  current={currentStage}
  onStageClick={handleStageClick}
/>
```

---

## FIX 6 — ASSETS: Kill Button Not Working in Processes Tab

The Kill button in the Asset detail drawer → Processes tab is not responding.

```tsx
const handleKillProcess = async (process: ProcessItem, assetId: string) => {
  const confirmed = await showConfirmDialog({
    title: 'Kill Process',
    message: `Terminate ${process.name} (PID ${process.pid}) on ${assetId}?`,
    confirmLabel: 'Kill',
    variant: 'destructive',
  });
  if (!confirmed) return;

  // Update process status in local state
  setProcesses(prev =>
    prev.map(p => p.pid === process.pid
      ? { ...p, status: 'Terminated', cpu: 0, memory: 0 }
      : p
    )
  );

  auditService.emit({
    action: 'response.kill_process',
    targetId: `${assetId}:${process.pid}`,
    detail: `${process.name} (PID ${process.pid})`,
    actor: authService.getCurrentUser().id,
    result: 'pass',
  });

  toast.success(`${process.name} (PID ${process.pid}) terminated.`);
};

// Wire to Kill button:
<button
  onClick={() => handleKillProcess(process, asset.id)}
  className="text-xs px-2 py-1 bg-red-900/40 text-red-400 border border-red-500/40 rounded hover:bg-red-900/60"
>
  Kill
</button>
```

After kill — row should show "Terminated" badge, Kill button should disappear.

---

## FIX 7 — COLLABORATION: DM Messages Going to Team

When sending a message, it's going to the team channel instead of the
selected direct message. Fix the message routing logic:

```tsx
// In Collaboration page — determine target based on what is selected in left panel
const [activeView, setActiveView] = useState<'team' | 'dm'>('team');
const [activeTeamId, setActiveTeamId] = useState<string | null>('soc-operations');
const [activeDMUserId, setActiveDMUserId] = useState<string | null>(null);

// When clicking a team in left panel:
const selectTeam = (teamId: string) => {
  setActiveView('team');
  setActiveTeamId(teamId);
  setActiveDMUserId(null);
};

// When clicking a DM in left panel:
const selectDM = (userId: string) => {
  setActiveView('dm');
  setActiveDMUserId(userId);
  setActiveTeamId(null);
};

// Message send handler — route based on activeView:
const handleSendMessage = (content: string) => {
  if (!content.trim()) return;

  const newMessage = {
    id: `msg-${Date.now()}`,
    author: authService.getCurrentUser().name,
    authorId: authService.getCurrentUser().id,
    content,
    timestamp: new Date(),
  };

  if (activeView === 'team' && activeTeamId) {
    setTeams(prev =>
      prev.map(t => t.id === activeTeamId
        ? { ...t, messages: [...t.messages, newMessage] }
        : t
      )
    );
  } else if (activeView === 'dm' && activeDMUserId) {
    setDMs(prev => ({
      ...prev,
      [activeDMUserId]: [...(prev[activeDMUserId] || []), newMessage],
    }));
  }
};

// Message input placeholder reflects context:
placeholder={
  activeView === 'dm'
    ? `Message ${getDMUser(activeDMUserId)?.name}...`
    : `Message ${getTeam(activeTeamId)?.name} — @ to mention`
}
```

---

## FIX 8 — COLLABORATION: DMs from Other Pages Not Visible

When "Message via Teams" is clicked in Identity page (or anywhere else),
it navigates to `/collaboration?dm={userId}` but the DM doesn't open.

Fix the Collaboration page to read URL params on mount:

```tsx
// In Collaboration.tsx
import { useSearchParams } from 'react-router-dom';

const [searchParams] = useSearchParams();

useEffect(() => {
  const dmUserId = searchParams.get('dm');
  const teamId = searchParams.get('team');

  if (dmUserId) {
    selectDM(dmUserId);
    // Scroll to DM user in left panel
  } else if (teamId) {
    selectTeam(teamId);
  }
}, []);
```

Also ensure DM state is initialised for all users from mock data:

```tsx
// In Collaboration state init — pre-populate DM threads for all users
const initialDMs = MOCK_USERS.reduce((acc, user) => {
  acc[user.id] = MOCK_DM_MESSAGES[user.id] || [];
  return acc;
}, {} as Record<string, Message[]>);
```

---

## FIX 9 — SETTINGS: Replace All Fake Alert Toasts with Real Modals

Currently most settings buttons show:
`"This feature is currently configured. In a production environment..."`

This is unacceptable for a demo. Replace every fake alert with a real modal.

Find all instances of this pattern and remove them:
```tsx
// REMOVE all of these:
alert('This feature is currently configured...')
toast('This feature is currently configured...')
window.alert('In a production environment...')
```

Replace each with the proper modal that was specified in P2-014 Settings sprint.

If the modal component doesn't exist yet, build a minimal but real version:

**Change Password modal (minimal):**
```tsx
<Modal title="Change Password" open={changePwOpen} onClose={() => setChangePwOpen(false)}>
  <FormField label="Current Password">
    <input type="password" className="input-field" />
  </FormField>
  <FormField label="New Password">
    <input type="password" className="input-field" />
  </FormField>
  <FormField label="Confirm New Password">
    <input type="password" className="input-field" />
  </FormField>
  <ModalFooter>
    <button onClick={() => setChangePwOpen(false)}>Cancel</button>
    <button onClick={() => {
      setChangePwOpen(false);
      toast.success('Password updated successfully.');
    }} className="btn-primary">Update Password</button>
  </ModalFooter>
</Modal>
```

**View Sessions modal (minimal):**
```tsx
<Modal title="Active Sessions" open={sessionsOpen} onClose={() => setSessionsOpen(false)}>
  <div className="space-y-3">
    {MOCK_SESSIONS.map(session => (
      <div key={session.id} className="flex items-center justify-between p-3 bg-zinc-800 rounded">
        <div>
          <p className="text-sm text-zinc-300">{session.device}</p>
          <p className="text-xs text-zinc-500">{session.ip} · {session.location} · {session.lastActive}</p>
        </div>
        <button onClick={() => revokeSession(session.id)}
          className="text-xs text-red-400 border border-red-500/40 px-2 py-1 rounded">
          Revoke
        </button>
      </div>
    ))}
  </div>
</Modal>
```

**Manage API Keys modal (minimal):**
```tsx
<Modal title="API Keys" open={apiKeysOpen} onClose={() => setApiKeysOpen(false)}>
  {mockApiKeys.map(key => (
    <div key={key.id} className="flex items-center justify-between p-3 bg-zinc-800 rounded mb-2">
      <div>
        <p className="text-sm font-mono text-zinc-300">{key.name}: ts_****{key.suffix}</p>
        <p className="text-xs text-zinc-500">Created {key.created} · Last used {key.lastUsed}</p>
      </div>
      <button onClick={() => revokeKey(key.id)} className="text-xs text-red-400">Revoke</button>
    </div>
  ))}
  <button onClick={generateNewKey} className="btn-primary text-xs w-full mt-3">
    + Generate New Key
  </button>
</Modal>
```

**Alert Thresholds modal (minimal):**
```tsx
<Modal title="Alert Thresholds" open={thresholdsOpen} onClose={() => setThresholdsOpen(false)}>
  <FormField label={`Critical threshold: ${criticalThreshold}%`}>
    <input type="range" min="50" max="100" value={criticalThreshold}
      onChange={e => setCriticalThreshold(Number(e.target.value))}
      className="w-full" />
  </FormField>
  <FormField label={`High threshold: ${highThreshold}%`}>
    <input type="range" min="50" max="100" value={highThreshold}
      onChange={e => setHighThreshold(Number(e.target.value))}
      className="w-full" />
  </FormField>
  <ModalFooter>
    <button onClick={() => {
      localStorage.setItem('ts_alert_thresholds', JSON.stringify({ critical: criticalThreshold, high: highThreshold }));
      setThresholdsOpen(false);
      toast.success('Thresholds saved.');
    }} className="btn-primary">Save</button>
  </ModalFooter>
</Modal>
```

**Invite Users modal (minimal):**
```tsx
<Modal title="Invite User" open={inviteOpen} onClose={() => setInviteOpen(false)}>
  <FormField label="Email Address" required>
    <input type="email" placeholder="analyst@yourcompany.com" className="input-field" />
  </FormField>
  <FormField label="Clearance Level">
    <select className="input-field">
      <option value="E">Level E — Analyst</option>
      <option value="D">Level D — Senior Analyst</option>
      <option value="C">Level C — Threat Hunter</option>
    </select>
  </FormField>
  <FormField label="Department">
    <input placeholder="SOC, IT, Compliance..." className="input-field" />
  </FormField>
  <ModalFooter>
    <button onClick={() => {
      setInviteOpen(false);
      toast.success('Invitation sent.');
      auditService.emit({ action: 'identity.user_invited', result: 'pass' });
    }} className="btn-primary">Send Invite</button>
  </ModalFooter>
</Modal>
```

Apply same pattern for: Manage MFA, Integration Settings, Log Retention,
Retention Policy, Compliance Mode, Restore Point, Bulk Actions, Language.

Each modal should:
- Open on button click
- Have real fields (even if mock)
- Have Cancel + Save/Confirm buttons
- Show a success toast on save
- Never show the fake "production environment" message

---

## ACCEPTANCE CRITERIA

- [ ] Sidebar org name badge: green dot + plain text, no box/border
- [ ] Notification "View all" navigates to audit log
- [ ] Each notification item navigates to correct page on click
- [ ] Org name + domain visible in Dashboard header
- [ ] Reports title includes org name
- [ ] Assets page shows cloud asset if cloud provider configured in setup
- [ ] Setup wizard includes cloud provider field
- [ ] "Escalate to Incident" creates real incident + updates alert status
- [ ] Incident workflow bar advances stages on click (forward only)
- [ ] Stage changes persist in incident state + emit audit event
- [ ] Kill button in Assets Processes tab shows confirm → terminates process
- [ ] Killed process shows Terminated badge, Kill button disappears
- [ ] Collaboration DMs route correctly to DM thread not team channel
- [ ] Message input placeholder changes based on team vs DM context
- [ ] Collaboration page reads `?dm=userId` from URL and opens correct DM
- [ ] Zero instances of "This feature is currently configured" toast/alert
- [ ] Change Password modal — real fields + save
- [ ] View Sessions modal — sessions list + revoke button
- [ ] Manage API Keys modal — keys list + revoke + generate
- [ ] Alert Thresholds modal — sliders + save to localStorage
- [ ] Invite Users modal — real fields + send
- [ ] All other settings buttons open real modals
- [ ] No TypeScript errors
- [ ] No console warnings

---
**AUDIT BATCH 2 COMPLETE**

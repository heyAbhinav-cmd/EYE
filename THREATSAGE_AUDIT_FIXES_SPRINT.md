# THREATSAGE — MANUAL AUDIT FIXES SPRINT
**Status:** PENDING
**Type:** Bug Fixes + UI Improvements
**Priority:** HIGH — All issues found during manual audit
**Rules:** Frontend only. No backend changes.

---

## FIX 1 — DASHBOARD: Remove Duplicate Report Button

There are currently 2 "Generate Report" buttons on the dashboard.

- **Keep:** The one near the MOCK toggle (top-right area)
- **Remove:** Any other Generate Report button elsewhere on the page

Search for all instances of `Generate Report` in the Dashboard component and ensure only ONE exists, positioned top-right next to the MOCK toggle.

---

## FIX 2 — DASHBOARD: Rename "Threat Hunt" → "Threat Intel"

In the Quick Action shortcuts row on the dashboard:

```tsx
// BEFORE
<QuickActionBtn label="🔍 Threat Hunt" onClick={() => navigate('/threat-intel')} />

// AFTER
<QuickActionBtn label="Threat Intel" onClick={() => navigate('/threat-intel')} />
```

---

## FIX 3 — REMOVE ALL EMOJIS GLOBALLY

Search the entire `/src` directory for emoji characters and remove them all.

Common locations:
- Button labels
- Panel headers (🤖, ⚠, 🔍, 📋, 🔒, ☠️, ✓, ↑, ★, ●)
- Toast messages
- Section titles
- AI panel headers

Replace with plain text or Lucide icons where an icon is needed.

Examples:
```
"🤖 AI THREAT BRIEF"     → "AI THREAT BRIEF"
"🔴 Launch War Room"     → "Launch War Room"
"🔒 Contain Attacker"    → "Contain Attacker"
"☠️ Kill Process"         → "Kill Process"
"📋 Generate Report"     → "Generate Report"
"🔍 Hunt This Indicator" → "Hunt This Indicator"
"⚠ AI DETECTED"         → "AI DETECTED"
"✨"                     → remove or replace with Lucide <Sparkles /> icon
```

Do a thorough search — check every string literal, JSX text node, toast message, and placeholder text.

---

## FIX 4 — DASHBOARD: Threat Score Not Clickable

The Threat Score widget (73/100) should navigate to `/alerts?severity=critical` on click.

```tsx
// Wrap the entire ThreatScore widget in:
<div
  className="cursor-pointer hover:border-cyan-500/40 transition-all"
  onClick={() => navigate('/alerts?severity=critical')}
  title="View critical alerts"
>
  {/* existing ThreatScore content */}
</div>
```

---

## FIX 5 — THREAT INTEL: "Deploy Hunt" Button Not Clickable

The Deploy Hunt buttons in the AI Threat Hunt Recommendations section are not responding.

Find the Deploy Hunt buttons and wire them:

```tsx
<button
  onClick={() => {
    toast.success('Threat hunt deployed. Searching across Wazuh and Suricata...');
    // After 2s mock delay, show results toast
    setTimeout(() => {
      toast.success('Hunt complete — 3 matching events found.');
    }, 2000);
  }}
  className="btn-primary text-xs"
>
  Deploy Hunt
</button>
```

Each of the 3 recommendation rows should have its own Deploy Hunt button that fires independently.

---

## FIX 6 — MALWARE LAB: Drag and Drop Not Working

The file submission drop zone is not accepting files.

Replace the existing drop zone with a properly wired implementation:

```tsx
const MalwareDropZone = ({ onFile }: { onFile: (file: File) => void }) => {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) onFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleClick = () => inputRef.current?.click();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFile(file);
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={handleClick}
      className={`drop-zone border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-all
        ${isDragging
          ? 'border-cyan-400 bg-cyan-500/10'
          : 'border-zinc-700 hover:border-zinc-500'
        }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".exe,.dll,.pdf,.doc,.docx,.zip,.ps1,.sh,.py,.js"
        className="hidden"
        onChange={handleInputChange}
      />
      <p className="text-zinc-400">Drag and drop a file here</p>
      <p className="text-xs text-zinc-600 mt-1">
        Accepted: .exe .dll .pdf .doc .docx .zip .ps1 .sh .py .js
      </p>
    </div>
  );
};
```

When a file is dropped or selected, store it in state and display the filename above the hash input field.

---

## FIX 7 — FORENSICS LAB: Case Association Validation

When "Run Forensic Analysis" is clicked and Case Association = "None", show a validation error instead of running:

```tsx
const handleRunAnalysis = () => {
  if (!form.caseAssociation || form.caseAssociation === 'None') {
    setError('caseAssociation', 'Please select a case to associate this analysis with.');
    toast.error('Case association is required before running analysis.');
    return;
  }
  // proceed with analysis
  runMockAnalysis();
};
```

Display the error inline below the Case Association dropdown:
```tsx
{errors.caseAssociation && (
  <p className="text-xs text-red-400 mt-1">{errors.caseAssociation}</p>
)}
```

---

## FIX 8 — IDENTITY: Self-Demotion / Unauthorised Clearance Change

When the current user tries to change their OWN clearance level:

**Rule 1 — Self-demotion blocked with clear message:**
If current user (Level A) tries to set themselves to B, C, D, or E:
```tsx
if (targetUser.id === authService.getCurrentUser().id && selectedLevel > currentLevel) {
  toast.error('Authorisation denied — you cannot demote your own clearance level.');
  return;
}
```

**Rule 2 — Lower clearance cannot promote to higher:**
If a Level B user tries to change anyone to Level A:
```tsx
if (!hasMinimumRole('A') && selectedLevel === 'A') {
  toast.error('Authorisation denied — only Level A users can grant Level A clearance.');
  return;
}
```

**Rule 3 — Show inline notice in the Change Clearance modal:**

When the selected level is HIGHER than the current user's own level, show:
```tsx
{selectedLevel < authService.getCurrentUser().clearanceLevel && (
  <div className="mt-3 p-2 bg-red-950/40 border border-red-500/30 rounded text-xs text-red-400">
    Authorisation denied — you cannot assign clearance higher than your own level.
  </div>
)}
```

When the target is the current user and they select a lower level:
```tsx
{targetUser.id === currentUser.id && selectedLevel > currentUser.clearanceLevel && (
  <div className="mt-3 p-2 bg-yellow-950/40 border border-yellow-500/30 rounded text-xs text-yellow-400">
    Warning — you are demoting your own clearance. You will lose access to Level {currentUser.clearanceLevel} features immediately.
  </div>
)}
```

The Confirm button should be disabled when authorisation is denied.

---

## FIX 9 — COLLABORATION: Wire Call, Video, Search Buttons

**Call button:**
```tsx
onClick={() => {
  toast.success(`Starting voice call with ${activeTeam.name}...`);
  // Show a mock "Call in progress" banner at the bottom
  setActiveCall({ type: 'voice', team: activeTeam.name });
}}
```

**Video call button:**
```tsx
onClick={() => {
  toast.success(`Launching video call for ${activeTeam.name}...`);
  // Open mock meeting modal or show Google Meet link
  window.open('https://meet.google.com/mock-threatsage', '_blank');
}}
```

**Search button:**
```tsx
// Wire search input to filter messages in the active channel
const [messageSearch, setMessageSearch] = useState('');
const [searchOpen, setSearchOpen] = useState(false);

// Search button toggles search input visibility
onClick={() => setSearchOpen(prev => !prev)}

// When searchOpen, show input above message list:
{searchOpen && (
  <input
    autoFocus
    value={messageSearch}
    onChange={e => setMessageSearch(e.target.value)}
    placeholder="Search messages..."
    className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm mb-2"
  />
)}

// Filter displayed messages:
const filteredMessages = messages.filter(m =>
  messageSearch === '' ||
  m.content.toLowerCase().includes(messageSearch.toLowerCase())
);
```

---

## FIX 10 — COLLABORATION: Create Team Button

The `+ New` button next to TEAMS heading should open a Create Team modal.

Wire it:
```tsx
const [createTeamOpen, setCreateTeamOpen] = useState(false);

// + New button
<button onClick={() => setCreateTeamOpen(true)} className="text-xs text-cyan-400 hover:text-cyan-300">
  + New
</button>

// Create Team Modal
<Modal open={createTeamOpen} onClose={() => setCreateTeamOpen(false)} title="Create Team">
  <div className="space-y-4">
    <FormField label="Team Name" required>
      <input value={form.name} onChange={e => setForm({...form, name: e.target.value})}
        placeholder="e.g. Incident War Room" />
    </FormField>
    <FormField label="Purpose">
      <input value={form.purpose} onChange={e => setForm({...form, purpose: e.target.value})}
        placeholder="What is this team for?" />
    </FormField>
    <FormField label="Linked Incident">
      <select value={form.linkedIncident} onChange={e => setForm({...form, linkedIncident: e.target.value})}>
        <option value="">None</option>
        <option value="INC-001">INC-001 — Coordinated Credential Attack</option>
        <option value="INC-002">INC-002 — Lateral Movement</option>
        <option value="INC-003">INC-003 — DNS Exfiltration</option>
      </select>
    </FormField>
    <FormField label="Members">
      {/* Multi-select checkboxes from mock users */}
    </FormField>
  </div>
  <ModalFooter>
    <button onClick={() => setCreateTeamOpen(false)}>Cancel</button>
    <button onClick={handleCreateTeam} className="btn-primary">Create Team</button>
  </ModalFooter>
</Modal>
```

On create:
```tsx
const handleCreateTeam = () => {
  if (!form.name) {
    toast.error('Team name is required.');
    return;
  }
  const newTeam = {
    id: `team-${Date.now()}`,
    name: form.name,
    purpose: form.purpose,
    linkedIncident: form.linkedIncident,
    members: form.members,
    messages: [],
    unread: 0,
  };
  setTeams(prev => [...prev, newTeam]);
  setActiveTeam(newTeam);
  setCreateTeamOpen(false);
  toast.success(`Team "${form.name}" created.`);
};
```

---

## FIX 11 — SIDEBAR: "By Abhinav Kadam" Branding

Below the ThreatSage logo/name in the sidebar, add a branded sub-label.

Find the sidebar header where `ThreatSage` is displayed and add:

```tsx
<div className="sidebar-brand flex flex-col">
  <div className="flex items-center gap-2">
    <span className="ts-logo text-red-500 font-bold text-lg">TS</span>
    <span className="brand-name font-bold text-white text-base tracking-tight">ThreatSage</span>
  </div>
  <span className="brand-byline">by Abhinav Kadam</span>
</div>
```

Style the byline:
```css
.brand-byline {
  font-size: 0.6rem;           /* very small */
  letter-spacing: 0.08em;
  color: #71717a;              /* zinc-500 */
  font-family: 'Georgia', 'Times New Roman', serif;  /* editorial serif — distinct from UI font */
  font-style: italic;
  margin-top: 1px;
  padding-left: 2px;
  text-transform: lowercase;
}
```

If using Tailwind:
```tsx
<span className="text-[10px] text-zinc-500 italic font-serif tracking-wide pl-0.5 mt-0.5 lowercase">
  by Abhinav Kadam
</span>
```

The serif italic lowercase style gives it an editorial/signature feel — distinct from the bold tech UI around it.

---

## ACCEPTANCE CRITERIA

- [ ] Only ONE Generate Report button on Dashboard (top-right near MOCK toggle)
- [ ] Quick action renamed to "Threat Intel" — no emoji
- [ ] Zero emojis anywhere in the entire app — replaced with text or Lucide icons
- [ ] Threat Score widget navigates to /alerts?severity=critical on click
- [ ] Deploy Hunt buttons in Threat Intel fire toast + mock results
- [ ] Malware Lab drag-and-drop accepts files and shows filename on drop
- [ ] Malware Lab click-to-browse also works
- [ ] Forensics Lab Run Analysis blocked when Case Association = None, shows inline error
- [ ] Identity Change Clearance — self-demotion shows warning in modal
- [ ] Identity Change Clearance — unauthorised promotion shows "Authorisation denied" toast
- [ ] Confirm button disabled when authorisation denied
- [ ] Collaboration call button shows voice call toast
- [ ] Collaboration video button opens meet link
- [ ] Collaboration search button toggles search input, filters messages
- [ ] Collaboration + New button opens Create Team modal
- [ ] Create Team modal has Name, Purpose, Linked Incident, Members fields
- [ ] New team appears in teams list after creation
- [ ] Sidebar shows "by Abhinav Kadam" in small italic serif below ThreatSage
- [ ] No TypeScript errors
- [ ] No console warnings
- [ ] Build remains clean (chunk-size warning is acceptable)

---

**AUDIT FIXES COMPLETE — Resume normal phase 2 operations**

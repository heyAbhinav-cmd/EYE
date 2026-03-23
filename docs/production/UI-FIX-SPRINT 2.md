# 🛡️ THREATSAGE — UI FIX SPRINT v1
## Project Manager Directive | Issued by: Abhinav Kadam (PM)
## Sprint Codename: **GLASSPATCH**
> **Scope:** Frontend only. Do NOT touch backend, API routes, or database schemas.
> **Stack:** React + TypeScript + Tailwind CSS
> **Design System:** Deep dark `#020408`, glass morphism, cyan/blue accents
> **Source:** Screenshot review + QA audit

---

## 📋 FIX REGISTRY — 10 TASKS

---

### FIX-001 · CALENDAR — Timeline Block Alignment
**Agent:** FORGE
**Priority:** 🔴 Critical
**File target:** `src/components/Calendar.tsx` or `src/pages/Dashboard.tsx` (calendar section)

**Problem:** Incident blocks are not pixel-perfectly aligned with the timeline grid. Blocks appear visually offset from their correct time position.

**Fix:**
```tsx
const PIXELS_PER_MINUTE = 2;
const CALENDAR_START_HOUR = 0; // midnight or your calendar start

function getBlockStyle(startTimeMinutes: number, durationMinutes: number) {
  return {
    top: `${startTimeMinutes * PIXELS_PER_MINUTE}px`,
    height: `${durationMinutes * PIXELS_PER_MINUTE}px`,
  };
}
```

**Rules:**
- Grid line height must match `PIXELS_PER_MINUTE` exactly
- Every incident block must use the same `PIXELS_PER_MINUTE` constant — no hardcoded values
- Example: `INC-001` at 14:30 for 30 min → `top: 60px, height: 60px` (from midnight base)

---

### FIX-002 · CALENDAR — Incident State Badge Visual Hierarchy
**Agent:** PRISM
**Priority:** 🔴 Critical
**File target:** Calendar component — incident card badge styles

**Problem:** `SCHEDULED` badge is nearly invisible. `IN PROGRESS` is strong but others are weak. SOC relies on instant state awareness.

**Fix — color-coded state system:**

```tsx
const STATE_STYLES = {
  'IN_PROGRESS': {
    bg: 'rgba(255, 60, 60, 0.2)',
    color: '#ff6b6b',
    border: '1px solid rgba(255, 60, 60, 0.4)',
  },
  'SCHEDULED': {
    bg: 'rgba(80, 120, 255, 0.2)',
    color: '#6ea8ff',
    border: '1px solid rgba(80, 120, 255, 0.4)',
  },
  'COMPLETED': {
    bg: 'rgba(40, 200, 120, 0.2)',
    color: '#4ade80',
    border: '1px solid rgba(40, 200, 120, 0.4)',
  },
  'PENDING_REVIEW': {
    bg: 'rgba(255, 190, 50, 0.2)',
    color: '#fbbf24',
    border: '1px solid rgba(255, 190, 50, 0.4)',
  },
};
```

Apply these styles to the badge element on every incident card. No state should use default/grey styling.

---

### FIX-003 · CALENDAR — Event Grouping Separator
**Agent:** PRISM
**Priority:** 🟠 High
**File target:** Calendar incident card component

**Problem:** Multiple events inside one block visually blend together — looks like one object.

**Fix:**
- Each event inside a grouped block must have a visual separator between them
- Use a subtle horizontal rule:
```tsx
<div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', margin: '6px 0' }} />
```
- Or render as individual sub-cards with `gap: 4px` and separate background layers
- Text must never run together — minimum `padding: 8px` per event item

---

### FIX-004 · CALENDAR — Incident Severity Indicator
**Agent:** FORGE
**Priority:** 🟠 High
**File target:** Calendar incident card component

**Problem:** No severity/priority indicators on incident blocks. SOC standard requires instant visual triage.

**Fix — add colored dot + label:**
```tsx
const SEVERITY_DOT = {
  CRITICAL: { color: '#ef4444', emoji: '🔴' },
  HIGH:     { color: '#f97316', emoji: '🟠' },
  MEDIUM:   { color: '#eab308', emoji: '🟡' },
  LOW:      { color: '#3b82f6', emoji: '🔵' },
};
```

**Render:**
```tsx
<span style={{ color: SEVERITY_DOT[severity].color }}>●</span>
{' '}{incidentId} {title}
```

- Dot appears left of the incident ID
- Also add a small `CRITICAL / HIGH / MEDIUM / LOW` label in the bottom-left of the card
- Use mock `severity` field on incident data objects

---

### FIX-005 · NOTIFICATION — Dropdown Blur Artifact
**Agent:** FORGE
**Priority:** 🔴 Critical
**File target:** `src/components/layout/TopBar.tsx` — notification dropdown

**Problem:** Background blur artifact/smear visible when notification panel overlaps glass layers. Caused by stacking context conflict with `backdrop-filter`.

**Fix — z-index hierarchy:**
```css
/* Glass layer base */
.glass-layer     { z-index: 10; }
/* Calendar / main content */
.calendar-panel  { z-index: 20; }
/* Notification dropdown — must be highest */
.notif-dropdown  { z-index: 1000; }
```

**Isolation fix:**
```tsx
// Notification panel wrapper
<div style={{
  position: 'absolute',
  zIndex: 1000,
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  background: 'rgba(20, 20, 25, 0.85)',
  isolation: 'isolate', // ← key fix
}}>
```

**Rules:**
- Add `isolation: isolate` to the notification dropdown container
- Parent elements must NOT have `overflow: hidden` that clips the dropdown
- Test: notification panel must render cleanly above all glass cards

---

### FIX-006 · TOPBAR — Notification Badge Alignment
**Agent:** PRISM
**Priority:** 🟡 Medium
**File target:** `src/components/layout/TopBar.tsx`

**Problem:** Notification count badge is floating off-center relative to the bell icon.

**Fix:**
```tsx
// Bell icon wrapper
<div style={{ position: 'relative', display: 'inline-flex' }}>
  <BellIcon />
  {unreadCount > 0 && (
    <span style={{
      position: 'absolute',
      top: '-4px',
      right: '-4px',
      minWidth: '18px',
      height: '18px',
      borderRadius: '9999px',
      background: '#ef4444',
      color: '#fff',
      fontSize: '10px',
      fontWeight: 700,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      lineHeight: 1,
    }}>
      {unreadCount}
    </span>
  )}
</div>
```

---

### FIX-007 · TOPBAR — AI Copilot Button Prominence
**Agent:** PRISM
**Priority:** 🟠 High
**File target:** `src/components/layout/TopBar.tsx`

**Problem:** AI Copilot button looks like a secondary/ghost button. It's a core ThreatSage feature and must command attention.

**Fix:**
```tsx
<button style={{
  background: 'linear-gradient(135deg, #1b3cff, #3c78ff)',
  boxShadow: '0 0 12px rgba(60,120,255,0.5), 0 0 24px rgba(60,120,255,0.2)',
  border: '1px solid rgba(100,150,255,0.3)',
  borderRadius: '8px',
  padding: '8px 16px',
  color: '#fff',
  fontWeight: 600,
  fontSize: '13px',
  cursor: 'pointer',
  transition: 'box-shadow 0.2s ease',
}}>
  ✦ AI Copilot
</button>
```

On hover:
```tsx
boxShadow: '0 0 20px rgba(60,120,255,0.8), 0 0 40px rgba(60,120,255,0.3)'
```

---

### FIX-008 · TOPBAR — Analyst Avatar Spacing
**Agent:** PRISM
**Priority:** 🟡 Medium
**File target:** `src/components/layout/TopBar.tsx`

**Problem:** Avatar section is cramped — name and level label are squeezed together.

**Fix — proper layout:**
```tsx
<div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
  {/* Avatar circle */}
  <div style={{
    width: '36px', height: '36px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #1b3cff, #00BFFF)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: 700, fontSize: '13px', color: '#fff',
    border: '2px solid rgba(100,180,255,0.3)',
  }}>
    AK
  </div>
  {/* Name + level */}
  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
    <span style={{ fontSize: '13px', fontWeight: 600, color: '#f1f5f9', lineHeight: 1 }}>
      Abhinav Kadam
    </span>
    <span style={{ fontSize: '11px', color: '#6ea8ff', lineHeight: 1 }}>
      Level A · Senior Admin
    </span>
  </div>
</div>
```

---

### FIX-009 · CALENDAR — Live Current Time Indicator
**Agent:** FORGE
**Priority:** 🟠 High
**File target:** Calendar component

**Problem:** No live time marker on the calendar. SOC dashboards must show current time position.

**Fix:**
```tsx
const [currentTimeTop, setCurrentTimeTop] = useState(0);
const PIXELS_PER_MINUTE = 2;

useEffect(() => {
  const updateIndicator = () => {
    const now = new Date();
    const minutesSinceMidnight = now.getHours() * 60 + now.getMinutes();
    setCurrentTimeTop(minutesSinceMidnight * PIXELS_PER_MINUTE);
  };
  updateIndicator();
  const interval = setInterval(updateIndicator, 60000); // update every minute
  return () => clearInterval(interval);
}, []);

// Render inside calendar grid:
<div style={{
  position: 'absolute',
  top: `${currentTimeTop}px`,
  left: 0,
  right: 0,
  zIndex: 50,
  display: 'flex',
  alignItems: 'center',
  pointerEvents: 'none',
}}>
  <div style={{
    width: '10px', height: '10px',
    borderRadius: '50%',
    background: '#ef4444',
    boxShadow: '0 0 6px rgba(239,68,68,0.8)',
    flexShrink: 0,
  }} />
  <div style={{
    flex: 1,
    height: '1px',
    background: 'linear-gradient(90deg, #ef4444, rgba(239,68,68,0.2))',
  }} />
</div>
```

- Indicator auto-scrolls into view on page load (`scrollIntoView`)
- Updates every 60 seconds

---

### FIX-010 · CALENDAR — Incident Click → Workspace Modal
**Agent:** FORGE + PRISM
**Priority:** 🟠 High
**File target:** Calendar incident card + new `IncidentWorkspace.tsx` modal

**Problem:** Clicking a calendar incident block does nothing. SOC standard: click → open incident workspace.

**Fix:**
- Clicking any incident block opens a full modal: `IncidentWorkspace`
- Modal sections (tabs):

```tsx
const WORKSPACE_TABS = ['Timeline', 'Evidence', 'AI Analysis', 'Analyst Chat'];
```

**Tab content (mock data):**
- **Timeline** — vertical event timeline for that incident, chronological entries
- **Evidence** — file list (mock: screenshots, logs, pcap files) with type icons
- **AI Analysis** — static mock AI summary block with severity assessment + recommended actions
- **Analyst Chat** — simple chat UI, messages prepopulated with mock analyst conversation

**Modal style:**
- Full-screen overlay with glass panel (80vw × 90vh, centered)
- Header: `INC-001 — War Room Call` + severity dot + status badge + close button
- Tab navigation below header
- `backdrop-filter: blur(20px)`, `z-index: 2000`

---

## 🗂️ AGENT ASSIGNMENTS

| Fix | Description | Agent | Priority |
|-----|-------------|-------|----------|
| FIX-001 | Timeline pixel-perfect alignment | FORGE | 🔴 Critical |
| FIX-002 | Incident state badge color system | PRISM | 🔴 Critical |
| FIX-003 | Event grouping separator | PRISM | 🟠 High |
| FIX-004 | Severity dot + label on incidents | FORGE | 🟠 High |
| FIX-005 | Notification blur artifact fix | FORGE | 🔴 Critical |
| FIX-006 | Badge alignment (absolute positioning) | PRISM | 🟡 Medium |
| FIX-007 | AI Copilot button glow styling | PRISM | 🟠 High |
| FIX-008 | Analyst avatar spacing layout | PRISM | 🟡 Medium |
| FIX-009 | Live current time indicator | FORGE | 🟠 High |
| FIX-010 | Incident click → Workspace modal | FORGE + PRISM | 🟠 High |

---

## ⚠️ GLOBAL RULES

1. **Frontend only** — no backend, no API, no DB changes
2. Same `PIXELS_PER_MINUTE = 2` constant must be used across FIX-001 and FIX-009 — import from a shared `constants.ts`
3. All modals must be closable via `×` button AND `Escape` key
4. No hardcoded pixel values for time positioning — always calculate from constants
5. **WARDEN QA:** after all fixes, verify no blur artifacts remain, badges are pixel-aligned, time indicator updates without re-render loops

---

## 📊 TARGET QUALITY SCORE

| Category | Before | After |
|----------|--------|-------|
| Design | 8/10 | 9/10 |
| Layout | 7/10 | 9/10 |
| SOC Usability | 6/10 | 9/10 |
| Professional Polish | 7/10 | 9/10 |

---

*UI Fix Sprint v1 — GLASSPATCH | Issued: March 2026 | PM: Abhinav Kadam | ThreatSage SOC Platform*

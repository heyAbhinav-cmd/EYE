# 🛡️ THREATSAGE — UI FIX SPRINT v2
## Project Manager Directive | Issued by: Abhinav Kadam (PM)
## Sprint Codename: **STEELFRAME**
> **Scope:** Frontend only. Do NOT touch backend, API routes, or database schemas.
> **Stack:** React + TypeScript + Tailwind CSS
> **Design System:** Deep dark `#020408`, glass morphism, cyan/blue accents
> **Source:** QA audit round 2 — screenshot review

---

## 📋 FIX REGISTRY — 11 TASKS

---

### FIX-001 · TOPBAR — Notification Dropdown Z-Index
**Agent:** FORGE
**Priority:** 🔴 Critical
**File target:** `src/components/layout/TopBar.tsx`

**Problem:** Bell dropdown appears BEHIND panels like Active Incidents and War Room. Completely unusable.

**Fix:**
```css
.topbar-dropdown {
  position: absolute;
  z-index: 10000;
}
```

```tsx
// Inline style version
<div style={{
  position: 'absolute',
  top: '100%',
  right: 0,
  zIndex: 10000,
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  background: 'rgba(10, 14, 20, 0.95)',
  border: '1px solid rgba(100,180,255,0.15)',
  borderRadius: '12px',
  minWidth: '320px',
  isolation: 'isolate',
}}>
  {/* notification items */}
</div>
```

**Also apply this full z-index layer standard across entire app (see FIX-007).**

---

### FIX-002 · NAVIGATION — Rename "Servers" → "Assets"
**Agent:** PRISM
**Priority:** 🔴 Critical
**File target:** `src/components/layout/Sidebar.tsx` + `src/pages/Servers.tsx` → rename to `Assets.tsx`

**Problem:** "Servers" is too narrow for a SOC platform. SOC monitors far more than just servers.

**Fix:**
- Rename sidebar label: `Servers` → `Assets`
- Rename page file: `Servers.tsx` → `Assets.tsx`
- Rename route: `/servers` → `/assets`
- Update all internal references: `serversData` → `assetsData`, `serverList` → `assetList`
- Update page `<h1>` header and breadcrumbs

**Asset categories now include:**
```tsx
type AssetType = 
  | 'Web Server'
  | 'Database'
  | 'Auth Server'
  | 'Endpoint'
  | 'Honeypot / Decoy'
  | 'Firewall'
  | 'VPN Node'
  | 'Cloud Instance';
```

---

### FIX-003 · ASSETS PAGE — Add Columns to Asset Table
**Agent:** FORGE
**Priority:** 🟠 High
**File target:** `src/pages/Assets.tsx` (renamed from Servers.tsx)

**Problem:** Current table only shows CPU, Memory, Network. Missing critical SOC columns.

**Fix — add these columns to the asset table:**

```tsx
interface Asset {
  id: string;           // e.g. "WEB-01"
  name: string;
  type: AssetType;      // NEW: Web Server / Database / etc.
  cpu: number;          // existing
  memory: number;       // existing
  network: string;      // existing
  alerts: number;       // NEW: count of active alerts
  riskLevel: 'High' | 'Medium' | 'Low' | 'Normal'; // NEW
  status: 'Online' | 'Degraded' | 'Offline';        // NEW
}
```

**New column order:**
| Column | Width | Notes |
|--------|-------|-------|
| Asset ID | 80px | monospace font |
| Name | auto | |
| Asset Type | 120px | badge — see FIX-009 |
| Status | 100px | Online/Degraded/Offline badge |
| CPU | 80px | existing |
| Memory | 80px | existing |
| Network | 100px | existing |
| Risk Level | 100px | dot + label — see FIX-010 |
| Alerts | 80px | count badge — see FIX-011 |

**Mock data (add to existing):**
```tsx
const assetsData: Asset[] = [
  { id: 'WEB-01',   name: 'Web Server Alpha',    type: 'Web Server',      cpu: 67, memory: 54, network: '1.2GB', alerts: 4,  riskLevel: 'High',   status: 'Online'   },
  { id: 'DB-01',    name: 'Primary Database',    type: 'Database',        cpu: 45, memory: 78, network: '800MB', alerts: 1,  riskLevel: 'Medium', status: 'Online'   },
  { id: 'AUTH-01',  name: 'Auth Server',         type: 'Auth Server',     cpu: 30, memory: 40, network: '300MB', alerts: 0,  riskLevel: 'Normal', status: 'Online'   },
  { id: 'DECOY-02', name: 'Honeypot East',       type: 'Honeypot / Decoy',cpu: 12, memory: 18, network: '50MB',  alerts: 9,  riskLevel: 'High',   status: 'Online'   },
  { id: 'FW-01',    name: 'Perimeter Firewall',  type: 'Firewall',        cpu: 55, memory: 32, network: '5.4GB', alerts: 2,  riskLevel: 'Medium', status: 'Degraded' },
  { id: 'VPN-01',   name: 'VPN Gateway Node',    type: 'VPN Node',        cpu: 28, memory: 25, network: '2.1GB', alerts: 0,  riskLevel: 'Normal', status: 'Online'   },
  { id: 'CLOUD-01', name: 'AWS EC2 Production',  type: 'Cloud Instance',  cpu: 82, memory: 70, network: '3.8GB', alerts: 3,  riskLevel: 'High',   status: 'Online'   },
];
```

---

### FIX-004 · IDENTITY & ACCESS — Create User Button
**Agent:** PRISM
**Priority:** 🟠 High
**File target:** `src/pages/IdentityAccess.tsx`

**Problem:** No way to create new users in the system. Critical missing feature.

**Fix — add "+ Create User" button:**
- Button: top-right of the Identity & Access page header, cyan accent
- Clicking opens a modal with these fields:

```tsx
interface NewUserForm {
  fullName: string;
  email: string;
  role: string;           // dropdown: Analyst / Senior Analyst / SOC Lead / Admin
  accessLevel: ClearanceLevel; // A / B / C / D / E
  mfaEnabled: boolean;    // toggle switch
  temporaryCredentials: boolean; // toggle — if true, creds expire in 24hrs
}
```

**Modal layout:**
- Full Name → text input
- Email → email input
- Role → dropdown (`Analyst / Senior Analyst / SOC Lead / Admin`)
- Access Level → segmented selector A / B / C / D / E (clearance hard caps enforced: max 2 at A, max 2 at B)
- MFA Required → toggle switch (default: ON)
- Temporary Credentials → toggle (if ON, show note: "Credentials expire in 24 hours")
- Submit → adds user to the local identity table, generates mock TS-ID, shows success toast

---

### FIX-005 · CALENDAR — Separate Time Axis from Events Column
**Agent:** FORGE
**Priority:** 🔴 Critical
**File target:** `src/components/Calendar.tsx`

**Problem:** Events overlap the time labels (15:00, 16:00). Layout is broken.

**Fix — strict two-column layout:**
```tsx
<div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', height: '100%' }}>
  {/* Column 1: Time axis — fixed, never overlapped */}
  <div className="time-axis">
    {hours.map(h => (
      <div key={h} style={{ height: `${60 * PIXELS_PER_MINUTE}px` }}>
        {h}:00
      </div>
    ))}
  </div>

  {/* Column 2: Event canvas — all events render ONLY here */}
  <div className="event-canvas" style={{ position: 'relative' }}>
    {/* Grid lines */}
    {hours.map(h => (
      <div key={h} style={{
        position: 'absolute',
        top: `${h * 60 * PIXELS_PER_MINUTE}px`,
        width: '100%',
        borderTop: '1px solid rgba(255,255,255,0.05)',
      }} />
    ))}
    {/* Events rendered here — never in time axis column */}
    {events.map(event => <EventBlock key={event.id} event={event} />)}
  </div>
</div>
```

**Rules:**
- Time axis column: `pointer-events: none`, strictly 60px wide
- Events NEVER render in time axis column
- Overflow on event canvas: `overflow: hidden`

---

### FIX-006 · CALENDAR — Parallel Event Collision Handling
**Agent:** FORGE
**Priority:** 🟠 High
**File target:** `src/components/Calendar.tsx`

**Problem:** Two events at the same time overlap each other. Must render side-by-side.

**Fix — collision detection algorithm:**
```tsx
function resolveCollisions(events: CalendarEvent[]) {
  // Sort by start time
  const sorted = [...events].sort((a, b) => a.startMinutes - b.startMinutes);
  const columns: CalendarEvent[][] = [];

  sorted.forEach(event => {
    // Find first column where event doesn't collide
    let placed = false;
    for (const col of columns) {
      const lastInCol = col[col.length - 1];
      if (event.startMinutes >= lastInCol.startMinutes + lastInCol.durationMinutes) {
        col.push(event);
        placed = true;
        break;
      }
    }
    if (!placed) columns.push([event]);
  });

  // Assign width + left offset based on column count
  const totalCols = columns.length;
  return columns.flatMap((col, colIndex) =>
    col.map(event => ({
      ...event,
      width: `${100 / totalCols}%`,
      left: `${(colIndex * 100) / totalCols}%`,
    }))
  );
}
```

**Result:**
```
14:30 | [War Room Call] [Threat Review]
       |  (50% width)   (50% width)
```

- Each parallel event gets equal width share
- No overlapping — side by side only

---

### FIX-007 · GLOBAL — UI Layer Hierarchy Standard
**Agent:** FORGE
**Priority:** 🔴 Critical
**File target:** `src/styles/zindex.ts` (create this file)

**Problem:** No consistent z-index standard → components randomly overlap each other.

**Fix — create a shared constants file:**
```tsx
// src/styles/zindex.ts
export const Z = {
  BACKGROUND:      0,
  PAGE_PANELS:     500,
  MODALS:          8000,
  AI_COPILOT:      9000,
  MENUS_DROPDOWNS: 10000,  // notifications, profile menus
} as const;
```

**Apply across all components:**
- All modals: `zIndex: Z.MODALS`
- AI Copilot drawer: `zIndex: Z.AI_COPILOT`
- Notification dropdown: `zIndex: Z.MENUS_DROPDOWNS`
- Profile menu: `zIndex: Z.MENUS_DROPDOWNS`
- Page panels (Incidents, War Room): `zIndex: Z.PAGE_PANELS`

**Import and use everywhere — no hardcoded z-index numbers anywhere else.**

---

### FIX-008 · ASSETS — Rename Graph Titles to Security Language
**Agent:** PRISM
**Priority:** 🟡 Medium
**File target:** `src/pages/Assets.tsx` — graph section

**Problem:** Graph titles use generic IT language, not SOC/security language.

**Fix — rename:**
| Old Title | New Title |
|-----------|-----------|
| Server CPU | Host Resource Utilization |
| Server Memory | Memory Pressure |
| Network Traffic | Network Behaviour — Inbound vs Outbound |
| Network Traffic In/Out | Lateral Movement Indicator |

**Also update graph tooltips and axis labels to match.**

---

### FIX-009 · ASSETS — Asset Type Badge per Row
**Agent:** PRISM
**Priority:** 🟠 High
**File target:** `src/pages/Assets.tsx`

**Problem:** No visual way to identify asset type at a glance.

**Fix — color-coded type badge:**
```tsx
const ASSET_TYPE_STYLES: Record<AssetType, { bg: string; color: string; label: string }> = {
  'Web Server':       { bg: 'rgba(0,150,255,0.15)',  color: '#60a5fa', label: 'WEB'     },
  'Database':         { bg: 'rgba(168,85,247,0.15)', color: '#c084fc', label: 'DB'      },
  'Auth Server':      { bg: 'rgba(34,197,94,0.15)',  color: '#4ade80', label: 'AUTH'    },
  'Honeypot / Decoy': { bg: 'rgba(245,158,11,0.15)', color: '#fbbf24', label: 'DECOY'   },
  'Firewall':         { bg: 'rgba(239,68,68,0.15)',  color: '#f87171', label: 'FW'      },
  'VPN Node':         { bg: 'rgba(20,184,166,0.15)', color: '#2dd4bf', label: 'VPN'     },
  'Cloud Instance':   { bg: 'rgba(99,102,241,0.15)', color: '#818cf8', label: 'CLOUD'   },
  'Endpoint':         { bg: 'rgba(148,163,184,0.15)',color: '#94a3b8', label: 'ENDPOINT' },
};

// Badge component
<span style={{
  background: ASSET_TYPE_STYLES[asset.type].bg,
  color: ASSET_TYPE_STYLES[asset.type].color,
  border: `1px solid ${ASSET_TYPE_STYLES[asset.type].color}40`,
  borderRadius: '4px',
  padding: '2px 8px',
  fontSize: '11px',
  fontWeight: 700,
  fontFamily: 'JetBrains Mono, monospace',
  letterSpacing: '0.05em',
}}>
  {ASSET_TYPE_STYLES[asset.type].label}
</span>
```

---

### FIX-010 · ASSETS — Risk Level Indicator Column
**Agent:** PRISM
**Priority:** 🟠 High
**File target:** `src/pages/Assets.tsx`

**Problem:** No risk visibility per asset. SOC analysts need instant risk triage.

**Fix:**
```tsx
const RISK_STYLES = {
  High:   { dot: '#ef4444', label: 'HIGH',   bg: 'rgba(239,68,68,0.1)'   },
  Medium: { dot: '#eab308', label: 'MED',    bg: 'rgba(234,179,8,0.1)'   },
  Low:    { dot: '#3b82f6', label: 'LOW',    bg: 'rgba(59,130,246,0.1)'  },
  Normal: { dot: '#22c55e', label: 'NORMAL', bg: 'rgba(34,197,94,0.1)'   },
};

// Render in table cell
<div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
  <div style={{
    width: '8px', height: '8px',
    borderRadius: '50%',
    background: RISK_STYLES[asset.riskLevel].dot,
    boxShadow: `0 0 6px ${RISK_STYLES[asset.riskLevel].dot}`,
  }} />
  <span style={{ color: RISK_STYLES[asset.riskLevel].dot, fontSize: '12px', fontWeight: 600 }}>
    {RISK_STYLES[asset.riskLevel].label}
  </span>
</div>
```

---

### FIX-011 · ASSETS — Alert Count Badge per Asset
**Agent:** FORGE
**Priority:** 🟠 High
**File target:** `src/pages/Assets.tsx`

**Problem:** No visibility into how many alerts each asset is generating. Critical for SOC prioritisation.

**Fix — alert count badge in table:**
```tsx
// Alert count cell
{asset.alerts === 0 ? (
  <span style={{ color: '#4ade80', fontSize: '12px' }}>—</span>
) : (
  <span style={{
    background: asset.alerts >= 5 ? 'rgba(239,68,68,0.2)' : 'rgba(234,179,8,0.2)',
    color: asset.alerts >= 5 ? '#ef4444' : '#fbbf24',
    border: `1px solid ${asset.alerts >= 5 ? 'rgba(239,68,68,0.4)' : 'rgba(234,179,8,0.4)'}`,
    borderRadius: '12px',
    padding: '2px 10px',
    fontSize: '12px',
    fontWeight: 700,
    minWidth: '32px',
    textAlign: 'center',
    display: 'inline-block',
  }}>
    {asset.alerts}
  </span>
)}
```

**Threshold:**
- 0 alerts → `—` in green
- 1–4 alerts → amber badge
- 5+ alerts → red badge (high priority)

---

## 🗂️ AGENT ASSIGNMENTS

| Fix | Description | Agent | Priority |
|-----|-------------|-------|----------|
| FIX-001 | Notification dropdown z-index | FORGE | 🔴 Critical |
| FIX-002 | Rename Servers → Assets | PRISM | 🔴 Critical |
| FIX-003 | Assets table new columns | FORGE | 🟠 High |
| FIX-004 | Create User modal | PRISM | 🟠 High |
| FIX-005 | Calendar time axis separation | FORGE | 🔴 Critical |
| FIX-006 | Calendar parallel event collision | FORGE | 🟠 High |
| FIX-007 | Global z-index constants file | FORGE | 🔴 Critical |
| FIX-008 | Asset graph security terminology | PRISM | 🟡 Medium |
| FIX-009 | Asset type badge | PRISM | 🟠 High |
| FIX-010 | Risk level indicator column | PRISM | 🟠 High |
| FIX-011 | Alert count badge per asset | FORGE | 🟠 High |

---

## ⚠️ GLOBAL RULES

1. **Frontend only** — no backend, no API, no DB changes
2. **FIX-007 must execute FIRST** — all other z-index values depend on `src/styles/zindex.ts`
3. `PIXELS_PER_MINUTE = 2` constant shared from `src/styles/constants.ts`
4. All modals closable via `×` button AND `Escape` key
5. Mock data only — all new fields use static arrays
6. **WARDEN QA:** verify no overlapping elements remain, calendar columns separated, all badges visible at 1280px viewport

---

## 📊 EXECUTION ORDER

```
STEP 1: FIX-007 (z-index constants) ← foundation, do this first
STEP 2: FIX-001 (notification) + FIX-005 (calendar axis) ← critical visual bugs  
STEP 3: FIX-002 (rename Servers→Assets) ← rename before adding new features
STEP 4: FIX-003 + FIX-009 + FIX-010 + FIX-011 ← asset table enhancements together
STEP 5: FIX-004 (create user) + FIX-006 (collision) ← logic tasks
STEP 6: FIX-008 ← cosmetic, last
STEP 7: WARDEN QA pass
```

---

*UI Fix Sprint v2 — STEELFRAME | Issued: March 2026 | PM: Abhinav Kadam | ThreatSage SOC Platform*

# THREATSAGE — SPRINT 1: RBAC Visibility & Core Wiring
**Status:** COMPLETE
**Theme:** Role-based access enforcement across all visible surfaces  
**TL Review:** APPROVED — corrections applied  
**Rules:** Frontend only. No backend/API/database changes. Mock data only.

---

## CONTEXT

ThreatSage uses a 5-tier clearance system:
- **Level E** — Analyst (read-only, summary stats)
- **Level D** — Senior Analyst
- **Level C** — Threat Hunter
- **Level B** — SOC Lead
- **Level A** — Director (full access)

Token key: `ts_jwt` in localStorage  
Theme key: `ts_theme` in localStorage  
Auth: `authService.getCurrentUser()`  
Role check: `hasMinimumRole(role)`

---

## TASK 1 — Sidebar Filtering

**File:** `src/components/layout/Sidebar.tsx`

### Module Visibility Matrix (TL approved)

| Clearance | Modules Visible               |
|-----------|-------------------------------|
| E         | Dashboard, Alerts             |
| D         | + Incidents                   |
| C         | + Threat Intel, Identity      |
| B         | + Reports                     |
| A         | + Audit Log, Settings         |

### Final NAV_ITEMS:

```ts
const NAV_ITEMS = [
  { label: 'Dashboard',    icon: LayoutDashboard, path: '/dashboard', minRole: 'E' },
  { label: 'Alerts',       icon: Bell,            path: '/alerts',    minRole: 'E' },
  { label: 'Incidents',    icon: ShieldAlert,     path: '/incidents', minRole: 'D' },
  { label: 'Threat Intel', icon: Crosshair,       path: '/intel',     minRole: 'C' },
  { label: 'Identity',     icon: Users,           path: '/identity',  minRole: 'C' },
  { label: 'Reports',      icon: FileText,        path: '/reports',   minRole: 'B' },
  { label: 'Audit Log',    icon: ScrollText,      path: '/audit',     minRole: 'A' },
  { label: 'Settings',     icon: Settings,        path: '/settings',  minRole: 'A' },
];
```

### Filtering logic:
```ts
const visibleItems = NAV_ITEMS.filter(item => hasMinimumRole(item.minRole));
```

Render only `visibleItems`.

---

## TASK 2 — Topbar Synchronization

**File:** `src/components/layout/Topbar.tsx`

### What to do:
1. Remove all references to `MOCK_USER` — purge completely from entire codebase
2. Call `authService.getCurrentUser()` **once** and cache the result:

```ts
const currentUser = authService.getCurrentUser();
const clearance = currentUser.clearanceLevel;
```

3. Render profile badge using cached values:

```tsx
<span className={`badge ${CLEARANCE_COLORS[clearance]}`}>
  Level {clearance}
</span>
<span className="user-name">{currentUser.name}</span>
<span className="user-role">{currentUser.role}</span>
```

### Clearance badge colours (TL approved):
```ts
const CLEARANCE_COLORS = {
  E: 'bg-zinc-700 text-zinc-300',
  D: 'bg-blue-900 text-blue-300',
  C: 'bg-yellow-900 text-yellow-300',
  B: 'bg-orange-900 text-orange-300',
  A: 'bg-red-900 text-red-300',
};
```

> ⚠️ Do NOT call `getCurrentUser()` multiple times in the same render. Cache once, use everywhere.

---

## TASK 3 — Dashboard Widget Gating

**File:** `src/pages/Dashboard.tsx`

### Widget visibility rules:

| Widget                | Min Clearance  |
|-----------------------|----------------|
| Summary Stats Cards   | Always visible |
| Active Alerts Count   | Always visible |
| Recent Incidents List | D              |
| Threat Timeline       | C              |
| Sensor Health Grid    | C              |
| Live Feed / Stream    | B              |
| Admin Control Panel   | A              |

### Implementation — use `hasMinimumRole()` only, no extra `getCurrentUser()` calls:

```tsx
{/* Always render */}
<SummaryStatsCards />
<ActiveAlertsCount />

{/* Role-gated */}
{hasMinimumRole('D') && <RecentIncidentsList />}
{hasMinimumRole('C') && <ThreatTimeline />}
{hasMinimumRole('C') && <SensorHealthGrid />}
{hasMinimumRole('B') && <LiveFeed />}
{hasMinimumRole('A') && <AdminPanel />}
```

> Rule: Do not render locked widgets, empty skeletons, or "Access Denied" cards.  
> If the user does not have clearance — the component simply does not exist on screen.

---

## ACCEPTANCE CRITERIA (TL final version)

- [ ] `NAV_ITEMS` filtered via `hasMinimumRole()` — Reports at B, Audit Log + Settings at A
- [ ] Level E sees only Dashboard + Alerts in sidebar
- [ ] `MOCK_USER` completely removed — search codebase, confirm zero results
- [ ] Topbar profile badge driven by `authService.getCurrentUser()` — cached once per render
- [ ] Clearance badge colour-coded per level (E=grey → A=red)
- [ ] Summary stats always render regardless of clearance
- [ ] Gated widgets absent entirely for insufficient clearance — no blank containers
- [ ] Navigation does not flicker during role changes
- [ ] No TypeScript errors
- [ ] No console warnings

---

**SPRINT 1 COMPLETE → Proceed to SPRINT 2**

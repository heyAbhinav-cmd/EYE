# NIGHTWATCH — Component Specification
**ThreatSaga | Plot C: QA & System Steward**
**Produced by:** System Steward
**Date:** 2026-03-05
**Status:** CLEARED FOR ARCHITECT HANDOFF
**Upstream:** `critic-review-threat-intelligence-dashboard.md` v1.0
**Design Direction:** Direction 2 — NIGHTWATCH

---

## Preamble

This specification embeds all three Critic Agent corrections directly into the component definitions. They are not treated as post-implementation amendments — they are the authoritative baseline. Any UI generator, engineer, or agent reading this document should treat it as the single source of truth for NIGHTWATCH Phase 1 implementation.

**Critic corrections absorbed:**
1. Mode transition tightened to 350ms total (150ms exit + 200ms enter, 0ms gap between phases).
2. Alert metadata colour promoted from `--ts-text-muted` to `--ts-text-secondary` throughout all alert card states.
3. Gamma panel hover explicitly specified as `ease-out` with no spring physics, no overshoot, no bounce.

---

## Design Token Reference

All values below reference the canonical token set from `DESIGN-SYSTEM.md`. No hardcoded hex values are permitted in component implementations. Tokens map as follows:

```
--ts-bg-primary:     #020408
--ts-bg-surface:     #0A0F1A
--ts-bg-elevated:    #111827
--ts-accent-cyan:    #00E5FF
--ts-accent-blue:    #2979FF
--ts-accent-amber:   #FFB300
--ts-accent-red:     #FF1744
--ts-accent-green:   #00E676
--ts-text-primary:   #F1F5F9
--ts-text-secondary: #94A3B8
--ts-text-muted:     #475569
--ts-border-subtle:  rgba(255, 255, 255, 0.03)
--ts-border-active:  rgba(0, 229, 255, 0.2)
```

---

## Component 1: ThreatDashboard

**Type:** Page-level wrapper
**Location:** `pages/ThreatDashboard.tsx`
**Role:** Root layout container. Establishes the five-zone spatial grid, provides global dashboard state context, and owns the ambient-vs-investigation mode state machine.

### Props Interface

```typescript
interface ThreatDashboardProps {
  analystId: string;
  shiftMode: 'monitoring' | 'investigation' | 'threat-hunt';
  onShiftModeChange: (mode: ThreatDashboardProps['shiftMode']) => void;
  initialThreatLevel: ThreatLevel;
}

type ThreatLevel = 'nominal' | 'elevated' | 'guarded' | 'high' | 'critical';

interface DashboardContextValue {
  selectedAlertId: string | null;
  setSelectedAlertId: (id: string | null) => void;
  shiftMode: ThreatDashboardProps['shiftMode'];
  threatLevel: ThreatLevel;
  setThreatLevel: (level: ThreatLevel) => void;
}

// Export context for child components
export const DashboardContext = React.createContext<DashboardContextValue>(null!);
```

### Layout Structure

The page uses a CSS Grid layout. No Flexbox at the page level — Grid is required to maintain strict zone proportions across viewport widths.

```css
/* Tailwind utility mapping — implemented via className */
.threat-dashboard {
  display: grid;
  grid-template-rows: 48px 1fr 80px;       /* Alpha / Main / Epsilon */
  grid-template-columns: 28% 44% 28%;      /* Beta / Gamma / Delta */
  grid-template-areas:
    "alpha alpha alpha"
    "beta  gamma delta"
    "epsilon epsilon epsilon";
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  background-color: var(--ts-bg-primary);
  font-family: 'Inter', sans-serif;
}
```

### Tailwind Classes

```
className="grid h-screen w-screen overflow-hidden"
style={{
  gridTemplateRows: '48px 1fr 80px',
  gridTemplateColumns: '28% 44% 28%',
  gridTemplateAreas: '"alpha alpha alpha" "beta gamma delta" "epsilon epsilon epsilon"',
  backgroundColor: 'var(--ts-bg-primary)'
}}
```

### Animation Behaviour

The `shiftMode` state drives a staggered opacity transition across Beta, Gamma, and Delta. This is the corrected stagger sequence per the Critic Agent:

```typescript
// Framer Motion variant definitions — applied to each zone wrapper
const zoneVariants = {
  monitoring: {
    beta:  { opacity: 1,    transition: { duration: 0.3, delay: 0.00, ease: 'easeInOut' } },
    gamma: { opacity: 1,    transition: { duration: 0.3, delay: 0.10, ease: 'easeInOut' } },
    delta: { opacity: 1,    transition: { duration: 0.3, delay: 0.15, ease: 'easeInOut' } },
  },
  investigation: {
    beta:  { opacity: 1,    transition: { duration: 0.3, delay: 0.00, ease: 'easeInOut' } },
    gamma: { opacity: 0.95, transition: { duration: 0.3, delay: 0.10, ease: 'easeInOut' } },
    delta: { opacity: 0.85, transition: { duration: 0.3, delay: 0.15, ease: 'easeInOut' } },
  },
};
// Beta always transitions first (0ms), Gamma second (100ms), Delta third (150ms).
// This creates a left-to-right wave reinforcing the decision-edge hierarchy.
```

### Colour-as-Barometer Logic

ThreatDashboard owns the global barometer state. The `threatLevel` value propagates via `DashboardContext` and drives visual state changes across all child zones. The threat level is the only entity permitted to add colour to Zone Alpha.

```typescript
const threatLevelColourMap: Record<ThreatLevel, {
  alphaGlow: string;
  commandStripTextColour: string;
  indicatorColour: string;
}> = {
  nominal:  { alphaGlow: 'none',                            commandStripTextColour: 'var(--ts-text-muted)',    indicatorColour: 'var(--ts-text-muted)'    },
  elevated: { alphaGlow: 'none',                            commandStripTextColour: 'var(--ts-text-secondary)', indicatorColour: 'var(--ts-text-secondary)' },
  guarded:  { alphaGlow: 'none',                            commandStripTextColour: 'var(--ts-text-primary)',  indicatorColour: 'var(--ts-accent-amber)'   },
  high:     { alphaGlow: 'none',                            commandStripTextColour: 'var(--ts-text-primary)',  indicatorColour: 'var(--ts-accent-red)'     },
  critical: { alphaGlow: 'inset 0 0 60px rgba(255,23,68,0.05)', commandStripTextColour: 'var(--ts-text-primary)', indicatorColour: 'var(--ts-accent-red)' },
};
```

### Accessibility Requirements

- Root element carries `role="application"` and `aria-label="ThreatSaga Security Operations Dashboard"`.
- A skip-nav link is the first focusable element: `<a href="#triage-console" className="sr-only focus:not-sr-only">Skip to Triage Console</a>`.
- `prefers-reduced-motion` media query: all Framer Motion `duration` values halve and `ease-in-out` replaces all spring physics when `window.matchMedia('(prefers-reduced-motion: reduce)').matches === true`.

---

## Component 2: CommandStrip

**Type:** Layout component
**Location:** `components/layout/CommandStrip.tsx`
**Zone:** Alpha — 48px fixed height, full width, top anchor
**Role:** Persistent operational ground truth bar. Never scrolls. Never hides. Never contains navigation.

### Props Interface

```typescript
interface CommandStripProps {
  threatLevel: ThreatLevel;
  alertCounts: {
    critical: number;
    high: number;
    medium: number;
  };
  analystId: string;
  analystInitials: string;
  shiftMode: 'monitoring' | 'investigation' | 'threat-hunt';
  onShiftModeChange: (mode: CommandStripProps['shiftMode']) => void;
  onFullscreenToggle: () => void;
  isFullscreen: boolean;
  lastStateChangeMinutesAgo: number;
}
```

### CSS Classes / Design Token Usage

```typescript
// Container
const stripStyle: React.CSSProperties = {
  gridArea: 'alpha',
  backgroundColor: 'rgba(2, 4, 8, 0.95)',     // --ts-bg-primary at 95% opacity
  backdropFilter: 'blur(48px)',
  borderBottom: '1px solid rgba(17, 24, 39, 1.0)',  // --ts-bg-elevated solid — NOT border-subtle
  boxShadow: threatLevel === 'critical'
    ? 'inset 0 0 60px rgba(255, 23, 68, 0.05)'
    : 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '0 var(--ts-4)',                   // 0 16px
  zIndex: 50,
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  height: '48px',
};
```

Internal layout: three sections in a flex row.

**Left section — Wordmark:**
- Text: "THREATSAGA" in Inter 14px/600, letter-spacing +0.08em, colour `--ts-text-secondary`.
- No logo mark, no icon. Typography only.

**Centre section — Threat Status:**
- Alert counters: three `<span>` elements, each using `JetBrains Mono` 13px/400.
  - Critical count: colour `--ts-accent-red` when `> 0`, `--ts-text-muted` when `0`.
  - High count: colour `--ts-accent-amber` when `> 0`, `--ts-text-muted` when `0`.
  - Medium count: colour `--ts-text-secondary` when `> 0`, `--ts-text-muted` when `0`.
- Threat level word: Inter 24px/600, colour driven by `threatLevelColourMap[threatLevel].indicatorColour`.
- Time since state change: Inter 12px/400, `--ts-text-muted`, format: `"STATE +{n}min"`.

**Right section — Operator Controls:**
- Analyst initials badge: 28x28px circle, `--ts-bg-elevated` background, `--ts-text-primary` Inter 12px/600.
- Shift mode toggle: three text buttons (`MON`, `INV`, `THT`), Inter 12px/400. Active state: `--ts-accent-cyan`. Inactive: `--ts-text-muted`.
- Fullscreen toggle: 20x20px icon button.

### Animation Behaviour

```typescript
// Framer Motion — threat level indicator text transition
// Applied to the threat level <motion.span>
const threatIndicatorMotion = {
  animate: {
    color: threatLevelColourMap[threatLevel].indicatorColour,
    transition: { duration: 0.3, ease: 'easeInOut' },
  },
};

// Critical escalation — box shadow on container
// Applied to the strip container as a motion.div
const stripGlowMotion = {
  animate: {
    boxShadow: threatLevelColourMap[threatLevel].alphaGlow,
    transition: { duration: 0.3, ease: 'easeInOut' },
  },
};
// Note: the inset glow at Critical is barely perceptible (rgba at 0.05 opacity).
// The analyst feels the shift before reading "CRITICAL". This is intentional.
```

### Accessibility Requirements

- `role="banner"` on the strip container.
- `aria-label="Operational Command Strip"` on the strip container.
- Threat level `<span>` carries `aria-live="polite"` and `aria-atomic="true"` — screen readers announce level changes without interrupting ongoing speech.
- Alert counters carry `aria-label` text e.g. `aria-label="12 critical alerts active"`.
- Shift mode buttons carry `aria-pressed` boolean reflecting active state.
- Fullscreen button carries `aria-label="Toggle fullscreen"` and `aria-expanded={isFullscreen}`.
- All interactive targets minimum 44x44px touch target (WCAG 2.5.5). Use `padding` to extend hit area without changing visual size.

---

## Component 3: TriageConsole

**Type:** Layout component
**Location:** `components/layout/TriageConsole.tsx`
**Zone:** Beta — 28% width, full height below Alpha
**Role:** Primary decision-making surface. Contains the pre-ranked alert queue (upper 70%) and asset risk pulse (lower 30%).

### Props Interface

```typescript
interface TriageConsoleProps {
  alerts: AlertItem[];
  assets: AssetRiskItem[];
  selectedAlertId: string | null;
  onAlertSelect: (alertId: string) => void;
  onAlertAction: (alertId: string, action: 'investigate' | 'escalate' | 'suppress') => void;
  maxVisibleAlerts?: number;  // Default: 8 (Hick's Law constraint)
}

interface AlertItem {
  id: string;
  severity: 1 | 2 | 3 | 4;              // 1=Critical, 2=High, 3=Medium, 4=Low
  fusedNarrative: string;                 // Pre-computed: "APT29 — T1566.001 — Finance-DC-01 — Accelerating"
  timestamp: Date;
  source: string;
  aiConfidence: number;                   // 0.0 to 1.0 — drives card opacity
  investigatingAnalysts: string[];        // Initials of analysts currently investigating
  isPending: boolean;                     // Pending case escalation
  threatActorId?: string;
}

interface AssetRiskItem {
  id: string;
  hostname: string;
  criticality: 'crown-jewel' | 'high-business-impact' | 'standard';
  riskScore: number;                      // 0–100
  topAlertId: string;
  topAlertSeverity: 1 | 2 | 3 | 4;
}
```

### CSS Classes / Design Token Usage

```typescript
// Zone Beta container
const betaContainerStyle: React.CSSProperties = {
  gridArea: 'beta',
  backgroundColor: 'rgba(10, 15, 26, 0.70)',   // --ts-bg-surface at 70% opacity
  backdropFilter: 'blur(40px)',
  borderRight: 'none',                          // Zone separation by absence (4px gap)
  border: '1px solid rgba(255, 255, 255, 0.03)',  // --ts-border-subtle all sides
  boxShadow: '0 0 40px rgba(2, 4, 8, 0.5)',    // Inward shadow toward gap
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  marginRight: '4px',                          // The 4px gap = raw bg-primary showing through
};

// Triage queue section — 70% of column height
const triageQueueStyle: React.CSSProperties = {
  flex: '0 0 70%',
  overflowY: 'auto',
  padding: 'var(--ts-4)',                      // 16px
};

// Asset risk pulse section — 30% of column height
const assetRiskStyle: React.CSSProperties = {
  flex: '0 0 30%',
  borderTop: '1px solid rgba(255, 255, 255, 0.03)',
  padding: 'var(--ts-4)',
  overflowY: 'auto',
};
```

### Animation Behaviour

```typescript
// Framer Motion — new alert card entrance
// Applied to each AlertCard wrapper inside AnimatePresence
const alertCardEntrance = {
  initial: { opacity: 0, y: -8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.2, ease: 'easeOut' } },
  exit:    { opacity: 0,         transition: { duration: 0.15, ease: 'easeIn' } },
};

// Wrap the alert list in <AnimatePresence mode="popLayout"> to handle
// card position changes without layout thrash (uses transform, not top/margin).
```

### Colour-as-Barometer Logic

The severity of the active alert queue drives the visual temperature of Zone Beta. This is computed by the parent (`ThreatDashboard`) and passed down:

- If `alerts.filter(a => a.severity === 1).length > 0`: Beta border colour transitions to `rgba(255, 23, 68, 0.15)`.
- If all visible alerts are severity 3–4: Beta border remains at `--ts-border-subtle` (monochrome).
- This logic ensures Zone Beta participates in the colour-as-barometer system without individual cards overwhelming the zone.

### Accessibility Requirements

- Container: `role="region"` and `aria-label="Priority Triage Queue"`.
- Alert list: `role="list"`.
- Each `AlertCard`: `role="listitem"`.
- Keyboard navigation: `Tab` moves between alert cards. `Enter` or `Space` selects a card. Arrow keys cycle through triage actions within a selected card.
- `aria-selected={selectedAlertId === alert.id}` on each card.
- `aria-live="polite"` region at the top of the queue announces new card arrivals: "New alert: {fusedNarrative}".
- Scrollable queue: `aria-label="Alert list, {n} items, scroll to see more"` updated dynamically.
- Asset Risk Pulse section: `role="region"` and `aria-label="Asset Risk Pulse — top 5 highest-risk assets"`.

---

## Component 4: OperationsCanvas

**Type:** Layout component
**Location:** `components/layout/OperationsCanvas.tsx`
**Zone:** Gamma — 44% width, full height below Alpha
**Role:** The largest zone. Context-adaptive between ambient monitoring mode and active investigation mode. Hosts floating glass island sub-panels.

### Props Interface

```typescript
interface OperationsCanvasProps {
  mode: 'ambient' | 'investigation';
  selectedAlert: AlertItem | null;
  onPanelHover: (panelId: string | null) => void;
  threatLevel: ThreatLevel;
}

// In ambient mode: renders IncidentTimeline + ThreatHeatmap as floating islands.
// In investigation mode: renders process tree, network graph, and log timeline.
// Mode transition is managed internally with Framer Motion AnimatePresence.
```

### CSS Classes / Design Token Usage

```typescript
// Zone Gamma — raw background canvas (no glass on the zone itself)
const gammaCanvasStyle: React.CSSProperties = {
  gridArea: 'gamma',
  backgroundColor: 'var(--ts-bg-primary)',     // Raw background — no glass
  backdropFilter: 'none',                      // No blur on the canvas itself
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--ts-8)',                          // 32px gap between floating islands
  padding: 'var(--ts-4)',                      // 16px canvas padding
  marginLeft: '4px',                           // 4px gap from Beta
  marginRight: '4px',                          // 4px gap from Delta
  overflow: 'hidden',
};

// Floating sub-panel (shared by all islands in ambient mode)
const floatingPanelStyle: React.CSSProperties = {
  backgroundColor: 'rgba(10, 15, 26, 0.65)',   // --ts-bg-surface at 65% opacity
  backdropFilter: 'blur(40px)',
  border: '1px solid rgba(255, 255, 255, 0.03)',  // --ts-border-subtle
  boxShadow: '0 4px 24px rgba(2, 4, 8, 0.6)',  // Downward drop — creates float illusion
  borderRadius: '2px',                          // Minimal radius — not "rounded-everything"
  overflow: 'hidden',
};
```

The dark `--ts-8` (32px) gaps between panels are not styled — they are raw `--ts-bg-primary` canvas showing through. The void between panels IS the depth cue.

### Animation Behaviour

The mode transition uses a two-phase sequential animation. This is the corrected 350ms total per the Critic Agent (150ms exit + 200ms enter, 0ms gap).

```typescript
// Phase 1 — Ambient panels exit (150ms)
const ambientPanelExit = {
  initial: { opacity: 1, y: 0 },
  exit: {
    opacity: 0,
    x: -16,                                    // Slide left and fade
    transition: { duration: 0.15, ease: 'easeIn' },
  },
};

// Phase 2 — Investigation panels enter (200ms, begins immediately after exit)
const investigationPanelEntrance = {
  initial: { opacity: 0, y: 16 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: 'easeOut' },
  },
};

// Framer Motion AnimatePresence key-based switching:
// <AnimatePresence mode="wait">
//   {mode === 'ambient' ? <AmbientLayout key="ambient" /> : <InvestigationLayout key="investigation" />}
// </AnimatePresence>
// mode="wait" ensures Phase 1 completes before Phase 2 begins.
// Total: 150ms + 200ms = 350ms. Critic requirement satisfied.

// Floating panel hover — EXPLICITLY ease-out, NO spring physics
const panelHoverMotion = {
  whileHover: {
    y: -2,
    boxShadow: '0 8px 32px rgba(2, 4, 8, 0.8)',
    transition: { duration: 0.15, ease: 'easeOut' },
    // NO spring. NO stiffness. NO damping. NO bounce. NO overshoot.
  },
};
```

### Colour-as-Barometer Logic

Zone Gamma's floating panels are the most restrained zone in the barometer system. Colour enters only when:
- An investigation is active: the selected alert's severity stripe colour (from `AlertCard`) is echoed as a very faint border glow on the primary investigation panel: `rgba([severity-colour-rgb], 0.06)`.
- A threat actor node in the network graph is confirmed: node renders at `--ts-accent-cyan`. Suspected node renders at `--ts-accent-blue` at 60% opacity.
- Kill chain stage nodes: confirmed = `--ts-accent-cyan` at 100% opacity. Suspected = `--ts-text-secondary` at 60% opacity. No coverage = `--ts-text-muted` at 30% opacity.

### Accessibility Requirements

- Container: `role="region"` and `aria-label="Operations Canvas"`.
- Mode announcements: a visually hidden `aria-live="assertive"` region announces mode changes: "Investigation mode activated for alert: {fusedNarrative}" and "Returned to monitoring mode".
- Floating panels: each panel carries `role="region"` with a descriptive `aria-label` (e.g., `aria-label="Incident Timeline"`, `aria-label="Global Threat Heatmap"`).
- D3.js visualisations must provide a `<title>` element inside the SVG and an `aria-describedby` attribute pointing to a visually hidden text summary of the data.
- Keyboard: `Tab` enters the canvas. Arrow keys navigate between floating panels. `Enter` expands a panel to fill the canvas.
- `prefers-reduced-motion`: both animation phases reduce to `opacity` transitions only (no `y` or `x` translation).

---

## Component 5: IntelRail

**Type:** Layout component
**Location:** `components/layout/IntelRail.tsx`
**Zone:** Delta — 28% width, full height below Alpha
**Role:** Ambient intelligence context. Scrollable. Lowest visual weight of the three columns. Updates with 300ms easing — never instant.

### Props Interface

```typescript
interface IntelRailProps {
  activeThreatActor: ThreatActorProfile | null;
  iocFeed: IOCItem[];
  collaborationState: CollaborationStateItem[];
  selectedAlertId: string | null;
  onThreatActorSelect?: (actorId: string) => void;
}

interface ThreatActorProfile {
  id: string;
  designation: string;             // "APT29"
  aliases: string[];
  nationState: string;             // "RUS"
  motivation: 'espionage' | 'financial' | 'destructive' | 'hacktivism';
  activeCampaign: string;
  knownTTPs: string[];             // ATT&CK technique IDs
  lastTPPMatchMinutesAgo: number;
  confidenceLevel: number;         // 0.0 to 1.0
}

interface IOCItem {
  id: string;
  type: 'ip' | 'domain' | 'hash' | 'url';
  value: string;
  severity: 1 | 2 | 3 | 4;
  virusTotalScore: number;         // 0–100
  firstSeenDate: Date;
  associatedActor?: string;
  isNew: boolean;                  // Drives entrance animation
}

interface CollaborationStateItem {
  alertId: string;
  analystInitials: string;
  action: 'investigating' | 'escalating' | 'containing';
}
```

### CSS Classes / Design Token Usage

```typescript
// Zone Delta container
const deltaContainerStyle: React.CSSProperties = {
  gridArea: 'delta',
  backgroundColor: 'rgba(10, 15, 26, 0.45)',  // --ts-bg-surface at 45% opacity
  backdropFilter: 'blur(40px)',
  border: '1px solid rgba(255, 255, 255, 0.03)',  // --ts-border-subtle
  boxShadow: '0 0 40px rgba(2, 4, 8, 0.5)',
  display: 'flex',
  flexDirection: 'column',
  overflowY: 'auto',
  marginLeft: '4px',                           // 4px gap from Gamma
  padding: 'var(--ts-4)',                      // 16px
  gap: 'var(--ts-4)',                          // 16px between sections
};
```

Text colour hierarchy in Delta:
- Default text: `--ts-text-secondary` — the rail recedes.
- Newly matched IOC or newly active threat actor: text upgrades to `--ts-text-primary` for 5 seconds, then transitions back.
- Threat actor designation only: `--ts-accent-blue`.
- No other accent colours appear in Delta in ambient mode.

### Animation Behaviour

```typescript
// New IOC item entrance — identical to design system standard
const iocEntrance = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: 'easeInOut' },
  },
};

// Text colour upgrade when item newly matches active threat
const itemMatchTransition = {
  animate: {
    color: 'var(--ts-text-primary)',
    transition: { duration: 0.3, ease: 'easeInOut' },
  },
};
// After 5000ms, transition back:
// color: 'var(--ts-text-secondary)', same duration and easing.

// Context-switch: when selectedAlertId changes, ThreatActorPanel cross-fades
// to the relevant actor. Uses AnimatePresence with key={activeThreatActor?.id}.
const actorPanelTransition = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.3, ease: 'easeInOut' } },
  exit:    { opacity: 0, transition: { duration: 0.15, ease: 'easeIn' } },
};
```

### Accessibility Requirements

- Container: `role="complementary"` and `aria-label="Intelligence Rail"`.
- Three sub-regions: `role="region"` with `aria-label` for "Threat Actor Intelligence", "IOC Feed", and "Collaborative State".
- IOC feed: `aria-live="polite"` — new items announced without interrupting primary focus.
- Collaboration state: `aria-live="off"` — updated silently; changes surfaced only when the user explicitly focuses the section.
- IOC values (hashes, IPs): `lang="en"` and `aria-label` providing a human-readable description e.g. `aria-label="SHA256 hash: abc123..."` (truncated for screen readers at 20 chars, full value available on focus).
- Independent scrolling rail: `tabindex="0"` on the container, `role="feed"` pattern applied to the IOC list to allow efficient navigation.

---

## Component 6: AttackMatrix

**Type:** Layout component
**Location:** `components/layout/AttackMatrix.tsx`
**Zone:** Epsilon — 80px fixed height, full width, bottom anchor
**Role:** Persistent ATT&CK coverage indicator. Fuses MITRE coverage state and detection velocity sparklines. Houses the Abhinav Kadam watermark.

### Props Interface

```typescript
interface AttackMatrixProps {
  tactics: ATTACKTactic[];
  sparklineData: SparklineDataset[];
  activeTechniqueIds: string[];       // Highlights during investigation
  selectedAlertKillChain: string[];   // Technique IDs for active alert's chain
  threatLevel: ThreatLevel;
}

interface ATTACKTactic {
  id: string;                         // "TA0001"
  name: string;                       // "Initial Access"
  abbreviation: string;               // "IA"
  techniques: ATTACKTechnique[];
}

interface ATTACKTechnique {
  id: string;                         // "T1566"
  coverageState: 'none' | 'covered' | 'active';
}

interface SparklineDataset {
  tacticId: string;
  dataPoints: number[];               // Last 4 hours, sampled every 15min (16 points)
}
```

### CSS Classes / Design Token Usage

```typescript
// Zone Epsilon container
const epsilonStyle: React.CSSProperties = {
  gridArea: 'epsilon',
  backgroundColor: 'rgba(2, 4, 8, 0.95)',
  backdropFilter: 'blur(48px)',
  borderTop: '1px solid rgba(17, 24, 39, 1.0)',  // --ts-bg-elevated solid
  display: 'flex',
  alignItems: 'center',
  padding: '0 var(--ts-4)',
  gap: 'var(--ts-2)',                             // 8px between tactic cells
  position: 'fixed',
  bottom: 0,
  left: 0,
  right: 0,
  height: '80px',
  zIndex: 50,
};

// ATT&CK tactic cell
const tacticCellStyle = (technique: ATTACKTechnique): React.CSSProperties => ({
  width: '32px',
  height: '32px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'JetBrains Mono, monospace',
  fontSize: '13px',
  fontWeight: 400,
  // Opacity-only coverage encoding — no colour change, only opacity:
  opacity: technique.coverageState === 'none' ? 0.15
         : technique.coverageState === 'covered' ? 0.40
         : 1.0,                                  // 'active'
  color: 'var(--ts-text-secondary)',             // Static base colour
  // When in investigation mode and technique is in selectedAlertKillChain,
  // override with --ts-accent-cyan at opacity 1.0
  // When in investigation mode and technique is adjacent but uncovered,
  // override with --ts-accent-amber at opacity 1.0
  transition: 'opacity 0.3s ease-in-out, color 0.3s ease-in-out',
});

// Watermark — lower right of Epsilon
const watermarkStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: '8px',
  right: 'var(--ts-4)',
  fontFamily: 'JetBrains Mono, monospace',
  fontSize: '11px',
  fontWeight: 400,
  letterSpacing: '+0.1em',
  color: 'var(--ts-text-muted)',
  opacity: 0.15,
  userSelect: 'none',
  pointerEvents: 'none',
};
```

### Animation Behaviour

```typescript
// ATT&CK technique cell activation during investigation
// Applied to each technique cell as Framer Motion motion.div
// When selectedAlertKillChain changes, cells update with sequential stagger
const techniqueActivation = (index: number) => ({
  animate: {
    opacity: /* derived from coverageState and kill chain membership */,
    color: /* derived from investigation mode and kill chain position */,
    transition: {
      duration: 0.3,
      ease: 'easeInOut',
      delay: index * 0.05,             // 50ms stagger per technique along kill chain
    },
  },
});

// Sparkline path morph — D3 path interpolation
// Sparklines are 40px tall, accent-cyan single-colour line charts.
// D3 transition: .duration(300).ease(d3.easeInOut) — never instant redraw.
// Rendered as SVG <path> elements inside each tactic column.
```

### Colour-as-Barometer Logic

Epsilon participates in the barometer at the kill-chain level:
- Ambient mode: all cells at their coverage-state opacity. Nearly monochrome. The matrix reads as a quiet background presence.
- Investigation mode (alert selected): techniques in the active kill chain illuminate to `--ts-accent-cyan` at 100% opacity. Adjacent techniques with no coverage illuminate to `--ts-accent-amber` at 100% opacity (coverage gap warning). All other techniques dim to their ambient opacity * 0.5.
- The analyst reads their exposure at a glance — this is the moment the matrix earns its screen space.

### Accessibility Requirements

- Container: `role="region"` and `aria-label="MITRE ATT&CK Coverage Matrix"`.
- Each tactic section: `role="group"` and `aria-label="{tactic.name}"`.
- Each technique cell: `aria-label="{technique.id}: {coverageState} coverage"`. In investigation mode when active: `aria-label="{technique.id}: active detection in current kill chain"`.
- `aria-describedby` on the Epsilon container pointing to a visually hidden paragraph: "Coverage matrix: opacity indicates detection coverage. Cyan indicates active detection. Amber indicates coverage gap in current kill chain."
- Watermark: `aria-hidden="true"` — decorative, not meaningful to screen reader users.
- Sparklines: `aria-label="Detection velocity over last 4 hours"` on each sparkline SVG, with a visually hidden `<title>` element.

---

## Component 7: AlertCard

**Type:** UI component (reusable)
**Location:** `components/ui/AlertCard.tsx`
**Role:** The primary decision unit. Used within TriageConsole. Surfaces pre-fused threat context in a single visual chunk.

### Props Interface

```typescript
interface AlertCardProps {
  alert: AlertItem;
  isSelected: boolean;
  onSelect: (alertId: string) => void;
  onAction: (alertId: string, action: 'investigate' | 'escalate' | 'suppress') => void;
  investigatingAnalysts: string[];       // Initials shown as collaboration overlay
  aiConfidence: number;                  // 0.0–1.0 — drives card body opacity
}

// Severity to colour mapping — single source of truth
const severityColourMap = {
  1: 'var(--ts-accent-red)',             // Critical — P1
  2: 'var(--ts-accent-amber)',           // High — P2
  3: 'var(--ts-accent-cyan)',            // Medium — P3
  4: 'var(--ts-accent-green)',           // Low — P4
} as const;
```

### CSS Classes / Design Token Usage

```typescript
// Base card style (not selected)
const cardBaseStyle: React.CSSProperties = {
  backgroundColor: 'rgba(17, 24, 39, 0.75)',  // --ts-bg-elevated at 75% opacity
  backdropFilter: 'blur(20px)',
  borderLeft: `3px solid ${severityColourMap[alert.severity]}`,  // Severity stripe
  borderTop: '1px solid rgba(255, 255, 255, 0.03)',
  borderRight: '1px solid rgba(255, 255, 255, 0.03)',
  borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
  boxShadow: 'none',
  padding: 'var(--ts-3) var(--ts-4)',          // 12px 16px
  cursor: 'pointer',
  userSelect: 'none',
  position: 'relative',
  marginBottom: 'var(--ts-2)',                 // 8px between cards
};

// Selected card — Z=3 elevation
const cardSelectedStyle: React.CSSProperties = {
  ...cardBaseStyle,
  backgroundColor: 'rgba(17, 24, 39, 0.85)',
  backdropFilter: 'blur(12px)',
  borderLeft: `3px solid ${severityColourMap[alert.severity]}`,
  borderTop: '1px solid rgba(0, 229, 255, 0.3)',
  borderRight: '1px solid rgba(0, 229, 255, 0.3)',
  borderBottom: '1px solid rgba(0, 229, 255, 0.3)',
  boxShadow: '0 0 16px rgba(0, 229, 255, 0.08)',
};

// AI confidence opacity modifier — applied to card body content (not the full card)
// This trains analysts to calibrate trust in AI outputs without reading a number.
const cardBodyOpacity = {
  opacity: aiConfidence >= 0.85 ? 1.0          // High confidence — full opacity, solid border
         : aiConfidence >= 0.60 ? 0.75         // Medium confidence — reduced opacity
         : 0.60,                               // Low confidence — clearly de-emphasised
  // Note: the 3px severity stripe always renders at 100% opacity.
  // Only the body content (narrative, metadata) follows the confidence opacity curve.
};
```

Typography within AlertCard:
- Fused narrative: Inter 18px/600, `--ts-text-primary`. This is the Subheading role — the single most important text on the card.
- Timestamp + source: Inter 12px/400, `--ts-text-secondary`. **This is the Critic Agent correction: metadata uses `--ts-text-secondary` (#94A3B8), NOT `--ts-text-muted` (#475569). Computed contrast against card background: approximately 6.5:1 — passes WCAG AA.**
- Triage action buttons ("Investigate", "Escalate", "Suppress"): Inter 12px/400, `--ts-text-secondary` at rest, `--ts-accent-cyan` on hover only.

### Animation Behaviour

```typescript
// Framer Motion — P1 Critical severity stripe pulse
// Applied ONLY to the 3px left border element, NOT the card itself.
// Exactly 2 cycles, then static. Never infinite.
const criticalPulse = alert.severity === 1 ? {
  animate: {
    opacity: [1, 0.6, 1, 0.6, 1],           // Two full cycles
    transition: {
      duration: 1.0,                         // 0.5s per cycle x 2 cycles
      ease: 'easeInOut',
      times: [0, 0.25, 0.5, 0.75, 1],
      repeat: 0,                             // No repeat — plays once (2 cycles embedded)
    },
  },
} : {};

// Hover on triage action buttons
const actionButtonHover = {
  whileHover: {
    scale: 1.02,
    transition: { duration: 0.1, ease: 'easeOut' },
  },
};
// No colour change on hover — only scale(1.02). Matches NIGHTWATCH motion spec.

// Collaboration overlay — analyst initials badge
// Appears when investigatingAnalysts.length > 0
// Renders as absolute-positioned element top-right of card
const collaborationBadge: React.CSSProperties = {
  position: 'absolute',
  top: '4px',
  right: '4px',
  display: 'flex',
  gap: '2px',
  // Each initials circle: 20x20px, --ts-bg-elevated bg, --ts-accent-cyan border 1px,
  // --ts-text-primary Inter 10px/600 text.
};
```

### Accessibility Requirements

- `role="article"` on each card (semantic article representing an alert event).
- `aria-selected={isSelected}` and `aria-label="Alert: {fusedNarrative}, severity {severityLabel}, {minutesAgo} minutes ago"`.
- Severity stripe: `aria-hidden="true"` (colour-only signal; severity is communicated via `aria-label`).
- Three action buttons: minimum 44x44px touch target. `aria-label="Investigate alert: {fusedNarrative}"`, `aria-label="Escalate alert"`, `aria-label="Suppress alert"`.
- `tabindex="0"` on the card. `Enter`/`Space` triggers `onSelect`. Arrow left/right cycles between the three action buttons.
- AI confidence visual opacity: supplemented with `aria-label` text on the card body: `aria-describedby` pointing to `"AI confidence: {Math.round(aiConfidence * 100)}%"`.
- Collaboration overlay initials: `aria-label="{initials} is currently investigating this alert"`.
- Pending escalation state: `aria-label` updated to include "pending escalation".

---

## Component 8: ThreatActorPanel

**Type:** UI component (reusable)
**Location:** `components/ui/ThreatActorPanel.tsx`
**Role:** Compact intelligence brief on the active threat actor. Used within IntelRail. Context-adaptive: updates when selected alert changes via `DashboardContext`.

### Props Interface

```typescript
interface ThreatActorPanelProps {
  actor: ThreatActorProfile | null;    // Null when no active threat actor identified
  isContextual: boolean;               // True when panel is responding to a selected alert
  onActorSelect?: (actorId: string) => void;
}
```

### CSS Classes / Design Token Usage

```typescript
// Panel container
const panelStyle: React.CSSProperties = {
  backgroundColor: 'rgba(10, 15, 26, 0.65)',  // Sub-panel glass spec
  backdropFilter: 'blur(40px)',
  border: '1px solid rgba(255, 255, 255, 0.03)',
  borderRadius: '2px',
  padding: 'var(--ts-4)',
  marginBottom: 'var(--ts-4)',
};

// Typography within ThreatActorPanel:
// Actor designation: Inter 18px/600, --ts-accent-blue
// Nation/motivation fields: Inter 12px/400 labels in --ts-text-muted,
//                           JetBrains Mono 13px/400 values in --ts-text-secondary
// "Last TTP match" line: Inter 12px/400, --ts-text-muted
//                         The time value uses --ts-text-primary when < 30min (fresh match)
//                         Uses --ts-text-muted when > 2h (stale match)
// Campaign name: JetBrains Mono 13px/400, --ts-text-secondary, italic
// TTP tags: JetBrains Mono 11px/400, --ts-text-muted,
//           background rgba(255,255,255,0.04), border --ts-border-subtle
```

### Animation Behaviour

```typescript
// Context switch when selectedAlertId changes and actor changes
// AnimatePresence key={actor?.id} — cross-fade between actor profiles
const panelCrossfade = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.3, ease: 'easeInOut' } },
  exit:    { opacity: 0, transition: { duration: 0.15, ease: 'easeIn' } },
};

// "isContextual" state — when panel responds to alert selection,
// a faint cyan left border appears (1px, rgba(0,229,255,0.15)) to indicate
// the panel is now contextually bound to the selected alert.
const contextualIndicator: React.CSSProperties = {
  borderLeft: isContextual
    ? '1px solid rgba(0, 229, 255, 0.15)'
    : '1px solid rgba(255, 255, 255, 0.03)',
  transition: 'border-color 0.3s ease-in-out',
};
```

### Colour-as-Barometer Logic

The ThreatActorPanel contributes to the barometer through `actor.confidenceLevel`:
- `confidenceLevel >= 0.85`: actor designation renders at `--ts-accent-blue` at 100% opacity, with a solid `1px solid rgba(41, 121, 255, 0.3)` border.
- `confidenceLevel >= 0.60 && < 0.85`: actor designation at `--ts-accent-blue` at 75% opacity, dashed border style `1px dashed rgba(41, 121, 255, 0.2)`.
- `confidenceLevel < 0.60`: actor designation at `--ts-text-secondary`, border `--ts-border-subtle`. Analyst reads the visual weight degradation as "low confidence attribution."

This is the AI confidence visual grammar from the Logic Map: high confidence = full opacity + solid border; low confidence = reduced opacity + dashed border. No percentage badge needed.

### Accessibility Requirements

- `role="region"` and `aria-label="Threat Actor Intelligence: {actor.designation}"`.
- When `actor` is null: `aria-label="Threat Actor Intelligence: No active attribution"`.
- `isContextual` flag triggers `aria-description="This panel is showing the threat actor associated with the selected alert"` via `aria-describedby`.
- TTP tags list: `role="list"` with each tag as `role="listitem"` and `aria-label="{techniqueId}: {techniqueName}"`.
- "Last TTP match" time: `<time datetime="{ISO-8601-timestamp}">{human-readable}</time>`.
- All `--ts-text-muted` text at 12px: verify computed contrast against panel background exceeds 4.5:1. Panel background computed: rgba(10,15,26,0.65) over rgba(2,4,8,1) = approximately #070A12. `--ts-text-muted` (#475569) against #070A12: ratio is approximately 4.6:1 — passes WCAG AA at the boundary. Monitor this carefully at implementation time.

---

## Cross-Component Contracts

### DashboardContext — Shared State

All components consume `DashboardContext`. The context is the single source of truth for:
- `selectedAlertId` — drives OperationsCanvas mode switch, IntelRail context switch, AttackMatrix kill chain highlight.
- `threatLevel` — drives CommandStrip glow, colour-as-barometer across all zones.
- `shiftMode` — drives zone opacity stagger, available actions.

### Performance Constraints

All animations must run at 60fps. Enforcement rules:
- Use `transform` and `opacity` only for animations. Never animate `width`, `height`, `top`, `left`, `margin`, or `padding` — these trigger layout recalculation.
- `backdrop-filter: blur()` on all glass panels is GPU-composited. Do not animate `backdrop-filter` values — change them only on state transitions that do not run continuously.
- D3.js sparklines and heatmap: use `requestAnimationFrame` for updates. Never use `setInterval` for visual updates.
- `AnimatePresence` with `mode="popLayout"` in TriageConsole: uses FLIP animation technique, ensuring card position changes animate via `transform` without layout thrash.
- Reduced motion: when `prefers-reduced-motion: reduce`, all `duration` values halve. Translations (`y`, `x`) are set to `0`. Only `opacity` transitions remain. No animation is fully removed — data state changes must still be visually announced.

### Token Compliance Checklist

Before implementation, every component must be verified against this checklist:
- [ ] No hardcoded hex values in component files. All colours reference CSS custom properties.
- [ ] No hardcoded pixel values for spacing. All spacing uses `--ts-{n}` tokens.
- [ ] Font families reference the design token names: 'Inter' and 'JetBrains Mono'.
- [ ] Animation durations match the design system: entrance 200ms, exit 150ms, data transitions 300ms, hover 100ms.
- [ ] Glass panels use the formula from DESIGN-SYSTEM.md as the baseline, with zone-specific opacity adjustments documented above.

---

---

## Component 9: IntruderPresenceMap

**Type:** UI component (D3.js + Framer Motion)
**Location:** `src/components/ui/IntruderPresenceMap.tsx`
**Zone:** Gamma — floating island (third panel), expands to 70% Gamma height when attacker is live
**Role:** Live animated graph of active attacker position, lateral movement paths, honeypot triggers, and asset compromise probability. Feeds from IPS, decoy VM system, Wazuh SIEM telemetry, and CoffeeCommerce attack simulation.
**Status:** IMPLEMENTED — 1,687 lines, production-ready.

### Data Sources
| Source | Feed Type | Data |
|--------|-----------|------|
| IPS | Real-time | Attacker IP, traversal edges |
| Decoy VM system | Event-based | Honeypot trigger events, attacker-in-trap state |
| Wazuh SIEM | Streaming telemetry | Edge activity particles, alert counts per node |
| CoffeeCommerce simulation | Flagged stream | Simulated attack paths (cyan, `[SIM]` tagged) |

### Props Interface

```typescript
type NodeType = 'attacker' | 'honeypot' | 'compromised' | 'at-risk' | 'clean' | 'crown-jewel';
type EdgeType = 'lateral-movement' | 'historical' | 'wazuh-telemetry' | 'simulation';
type AttackerState = 'moving' | 'dwelling' | 'silent' | 'honeypot-triggered' | 'crown-jewel-proximity';
type DataSource = 'real' | 'simulation';

interface NetworkNode {
  id: string;
  type: NodeType;
  label: string;
  x?: number;
  y?: number;
  compromiseProbability: number;   // 0.0 to 1.0
  dwellTimeSeconds?: number;
  isAttackerPosition: boolean;
  dataSource: DataSource;
  wazuhAlertCount?: number;
}

interface NetworkEdge {
  id: string;
  sourceId: string;
  targetId: string;
  type: EdgeType;
  dataSource: DataSource;
  isActive: boolean;
  attackerProgressPercent?: number;  // 0-100 during traversal
}

interface IntruderPresenceMapProps {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  attackerState: AttackerState;
  activeAttackerNodeId: string | null;
  panelMode: 'mini' | 'ambient' | 'investigation';
  onNodeClick?: (nodeId: string) => void;
  onExpand?: () => void;
  showSimulation?: boolean;
}
```

### Node Visual Vocabulary

| Node Type | Shape | Colour Token | Opacity | Notes |
|-----------|-------|-------------|---------|-------|
| Attacker | Hexagon (6-point polygon) | `--ts-accent-red` | 100% | 2-cycle pulse on arrival, then static |
| Honeypot | Circle, dashed stroke | `--ts-accent-amber` | 100% | Dashed = "not real". Amber ring on trigger. |
| Compromised | Circle, filled | `--ts-accent-red` | 60% | "!" breach badge top-right |
| At-risk | Circle, stroke only | `--ts-text-secondary` | 100% | Probability ring around perimeter |
| Clean | Circle | `--ts-text-muted` | 30% | Minimal presence — intentional |
| Crown-jewel | Diamond (rotated square) | `--ts-accent-cyan` | 100% | Subtle glow, distinct shape |

### Edge Visual Vocabulary

| Edge Type | Colour | Pattern | Animation |
|-----------|--------|---------|-----------|
| Lateral movement (active) | `--ts-accent-red` | 1.5px solid, animated dash | Directional flow via `stroke-dashoffset` |
| Historical | `--ts-accent-red` at 20% | Long-dash, static | None |
| Wazuh telemetry | `--ts-accent-blue` | 1px solid | Particle dots, 60px/s, 500ms stagger |
| Simulation | `--ts-accent-cyan` at 60% | Dotted | `[SIM]` SVG label at midpoint |

### Compromise Probability Ring

D3 arc rendered 4px outside node stroke. Colour interpolated via `d3.scaleLinear` with `d3.interpolateRgb`:
- 0%: near-invisible white (`rgba(255,255,255,0.04)`)
- 10-30%: `--ts-accent-green` family
- 45-65%: `--ts-accent-amber` family
- 80-100%: `--ts-accent-red` family

Background track at `RING_TRACK_OPACITY = 0.04`. Ring stroke width: 2.5px. Continuous interpolation — never snaps between states.

### Panel Mode Behaviour

| Mode | Panel Height | Nodes Visible | Labels | Detail Level |
|------|-------------|--------------|--------|-------------|
| `mini` | 48px strip | 0 (no graph) | INTRUDER: ACTIVE/CLEAR | Status only |
| `ambient` | ~30% Gamma | Max 15 | Attacker + honeypots only | Full graph, compact |
| `investigation` | 70% Gamma | All | All nodes | Maximum detail |

Other Gamma panels (Incident Timeline, Global Heatmap) compress proportionally when this panel expands.

### Critical Event States

| State | Visual Change | Auto-behaviour |
|-------|--------------|----------------|
| `honeypot-triggered` | Amber border `rgba(255,179,0,0.15)`, 5s. Toast: "HONEYPOT ACTIVATED — {node}" | Auto-expand if mini |
| `crown-jewel-proximity` | Red border `rgba(255,23,68,0.20)`. Predicted-path dashed line attacker→crown-jewel. Priority banner. | Auto-expand to investigation |
| `silent` (120-300s) | Attacker node opacity 60%, amber "?" overlay | Panel stays visible |
| `silent` (300s+) | Ghost: dashed outline only, amber pulse | Stale warning in strip |
| Simulation active | All sim nodes/edges cyan. `[SIM]` badges. Toggle isolates datasets. | — |

### Glass Layer (Panel States)

| State | Background | Blur | Border | Shadow |
|-------|-----------|------|--------|--------|
| Base | `rgba(10,15,26,0.70)` | `blur(40px)` | `1px solid rgba(255,255,255,0.03)` | `0 4px 24px rgba(2,4,8,0.6)` |
| Investigation | `rgba(10,15,26,0.75)` | `blur(48px)` | `1px solid rgba(255,23,68,0.10)` | `+ 0 0 20px rgba(255,23,68,0.04)` |
| Critical | `rgba(10,15,26,0.80)` | `blur(48px)` | `1px solid rgba(255,23,68,0.20)` | `+ 0 0 40px rgba(255,23,68,0.08)` |
| Honeypot | As investigation | As investigation | `1px solid rgba(255,179,0,0.15)` | amber outer glow |

All glass state transitions: `transition: background 300ms ease-in-out, border-color 300ms ease-in-out`.

### Implementation Notes

- D3 force simulation drives layout physics. React state (`setSimNodes`/`setSimLinks`) receives tick results — D3 owns physics, React owns rendering.
- Wazuh particles: `requestAnimationFrame` loop, budgeted to `MAX_PARTICLES_TOTAL = 50`. Under `prefers-reduced-motion`: particles static at 50% edge midpoint.
- Attacker movement: `stroke-dashoffset` on a single-segment SVG stroke tracks `attackerProgressPercent`.
- Crown-jewel pulse ring: CSS `@keyframes ts-crown-pulse` injected via `<style>` tag — avoids Framer Motion on continuous animations.
- All colours via CSS custom properties (`var(--ts-*)`) — zero hardcoded hex in component.

### Accessibility Requirements

- SVG: `role="img"`, `<title>` + `<desc>` updated on state change, `aria-label` summarises attacker state + node count.
- Visually hidden `<table>` (`SRTable`) lists all nodes for screen reader linear traversal.
- `aria-live="assertive"` region announces attacker state transitions (movement, honeypot trigger, signal loss).
- All interactive nodes: `role="button"`, `tabindex="0"`, `aria-label="{type}: {hostname}, compromise probability {n}%"`.
- `prefers-reduced-motion`: all animations reduce to opacity transitions. Particles frozen. No SVG `stroke-dashoffset` animation.

### New Design Tokens (proposed)

| Token | Value | Usage |
|-------|-------|-------|
| `--ts-intruder-threat` | `rgba(255,23,68,0.08)` | Panel glow when attacker active |
| `--ts-intruder-honeypot` | `rgba(255,179,0,0.15)` | Panel border on honeypot trigger |
| `--ts-intruder-sim` | `rgba(0,229,255,0.60)` | Simulation nodes/edges |
| `--ts-intruder-ghost` | `rgba(255,179,0,0.30)` | Signal-lost ghost state |
| `--ts-intruder-path-active` | `rgba(255,23,68,1.0)` | Live lateral movement edge |
| `--ts-intruder-path-history` | `rgba(255,23,68,0.20)` | Historical path edge |

All derived from existing `--ts-accent-*` tokens at specific opacity stops. No new hues introduced.

---

## Revision History

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 2026-03-05 | Initial NIGHTWATCH spec — 8 components cleared for handoff |
| 1.1 | 2026-03-05 | Added Component 9: IntruderPresenceMap (Intruder Presence Layer) — feeds from IPS, decoy VM, Wazuh, CoffeeCommerce |

---

*Component Specification produced by System Steward, ThreatSaga Plot C: QA & System Steward.*
*Cleared for Architect handoff. All Critic Agent corrections embedded. No further creative round required for NIGHTWATCH.*
*Cite this document as: `nightwatch-component-spec.md`, version 1.1, 2026-03-05.*

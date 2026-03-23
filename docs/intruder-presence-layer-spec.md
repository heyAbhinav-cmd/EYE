# ThreatSaga — Intruder Presence Layer
**Version:** 1.1
**Date:** 2026-03-05
**Scope:** Integration specification for the live attacker tracking visualisation in Zone Gamma.
**Component:** `src/components/ui/IntruderPresenceMap.tsx` (1,687 lines, production-ready)
**Design source:** `docs/agent-outputs/creative/intruder-presence-layer-spec.md`
**Component spec:** `docs/agent-outputs/qa/nightwatch-component-spec.md` — Component 9

---

## What It Is

The Intruder Presence Layer is a live, animated network graph embedded as a floating island in Zone Gamma of the NIGHTWATCH dashboard. It answers one question in real time:

> **Where is the attacker right now, and what is their likely next move?**

No other SOC dashboard visualises an active attacker as a moving entity within the network topology. This panel is ThreatSaga's most differentiated feature.

---

## Data Sources

| Source | Event Type | What It Drives |
|--------|-----------|----------------|
| **IPS** (Suricata) | `alert` | Attacker IP identification, initial node creation |
| **Intruder Tracker** | `intruder_movement` | Edge creation, attacker node movement between assets |
| **Decoy VM System** | `decoy_trigger` | Honeypot state change, amber panel event, toast |
| **Wazuh Agent** | `endpoint_event` | Wazuh telemetry edge particle density, node risk score updates |
| **Threat Engine** | `asset_risk_update` | Compromise probability ring fill per node |
| **CoffeeCommerce Simulator** | All above with `data_source: 'simulation'` | Cyan visual variant, `[SIM]` badge |

All events follow the schemas defined in `telemetry-contracts.md`. The component itself has no direct sensor coupling — it consumes normalised events from the WebSocket stream.

---

## Event → Visual Mapping

### Alert Event → Node Appears

When an `alert` event arrives with `session_id` set:
1. Look up or create a `NetworkNode` for `alert.asset`
2. If `alert.confidence >= 0.80` and no attacker position exists: create attacker node at this asset
3. Push node state update to `IntruderPresenceMap`

### Intruder Movement Event → Edge Drawn + Attacker Moves

```
intruder_movement received
        │
        ├─ from_asset node found or created
        │
        ├─ to_asset node found or created
        │
        ├─ Edge created: type = 'lateral-movement', isActive = true
        │
        └─ Attacker particle animation begins along edge
                attackerProgressPercent: 0 → 100 over 1.3s
                At 100%: from_asset becomes 'historical', to_asset becomes attacker position
```

When `is_confirmed === false`, edge renders as suspected (60% opacity, dashed with longer gaps).

### Decoy Trigger Event → Honeypot State

```
decoy_trigger received
        │
        ├─ Honeypot node found by decoy_id
        │
        ├─ Node type changes: 'honeypot' → 'honeypot-triggered' (amber ring expands)
        │
        ├─ attackerState → 'honeypot-triggered'
        │
        ├─ Panel glass transitions to amber-tinted spec
        │
        ├─ Toast notification fires: "HONEYPOT ACTIVATED — {decoy_id}"
        │
        └─ If panelMode === 'mini': auto-expand to 'ambient'
```

### Asset Risk Update → Probability Ring

```
asset_risk_update received
        │
        └─ Find node by asset hostname
                └─ compromiseProbability = event.compromise_probability
                        └─ D3 arc animates from current to new value over 300ms
                                Colour interpolated green → amber → red
```

---

## Node Visual Reference

### Attacker Node
```
        ⬡           Hexagon (6-point polygon)
      ⬡ ⬡          --ts-accent-red fill
    ⬡   ⬡          2-cycle opacity pulse on arrival [1.0, 0.6, 1.0, 0.6, 1.0]
      ⬡ ⬡          Then static
        ⬡           radius = 12px circumscribed
                    Drop shadow: 0 0 12px rgba(255,23,68,0.4)
```

### Honeypot / Decoy VM Node
```
      ╌ ╌           Circle with dashed stroke
    ╌     ╌         --ts-accent-amber stroke
    ╌     ╌         stroke-dasharray: "4 3"
      ╌ ╌           radius = 9px
                    Fill: rgba(255,179,0,0.08) — barely visible

    On trigger:
      ╌ ╌           Two expanding amber rings (scale 1→2.5, opacity 1→0)
    ╌╌╌╌╌╌╌         ring-1 at 400ms, ring-2 at 700ms
    ╌╌╌╌╌╌╌         Both rings animate exactly once (no infinite loop)
      ╌ ╌
```

### Compromised Asset Node
```
      ●             Circle, --ts-accent-red fill at 60% opacity
    ● ● ●           radius = 10px
      ●             "!" badge: 8x8px circle, --ts-accent-red fill,
      ▲             white "!" at 10px, top-right of node
```

### At-Risk Asset Node
```
    ╍─────╍         Circle, --ts-text-secondary stroke
    │     │         radius = 10px
    │     │         Probability ring (D3 arc) 4px outside stroke
    ╍─────╍         green → amber → red based on compromiseProbability

    probability = 0.65:
    ╍──────────╍    Ring filled ~65% in amber/red gradient
    ╌╌╌╌╌╌╌╌╌╌╌     Faint background track (10% opacity)
```

### Clean Asset Node
```
      ○             Circle, --ts-text-muted stroke at 30% opacity
    ○   ○           radius = 7px
      ○             No ring, no fill — minimal presence
```

### Crown-Jewel Asset Node
```
      ◆             Diamond (rotated square, 45deg)
    ◆   ◆           --ts-accent-cyan fill
      ◆             radius = 11px
                    Subtle glow: filter drop-shadow(0 0 6px rgba(0,229,255,0.3))
                    CSS @keyframes ts-crown-pulse: expanding rings, infinite
```

---

## Edge Visual Reference

### Lateral Movement (Active)
```
─ ─ ─ ─ ─ ─ ─►    --ts-accent-red, 1.5px stroke
                    stroke-dasharray: "6 4"
                    SVG <animate> on stroke-dashoffset: direction = movement direction
                    Attacker particle: 6px red circle travelling along path
```

### Historical Path (Visited)
```
- - - - - - - -    --ts-accent-red at 20% opacity, 1px stroke
                    stroke-dasharray: "12 6" (longer gaps)
                    No animation — static record of where attacker has been
```

### Wazuh Telemetry Edge
```
───────────────    --ts-accent-blue, 1px solid stroke
      ●            4px blue particles, 60px/s speed
   ●               500ms stagger between particles
      ●            Max 50 particles total across all edges
```

### CoffeeCommerce Simulation Edge
```
· · · · · · · ·    --ts-accent-cyan at 60% opacity, 1px dotted
  [SIM]             SVG text label at edge midpoint, 10px JetBrains Mono
```

---

## Panel Mode Behaviour

### Mini Mode (48px strip)

```
┌──────────────────────────────────────────────┐
│ ⬡  INTRUDER: ACTIVE  3 nodes  2 edges  ●    │  48px
└──────────────────────────────────────────────┘
│                                              │
│ (No graph visible. Click to expand.)         │
```

Dot: green pulse when no attacker, red pulse when attacker active, amber when signal lost.

### Ambient Mode

Gamma zone layout with three floating islands:

```
┌─────────────────────────────────────┐
│ INCIDENT TIMELINE                   │  ~25% Gamma height
│ (floating island)                   │
└─────────────────────────────────────┘
                 32px gap
┌─────────────────────────────────────┐
│ INTRUDER PRESENCE LAYER             │  ~40% Gamma height
│ [D3 graph — max 15 nodes]           │
└─────────────────────────────────────┘
                 32px gap
┌─────────────────────────────────────┐
│ GLOBAL THREAT HEATMAP               │  ~25% Gamma height
│ (floating island)                   │
└─────────────────────────────────────┘
```

### Investigation Mode (Attacker Live)

```
┌─────────────────────────────────────┐
│ INCIDENT TIMELINE    ──── [48px]    │  collapsed to summary strip
└─────────────────────────────────────┘
                 32px gap
┌─────────────────────────────────────┐
│                                     │
│ INTRUDER PRESENCE LAYER             │  70% Gamma height
│ [D3 graph — all nodes, full labels] │
│                                     │
└─────────────────────────────────────┘
                 (Heatmap hidden)
```

---

## Critical Event States

### State: honeypot-triggered

```
Panel glass:    border → rgba(255,179,0,0.15)  [300ms transition]
Toast:          ┌─────────────────────────────────┐
                │ HONEYPOT ACTIVATED              │
                │ DEC-SSH-01 · credential_probe   │
                │ 185.231.44.11 · 12:22:10Z       │
                └─────────────────────────────────┘
                fadeIn 200ms, visible 8s, fadeOut 150ms

Auto-expand:    If panelMode === 'mini' → expand to 'ambient'
```

### State: crown-jewel-proximity

```
Panel glass:    border → rgba(255,23,68,0.20)
                box-shadow + 0 0 40px rgba(255,23,68,0.08)

Priority banner:
                ┌─────────────────────────────────┐
                │ CRITICAL PROXIMITY              │
                │ DB-CROWN-01 at risk             │
                └─────────────────────────────────┘

Predicted path: Dashed red line from attacker node to crown-jewel node
                stroke-dasharray: "8 4", --ts-accent-red at 40% opacity
                No animation — static prediction

Auto-expand:    If panelMode !== 'investigation' → expand to 'investigation'
Threat level:   Recommend escalation to CommandStrip (callback to parent)
```

### State: silent (signal lost)

```
T+0 to 120s:   Full opacity, normal state
T+120 to 300s: opacity 60%, amber "?" overlay on attacker node
               Mini indicator: "SIGNAL UNCERTAIN"
T+300s+:       Ghost state: attacker node dashed outline only, amber pulse
               Mini indicator: "SIGNAL LOST"
T+600s:        Session auto-close. Remove ghost node. Panel returns to ambient state.
```

### Real vs Simulation

```
Real event:     Red colour family. No badge. Normal visual weight.
Sim event:      Cyan colour family. [SIM] badge on edges. Node labels italicised.

Dual-mode:      Both real and sim events render simultaneously.
                Toggle: showSimulation prop hides/shows cyan layer.
                Real alerts always visible — simulation never occludes real data.
```

---

## Integration with OperationsCanvas

`IntruderPresenceMap` is rendered inside `OperationsCanvas` as the third floating island:

```typescript
// In OperationsCanvas.tsx
const gammaIslands = [
  <IncidentTimeline key="timeline" mode={mode} />,
  <IntruderPresenceMap
    key="intruder"
    nodes={intruderNodes}
    edges={intruderEdges}
    attackerState={attackerState}
    activeAttackerNodeId={activeAttackerNodeId}
    panelMode={derivedPanelMode}
    onExpand={() => setFocusedPanel('intruder')}
    showSimulation={showSimulation}
  />,
  <GlobalThreatHeatmap key="heatmap" mode={mode} />,
];
```

When `focusedPanel === 'intruder'`, `OperationsCanvas` sets `panelMode='investigation'` and compresses other islands using CSS `flex` proportions — no layout shift, only `flex-grow` changes animated over 350ms.

---

## Accessibility

| Requirement | Implementation |
|-------------|---------------|
| SVG summary | `role="img"`, `<title>`, `<desc>` — updated on state change |
| Screen reader table | Visually hidden `<table>` lists all nodes with type, hostname, and compromise probability |
| State announcements | `aria-live="assertive"` announces attacker movement and honeypot triggers |
| Node interaction | All clickable nodes: `role="button"`, `tabindex="0"`, `aria-label` |
| Reduced motion | All SVG animations disabled. Particles static at midpoint. Pulse removed. |

---

## File Index

| File | Purpose |
|------|---------|
| `src/components/ui/IntruderPresenceMap.tsx` | Production component (1,687 lines) |
| `docs/intruder-presence-layer-spec.md` | This file — integration spec |
| `docs/agent-outputs/creative/intruder-presence-layer-spec.md` | Creative Director visual design spec |
| `docs/agent-outputs/qa/nightwatch-component-spec.md` | Component 9 entry in QA spec |
| `docs/telemetry-contracts.md` | Event schemas that feed this component |
| `docs/demo-mode.md` | How the CoffeeCommerce simulation exercises this component |

---

*ThreatSaga Intruder Presence Layer — Integration Spec v1.1 — 2026-03-05*
*This document is the integration reference. For visual design rationale, see the Creative Director spec. For component prop API, see the QA component spec.*

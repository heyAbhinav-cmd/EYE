# Intruder Presence Layer -- Design Specification
**ThreatSaga | Plot B: Creative & Visual Swarm**
**Produced by:** Creative Director
**Date:** 2026-03-05
**Status:** READY FOR CRITIC REVIEW
**Direction:** NIGHTWATCH (approved)
**Upstream:** `nightwatch-component-spec.md` v1.0, `threat-intelligence-dashboard-directions.md` v1.0
**Feature scope:** IPS feed, decoy VM (honeypot) system, intruder tracking, Wazuh SIEM telemetry, CoffeeCommerce attack simulation

---

## 1. Visual Layout -- Placement Within Zone Gamma

### Position Among Existing Floating Islands

Zone Gamma currently hosts two floating islands in ambient mode: Incident Timeline (upper) and Global Threat Heatmap (lower), separated by `--ts-8` (32px) gaps on the raw `--ts-bg-primary` canvas.

The Intruder Presence Layer occupies a **third island position** inserted between the existing two. The vertical stack becomes:

```
+----------------------------------------------------------+
| ZONE GAMMA (44% width, raw --ts-bg-primary canvas)       |
|                                                          |
| +------------------------------------------------------+ |
| | INCIDENT TIMELINE (floating island)                  | |
| | Height: 30% of Gamma                                 | |
| +------------------------------------------------------+ |
|                  --ts-8 (32px) gap                        |
| +------------------------------------------------------+ |
| | INTRUDER PRESENCE LAYER (floating island)            | |
| | Height: 35% of Gamma (ambient) / 70% (investigation)| |
| +------------------------------------------------------+ |
|                  --ts-8 (32px) gap                        |
| +------------------------------------------------------+ |
| | GLOBAL THREAT HEATMAP (floating island)              | |
| | Height: 25% of Gamma                                 | |
| +------------------------------------------------------+ |
|                                                          |
+----------------------------------------------------------+
```

### Ambient Mode vs Investigation Mode

**Ambient mode (no active attacker):**
- The Intruder Presence Layer renders as a compact mini-indicator strip (see Section 6). It occupies only 48px of vertical height, allowing the Timeline and Heatmap to retain their original proportions.
- The network graph is not rendered. Only the ambient mini-indicator is visible.

**Ambient mode (attacker present but not selected):**
- The panel expands to its 35% height allocation. The network graph renders at low visual intensity -- nodes at 60% opacity, edges at 40% opacity. The attacker node pulses gently at `--ts-accent-red`.
- Timeline compresses to 25%. Heatmap compresses to 20%. This compression uses Framer Motion `layout` prop with `duration: 0.3, ease: 'easeInOut'` -- the panels smoothly redistribute vertical space.

**Investigation mode (analyst selects an alert linked to the intruder):**
- The Intruder Presence Layer expands to 70% of Gamma's height. Timeline compresses to a single-row summary strip (48px). Heatmap collapses entirely (opacity 0, height 0, 200ms ease-in exit).
- The network graph renders at full visual intensity. All node labels, edge annotations, and probability rings become visible.
- Expansion animation: `layout` transition, `duration: 0.35, ease: 'easeInOut'`. The panel grows upward (consuming Timeline space) and downward (consuming Heatmap space) simultaneously.

### Panel Priority Behaviour

When an attacker is live, the Intruder Presence Layer has **visual priority** over all other Gamma islands. It does not push other panels off-screen -- it compresses them proportionally. The compression ratio is:

| Gamma State | Timeline | Intruder Presence | Heatmap |
|-------------|----------|-------------------|---------|
| No attacker | 45% | 48px strip | 45% |
| Attacker present (ambient) | 25% | 35% | 20% |
| Attacker selected (investigation) | 48px strip | 70% | 0% (collapsed) |

All transitions between these states use `layout` with `duration: 0.35, ease: 'easeInOut'`. No layout thrash -- all sizing changes are driven by `transform` via Framer Motion's layout animation system.

---

## 2. Node Visual Vocabulary

All node types are rendered as D3.js SVG elements within the network graph. Every visual property references design tokens exclusively.

### 2.1 Attacker Node

The threat actor's current position in the network.

| Property | Value | Token Reference |
|----------|-------|-----------------|
| Shape | Hexagon (6-sided polygon) -- distinguishes from all circular asset nodes | Custom SVG path |
| Fill | `rgba(255, 23, 68, 0.20)` | `--ts-accent-red` at 20% opacity |
| Stroke | `--ts-accent-red` | `--ts-accent-red` at 100% |
| Stroke width | 2px | -- |
| Size | 24px diameter (circumscribed circle) | -- |
| Label | JetBrains Mono 11px/400, `--ts-text-primary` | Code/Data role, reduced |
| Inner icon | Small crosshair glyph, `--ts-accent-red` at 80% | SVG crosshair path |
| Glow | `drop-shadow(0 0 8px rgba(255, 23, 68, 0.3))` | `--ts-accent-red` derived |
| Animation | Continuous slow pulse -- see Section 3 | -- |

**Rationale:** Hexagonal shape creates immediate visual separation from all asset nodes (circles). The red fill at low opacity prevents the node from overwhelming the graph while maintaining urgency.

### 2.2 Decoy VM / Honeypot Node

Intentional trap nodes deployed by the defence team.

| Property | Value | Token Reference |
|----------|-------|-----------------|
| Shape | Circle with dashed stroke | -- |
| Fill | `rgba(255, 179, 0, 0.08)` | `--ts-accent-amber` at 8% opacity |
| Stroke | `--ts-accent-amber` at 50% opacity | `--ts-accent-amber` at 50% |
| Stroke style | `stroke-dasharray: 4 3` | Dashed -- signals "not real asset" |
| Stroke width | 1.5px | -- |
| Size | 18px diameter | -- |
| Label | JetBrains Mono 11px/400, `--ts-text-muted` | Code/Data role, reduced |
| Inner marker | Small diamond glyph, `--ts-accent-amber` at 40% | SVG diamond path |

**Rationale:** Dashed stroke is the universal visual signal for "simulated / non-real." Amber colouring differentiates from both threat (red) and healthy (cyan/green) nodes. Deliberately low visual weight -- honeypots should not draw analyst attention until triggered.

### 2.3 Compromised Asset Node

An asset confirmed breached by the attacker.

| Property | Value | Token Reference |
|----------|-------|-----------------|
| Shape | Circle | -- |
| Fill | `rgba(255, 23, 68, 0.12)` | `--ts-accent-red` at 12% opacity |
| Stroke | `--ts-accent-red` at 70% opacity | `--ts-accent-red` |
| Stroke width | 2px | -- |
| Size | 20px diameter | -- |
| Label | JetBrains Mono 11px/400, `--ts-text-primary` | Code/Data role, reduced |
| Compromise indicator | Small filled circle (4px) at top-right of node, solid `--ts-accent-red` | Breach badge |
| Probability ring | 100% filled -- see Section 4 | -- |

### 2.4 At-Risk Asset Node

Lateral movement could reach this asset. Probability shown as ring.

| Property | Value | Token Reference |
|----------|-------|-----------------|
| Shape | Circle | -- |
| Fill | `rgba(10, 15, 26, 0.80)` | `--ts-bg-surface` at 80% opacity |
| Stroke | `--ts-accent-amber` at 60% opacity | `--ts-accent-amber` |
| Stroke width | 1.5px | -- |
| Size | 20px diameter | -- |
| Label | JetBrains Mono 11px/400, `--ts-text-secondary` | Code/Data role, reduced |
| Probability ring | Partial arc -- see Section 4 | -- |

### 2.5 Clean Asset Node

Low compromise probability. Network context only.

| Property | Value | Token Reference |
|----------|-------|-----------------|
| Shape | Circle | -- |
| Fill | `rgba(10, 15, 26, 0.65)` | `--ts-bg-surface` at 65% opacity |
| Stroke | `--ts-border-subtle` | `rgba(255, 255, 255, 0.03)` |
| Stroke width | 1px | -- |
| Size | 16px diameter (smaller than at-risk) | -- |
| Label | JetBrains Mono 11px/400, `--ts-text-muted` | Code/Data role, reduced |
| Probability ring | None or 0% arc | -- |

### 2.6 Wazuh-Telemetry Edge

Active data path carrying live telemetry from Wazuh SIEM.

| Property | Value | Token Reference |
|----------|-------|-----------------|
| Stroke | `--ts-accent-blue` at 30% opacity | `--ts-accent-blue` |
| Stroke width | 1px | -- |
| Style | Solid line | -- |
| Particle animation | Small 3px circles travelling along the edge path, `--ts-accent-blue` at 60% | See Section 3 |
| Particle spacing | 40px apart along path | -- |
| Particle speed | 60px/s (calm, ambient pace) | -- |

**Rationale:** Blue differentiates telemetry (data flow) from threat movement (red). Low opacity keeps telemetry edges as background context rather than primary focus.

### 2.7 Lateral Movement Path (Active)

The attacker's traversal path -- where they are moving NOW.

| Property | Value | Token Reference |
|----------|-------|-----------------|
| Stroke | `--ts-accent-red` at 60% opacity | `--ts-accent-red` |
| Stroke width | 2px | -- |
| Style | Solid line with directional arrow markers every 30px | SVG `marker-mid` |
| Arrow marker | 6px equilateral triangle, `--ts-accent-red` at 80% | -- |
| Animation | Directional particle -- see Section 3 | -- |
| Glow | `filter: drop-shadow(0 0 4px rgba(255, 23, 68, 0.2))` | `--ts-accent-red` derived |

### 2.8 Historical Path

Where the attacker has already been. Forensic trail.

| Property | Value | Token Reference |
|----------|-------|-----------------|
| Stroke | `--ts-accent-red` at 20% opacity | `--ts-accent-red` |
| Stroke width | 1px | -- |
| Style | `stroke-dasharray: 6 4` | Dashed -- signals "past tense" |
| Arrow markers | Same as lateral path but at 30% opacity | -- |
| Animation | None -- static. History does not move. | -- |

### 2.9 CoffeeCommerce Simulation Path

Distinguished from real attack paths. Simulation traffic.

| Property | Value | Token Reference |
|----------|-------|-----------------|
| Stroke | `--ts-accent-cyan` at 30% opacity | `--ts-accent-cyan` |
| Stroke width | 1.5px | -- |
| Style | `stroke-dasharray: 2 4` (tighter dash pattern than historical) | Dotted -- signals "synthetic" |
| Label marker | "[SIM]" tag at path midpoint, JetBrains Mono 9px/400, `--ts-accent-cyan` at 50%, background `rgba(0, 229, 255, 0.06)`, border `rgba(0, 229, 255, 0.1)` | -- |
| Animation | Slow particle flow matching Wazuh telemetry speed | -- |

**Rationale:** Cyan (the platform's interactive accent) signals "controlled / intentional." The "[SIM]" tag removes all ambiguity. Dotted stroke pattern is distinct from both solid (active) and long-dash (historical) edges.

---

## 3. Animation Specification

All animations use Framer Motion for React-layer transitions and D3.js for SVG-layer graph animations. All durations are in milliseconds. All animations must run at 60fps. Only `transform` and `opacity` are animated -- no layout properties.

### 3.1 Attacker Moving Through Graph

The attacker "travelling" from Node A to Node B along an edge.

**Phase 1 -- Departure particle (D3.js):**
```
Trigger:       New telemetry event indicating attacker movement
Element:       3px circle particle, --ts-accent-red at 80%
Path:          SVG path of the lateral movement edge from Node A to Node B
Duration:      800ms (speed proportional to edge length, min 600ms, max 1200ms)
Easing:        d3.easeCubicInOut
Trail:         Fading trail of 3 particles behind the lead, opacity [60%, 40%, 20%],
               spacing 8px, creating a comet-tail effect
Glow:          drop-shadow(0 0 6px rgba(255, 23, 68, 0.4)) on lead particle
```

**Phase 2 -- Node A state change (Framer Motion, begins at 70% of Phase 1):**
```
Node A fill:   Transitions from compromised fill to historical (opacity reduces to 60%)
Duration:      300ms
Easing:        easeInOut
The edge from A to B transitions from "lateral movement" to "historical path":
  stroke-opacity: 0.6 -> 0.2 over 300ms easeInOut
  stroke-dasharray: solid -> "6 4" (animated via D3 attrTween)
```

**Phase 3 -- Node B state change (Framer Motion, begins when particle reaches Node B):**
```
Node B stroke: Transitions to --ts-accent-red at 70%
Node B fill:   Transitions to compromised fill rgba(255, 23, 68, 0.12)
Duration:      200ms
Easing:        easeOut
Breach badge:  Scales from scale(0) to scale(1), 200ms, easeOut
Probability ring: If present, fills to 100% over 400ms (see Section 4)
```

### 3.2 Honeypot Trigger Event

When the attacker enters a decoy VM.

**Phase 1 -- Honeypot recognition flash (150ms):**
```
Trigger:       Attacker node reaches honeypot node
Element:       Honeypot node stroke
Animation:     Stroke transitions from dashed --ts-accent-amber at 50%
               to solid --ts-accent-amber at 100%
Duration:      150ms
Easing:        easeOut
Simultaneously: Honeypot fill flashes to rgba(255, 179, 0, 0.25) then
               settles to rgba(255, 179, 0, 0.15) over 300ms
```

**Phase 2 -- Trap activation ring (400ms, starts 100ms after Phase 1):**
```
Element:       Concentric ring expanding outward from honeypot node
Stroke:        --ts-accent-amber at 40%
Fill:          none
Animation:     scale(1) to scale(2.5), opacity 40% to 0%
Duration:      400ms
Easing:        easeOut
Repeat:        Exactly 2 rings, staggered 200ms apart. Then static. Not infinite.
```

**Phase 3 -- Label upgrade (200ms, starts with Phase 2):**
```
Honeypot label colour: --ts-text-muted -> --ts-accent-amber at 80%
Duration:      200ms
Easing:        easeInOut
New badge:     "[TRAPPED]" tag appears below node via fadeIn + translateY(4px)
               JetBrains Mono 9px/400, --ts-accent-amber,
               background rgba(255, 179, 0, 0.08), border rgba(255, 179, 0, 0.15)
```

### 3.3 New Lateral Movement Detection

A new edge appears in the graph when lateral movement is detected.

```
Trigger:       IPS or Wazuh detects new lateral movement vector
Edge draw:     SVG path stroke-dashoffset animation (D3.js)
               Path draws from source node to target node
               stroke-dasharray set to path length, stroke-dashoffset animates
               from path-length to 0
Duration:      500ms
Easing:        d3.easeCubicOut
Glow on draw:  drop-shadow(0 0 6px rgba(255, 23, 68, 0.3)) fades in during draw,
               then settles to standard edge glow over 200ms
Target node:   If previously clean, transitions to at-risk state over 300ms easeInOut
               Probability ring begins filling (see Section 4)
```

### 3.4 Asset Compromise Probability Ring Filling

See Section 4 for visual encoding. The animation:

```
Trigger:       Probability value update from threat model
Element:       SVG arc (d3.arc generator) around the asset node
Animation:     Arc endAngle interpolates from current to target value
Duration:      400ms per update
Easing:        d3.easeCubicInOut
Colour shift:  Interpolated along the gradient defined in Section 4
               Uses d3.interpolateRgb between current and target colour
               Synchronized with arc fill animation (same 400ms duration)
```

### 3.5 Wazuh Telemetry Data Particles

Continuous ambient animation showing live telemetry flow.

```
Element:       3px circle particles along Wazuh telemetry edges
Colour:        --ts-accent-blue at 60%
Speed:         60px/s (ambient pace, not urgent)
Spacing:       One particle per 40px of edge length
Direction:     Source to destination (follows data flow direction)
Animation:     D3 timer-based continuous motion along SVG path
               Uses getPointAtLength() for position calculation
               requestAnimationFrame for 60fps rendering
Reduced motion: Particles become static dots at midpoints of edges (no movement)
```

### 3.6 Attacker Paused / Dwelling State

When the attacker is stationary at a node for an extended period.

```
Trigger:       No movement detected for > 30 seconds at current node
Element:       Attacker hexagon node
Pulse:         Slow breathe animation on the glow:
               drop-shadow cycles between:
                 0 0 8px rgba(255, 23, 68, 0.3)  (base)
                 0 0 16px rgba(255, 23, 68, 0.5)  (peak)
Duration:      2000ms per cycle
Easing:        easeInOut (sinusoidal breathe)
Repeat:        Infinite while dwelling. Stops when movement resumes.
Dwell timer:   Appears below the node after 60 seconds of dwelling:
               JetBrains Mono 11px/400, --ts-text-secondary
               Format: "DWELL +{mm}:{ss}"
               Entrance: fadeIn, 200ms, easeOut
```

**Rationale:** The slow breathe (2s cycle) reads as "present but inactive" -- distinct from the faster pulse of a critical alert (500ms cycle). The dwell timer gives the analyst temporal awareness of how long the attacker has been stationary, which is operationally significant for determining if the attacker is performing reconnaissance, exfiltrating data, or has lost their session.

---

## 4. Compromise Probability Ring

### Visual Encoding

The probability ring is a partial-arc SVG circle rendered around at-risk and compromised asset nodes. It communicates the likelihood of that asset being the attacker's next target based on the lateral movement model.

**Ring geometry:**
- Radius: node radius + 4px (creates a 4px gap between node stroke and ring)
- Stroke width: 2.5px
- Start angle: -90 degrees (12 o'clock position)
- Direction: clockwise
- Background track: full circle at `rgba(255, 255, 255, 0.04)` -- always visible as a faint ring scaffold

### Probability-to-Visual Mapping

| Probability | Arc Fill | Ring Colour | Token Derivation |
|-------------|----------|-------------|------------------|
| 0% | No arc (background track only) | `rgba(255, 255, 255, 0.04)` | `--ts-border-subtle` luminance |
| 25% | 90-degree arc (quarter) | `--ts-accent-green` at 50% opacity | `rgba(0, 230, 118, 0.50)` |
| 50% | 180-degree arc (half) | `--ts-accent-amber` at 60% opacity | `rgba(255, 179, 0, 0.60)` |
| 75% | 270-degree arc (three-quarter) | `--ts-accent-amber` at 80% opacity | `rgba(255, 179, 0, 0.80)` |
| 100% | Full 360-degree arc | `--ts-accent-red` at 80% opacity | `rgba(255, 23, 68, 0.80)` |

### Colour Transition Curve

The colour does NOT snap between states. It interpolates continuously using D3:

```
Colour gradient stops (mapped to 0.0 -> 1.0 probability):
  0.00 -> rgba(255, 255, 255, 0.04)    // Invisible (background track)
  0.10 -> rgba(0, 230, 118, 0.30)      // --ts-accent-green at low opacity
  0.30 -> rgba(0, 230, 118, 0.50)      // Green holding
  0.45 -> rgba(255, 179, 0, 0.50)      // Transition to --ts-accent-amber
  0.65 -> rgba(255, 179, 0, 0.70)      // Amber holding
  0.80 -> rgba(255, 23, 68, 0.60)      // Transition to --ts-accent-red
  1.00 -> rgba(255, 23, 68, 0.80)      // Full red

D3 implementation:
  const ringColourScale = d3.scaleLinear()
    .domain([0, 0.10, 0.30, 0.45, 0.65, 0.80, 1.0])
    .range([
      'rgba(255, 255, 255, 0.04)',
      'rgba(0, 230, 118, 0.30)',
      'rgba(0, 230, 118, 0.50)',
      'rgba(255, 179, 0, 0.50)',
      'rgba(255, 179, 0, 0.70)',
      'rgba(255, 23, 68, 0.60)',
      'rgba(255, 23, 68, 0.80)',
    ])
    .interpolate(d3.interpolateRgb);
```

**Rationale:** Green-to-amber-to-red is an intuitive severity gradient that maps to the existing token system without introducing new colours. The continuous interpolation prevents jarring state jumps. The analyst perceives a smooth "warming" of the ring as probability increases.

### Ring at Each State -- ASCII Reference

```
0%:     ( o )       Background track only. Barely visible.

25%:    ( o-)       Quarter arc, green-ish, upper-right quadrant filled.
            |

50%:    ( o )       Half arc, amber, right hemisphere filled.
         ---|

75%:    (-o )       Three-quarter arc, amber-to-red, only upper-left gap.
         ---|
         |

100%:   (-o-)       Full ring, solid red at 80%. Asset is compromised or imminent.
         ---|
         |--|
```

---

## 5. Glass Layer Specification

The Intruder Presence Layer uses the NIGHTWATCH Gamma sub-panel glass formula as its baseline, with adjustments for elevated operational importance.

### Base State (Attacker Present, Ambient)

| Property | Value | Notes |
|----------|-------|-------|
| Background | `rgba(10, 15, 26, 0.70)` | Elevated from standard Gamma sub-panel (0.65) by +5% to signal higher importance |
| Backdrop filter | `blur(40px)` | Matches NIGHTWATCH Gamma sub-panel baseline |
| Border | `1px solid rgba(255, 255, 255, 0.03)` | `--ts-border-subtle` -- standard |
| Box shadow (float) | `0 4px 24px rgba(2, 4, 8, 0.6)` | Standard Gamma float shadow |
| Box shadow (threat) | `0 0 20px rgba(255, 23, 68, 0.04)` | Additional faint red exterior glow, barely perceptible. Signals "this panel contains active threat data." |
| Border radius | `2px` | Matches NIGHTWATCH -- no rounded-everything |

### Investigation State (Attacker Selected, Expanded)

| Property | Value | Notes |
|----------|-------|-------|
| Background | `rgba(10, 15, 26, 0.75)` | Increased opacity for expanded state -- more surface, more density needed |
| Backdrop filter | `blur(44px)` | Slightly increased from 40px for the expanded panel's larger surface area |
| Border | `1px solid rgba(255, 23, 68, 0.10)` | Subtle red border replaces neutral border -- threat context |
| Box shadow (float) | `0 6px 32px rgba(2, 4, 8, 0.7)` | Deeper float shadow for expanded panel |
| Box shadow (threat) | `0 0 30px rgba(255, 23, 68, 0.06)` | Slightly more visible red glow in investigation mode |

### Critical Event State (Crown-Jewel Proximity)

| Property | Value | Notes |
|----------|-------|-------|
| Background | `rgba(10, 15, 26, 0.80)` | Maximum opacity -- full visual density for critical moment |
| Backdrop filter | `blur(48px)` | Maximum blur -- matches Alpha/Epsilon structural panels |
| Border | `1px solid rgba(255, 23, 68, 0.20)` | Visible red border -- the panel is now the most important surface on screen |
| Box shadow | `0 0 40px rgba(255, 23, 68, 0.08)` | Red glow becomes clearly perceptible -- colour-as-barometer at maximum |

### Transition Between Glass States

All glass property transitions use `transition: all 300ms ease-in-out`. The `backdrop-filter` value is NOT animated continuously -- it snaps on state change (GPU compositing constraint from NIGHTWATCH performance spec). Background opacity and box-shadow transitions are smooth.

---

## 6. Ambient Mode Mini-Indicator

When the full Intruder Presence Layer panel is NOT expanded (no attacker present, or panel collapsed), a compact indicator strip occupies the panel's position in the Gamma island stack.

### Layout

```
+------------------------------------------------------+
| [SHIELD_ICON]  INTRUDER PRESENCE   [STATUS_DOT]  [N] |
+------------------------------------------------------+
Height: 48px | Full width of Gamma canvas minus --ts-4 padding
```

### No Attacker Present

| Element | Specification |
|---------|---------------|
| Shield icon | 16px SVG outline icon, `--ts-text-muted` at 40% opacity |
| Label | "INTRUDER PRESENCE", Inter 12px/400 tracking +0.04em, `--ts-text-muted` |
| Status dot | 6px circle, `--ts-accent-green` at 30% opacity (barely visible green = all clear) |
| Count badge | Hidden |
| Glass | `rgba(10, 15, 26, 0.50)`, `blur(40px)`, `--ts-border-subtle` |

This reads as near-invisible in the monochrome ambient NIGHTWATCH screen. The analyst's peripheral vision registers "nothing here" without conscious processing. This is the colour-as-barometer principle: absence of colour = absence of threat.

### Attacker Present (Not Yet Selected)

| Element | Specification |
|---------|---------------|
| Shield icon | 16px SVG filled icon, `--ts-accent-red` at 70% opacity |
| Label | "INTRUDER PRESENT", Inter 12px/600 (weight upgrade), `--ts-text-primary` |
| Status dot | 8px circle (size increase), `--ts-accent-red` at 100%, with slow pulse (2s cycle, easeInOut, opacity 100% to 60%) |
| Count badge | "[N]" where N = number of tracked intruders. JetBrains Mono 11px/400, `--ts-accent-red`, background `rgba(255, 23, 68, 0.10)`, border `rgba(255, 23, 68, 0.15)`, padding `--ts-1` horizontal |
| Glass | Background shifts to `rgba(10, 15, 26, 0.65)`, border transitions to `1px solid rgba(255, 23, 68, 0.08)` |

The transition from "no attacker" to "attacker present" uses:
- Icon: crossfade, 300ms easeInOut
- Label: text content swaps via AnimatePresence (fadeOut 150ms, fadeIn 200ms)
- Status dot: scale(1) to scale(1.33) + colour transition, 300ms easeInOut
- Glass: background-color and border-color transition, 300ms easeInOut

### Interaction

Clicking the mini-indicator when an attacker is present expands the full Intruder Presence Layer panel. The expansion animation is defined in Section 1 (investigation mode transition).

### Accessibility

- Container: `role="status"` and `aria-live="polite"`.
- No attacker: `aria-label="Intruder Presence Layer: no active intruders detected"`.
- Attacker present: `aria-label="Intruder Presence Layer: {N} active intruder{s} detected. Click to expand."`.
- Status dot pulse: `prefers-reduced-motion` disables the pulse, static dot remains.

---

## 7. Critical Event States

### 7.1 Honeypot Triggered

When an attacker enters a decoy VM.

**Panel-level response:**
- If the panel is in mini-indicator mode, it auto-expands to 35% height (ambient attacker-present state). The expansion is triggered by the honeypot event, not by analyst action.
- The panel border transitions to `1px solid rgba(255, 179, 0, 0.15)` (amber tint) for 5 seconds, then returns to threat-red baseline.
- A toast-style notification appears at the top of the panel interior:

```
+------------------------------------------------------+
| [AMBER_DOT] HONEYPOT TRIGGERED: {honeypot_hostname}  |
| Attacker {attacker_id} entered decoy at {timestamp}  |
+------------------------------------------------------+
```

- Toast glass: `rgba(255, 179, 0, 0.06)` background, `1px solid rgba(255, 179, 0, 0.12)` border.
- Toast text: Inter 12px/600 heading in `--ts-accent-amber`, Inter 12px/400 body in `--ts-text-secondary`.
- Toast entrance: `fadeIn` + `translateY(-8px)`, 200ms easeOut.
- Toast auto-dismisses after 8 seconds: `fadeOut`, 150ms easeIn.

**Node-level response:** See Section 3.2 (Honeypot Trigger Event animation).

**Cross-zone signal:** The event propagates to Zone Beta (TriageConsole) as a new alert card with severity 2 (amber stripe). This is handled by the existing AlertCard component -- no special treatment needed.

### 7.2 Crown-Jewel Asset Proximity

When the attacker's lateral movement model shows high probability of reaching a crown-jewel asset.

**Trigger:** Probability ring on a crown-jewel asset crosses 60%.

**Panel-level response:**
- Glass state transitions to Critical Event State (Section 5).
- Panel auto-expands to investigation mode (70% of Gamma) regardless of current mode.
- A priority banner renders at the top of the graph:

```
+------------------------------------------------------+
| [!] CRITICAL: {crown_jewel_hostname} at {prob}% risk |
|     Estimated {N} hops from attacker position        |
+------------------------------------------------------+
```

- Banner glass: `rgba(255, 23, 68, 0.06)` background, `1px solid rgba(255, 23, 68, 0.15)` border.
- Banner text: Inter 14px/600 in `--ts-accent-red` (heading), Inter 12px/400 in `--ts-text-secondary` (detail).
- Banner entrance: `fadeIn` + `translateY(-8px)`, 200ms easeOut. Banner persists until probability drops below 40%.

**Node-level response:**
- The crown-jewel node gains a distinctive outer ring: `3px solid --ts-accent-red` at 100% opacity, pulsing (2 cycles, 600ms/cycle, easeInOut, then static).
- A dashed connecting line renders from the attacker's current position to the crown-jewel node: `--ts-accent-red` at 30%, `stroke-dasharray: 8 6`, animated draw (500ms d3.easeCubicOut). This "predicted path" line shows the shortest lateral movement route.

**Cross-zone signal:** Threat level in DashboardContext should escalate to at least "high". CommandStrip indicator colour shifts accordingly.

### 7.3 Attacker Goes Silent / Lost Track

When telemetry stops arriving for the tracked attacker.

**Trigger:** No new events from the attacker for > 120 seconds.

**Phase 1 -- Uncertainty state (activates at 120s silence):**
- Attacker hexagon node stroke transitions from solid to dashed: `stroke-dasharray: 4 3`, 300ms easeInOut.
- Node glow reduces: `drop-shadow(0 0 4px rgba(255, 23, 68, 0.15))` -- half the normal intensity.
- Label below node changes to: "SIGNAL LOST +{mm}:{ss}", JetBrains Mono 11px/400, `--ts-accent-amber` (amber, not red -- uncertainty, not confirmed threat).

**Phase 2 -- Ghost state (activates at 300s silence):**
- Attacker node opacity reduces to 40%.
- All active lateral movement edges from the attacker's last known position fade to 15% opacity.
- The attacker node gains a question-mark glyph overlay: `--ts-accent-amber` at 60%.
- Ghost state label: "LAST KNOWN: {timestamp}", `--ts-text-muted`.

**Phase 3 -- Stale removal (activates at 600s / 10 minutes silence):**
- Attacker node fades out entirely: opacity to 0, 500ms easeIn.
- A "last known position" marker remains: small 8px diamond at the attacker's last position, `--ts-accent-amber` at 30%, static. No animation.
- Mini-indicator transitions back to "no attacker present" state if no other intruders are tracked.

**Panel glass response:** During ghost state, the panel border amber-tints: `1px solid rgba(255, 179, 0, 0.06)`. This signals "uncertainty" through the colour-as-barometer system (amber = warning/uncertain, distinct from red = active threat).

### 7.4 CoffeeCommerce Simulation vs Real Attack

The panel must clearly distinguish between simulation traffic and real threat traffic at all times.

**Visual differentiation -- always present:**

| Attribute | Real Attack | CoffeeCommerce Simulation |
|-----------|------------|---------------------------|
| Attacker node | Hexagon, `--ts-accent-red` | Hexagon, `--ts-accent-cyan` with `[SIM]` badge |
| Movement paths | Solid red edges | Dotted cyan edges (see Section 2.9) |
| Historical paths | Dashed red | Dotted cyan at 20% opacity |
| Node compromise states | Red fills and rings | Cyan fills and rings (same geometry, different colour family) |
| Panel header | "INTRUDER PRESENCE" | "INTRUDER PRESENCE [SIMULATION]" |

**Simulation mode indicator:**
When CoffeeCommerce simulation is running, the panel header gains a persistent tag:

```
[SIM] tag: JetBrains Mono 9px/400
Background: rgba(0, 229, 255, 0.06)
Border: rgba(0, 229, 255, 0.12)
Text: --ts-accent-cyan at 70%
Position: right-aligned in panel header bar
```

**Dual mode (simulation AND real attack simultaneously):**
- The graph renders both datasets. Real attack nodes and edges render at full defined opacity. Simulation nodes and edges render at 60% of their defined opacity.
- A vertical split indicator appears in the panel header:

```
INTRUDER PRESENCE  |  [LIVE: 1]  [SIM: 1]
```

- The `[LIVE]` badge uses `--ts-accent-red` background tint. The `[SIM]` badge uses `--ts-accent-cyan` background tint. Both use the badge format: JetBrains Mono 9px/400, padding `--ts-1`, border-radius 1px.
- If the analyst needs to isolate one dataset, a toggle in the panel header allows hiding simulation or real paths. Toggle uses the existing shift mode button pattern from CommandStrip: Inter 12px/400, `--ts-accent-cyan` when active, `--ts-text-muted` when inactive.

**Rationale:** The fundamental principle is colour family separation. Real threats live in the red colour family. Simulations live in the cyan colour family. An analyst scanning the graph at any zoom level can immediately distinguish "real danger" (red) from "controlled exercise" (cyan) without reading labels. The `[SIM]` tags are redundant safety -- the colour separation does the heavy lifting.

---

## 8. Proposed New Design Tokens

The following tokens do not exist in the current `DESIGN-SYSTEM.md` and are proposed for addition to support the Intruder Presence Layer. They must be reviewed and approved before implementation.

| Proposed Token | Value | Usage |
|----------------|-------|-------|
| `--ts-accent-red-glow-subtle` | `rgba(255, 23, 68, 0.04)` | Ambient threat glow on Intruder Presence panel |
| `--ts-accent-red-glow-visible` | `rgba(255, 23, 68, 0.08)` | Investigation-mode threat glow |
| `--ts-accent-amber-glow-subtle` | `rgba(255, 179, 0, 0.06)` | Uncertainty/ghost state panel border |
| `--ts-ring-track` | `rgba(255, 255, 255, 0.04)` | Probability ring background track |
| `--ts-simulation-badge-bg` | `rgba(0, 229, 255, 0.06)` | CoffeeCommerce simulation badge background |
| `--ts-simulation-badge-border` | `rgba(0, 229, 255, 0.12)` | CoffeeCommerce simulation badge border |

These are all derived from existing accent tokens at specific opacity stops. No new hues are introduced.

---

## 9. Accessibility Requirements

### Graph Accessibility

- The SVG graph container carries `role="img"` and `aria-label="Network intrusion graph showing attacker position and movement across {N} monitored assets"`.
- A visually hidden `<desc>` element inside the SVG provides a text summary updated on each state change: "Attacker at {hostname}. {N} assets compromised. {N} assets at risk. {N} honeypots deployed, {N} triggered."
- Individual nodes are NOT individually focusable via keyboard within the SVG (this would create an unusable tab order for large graphs). Instead, a companion data table (visually hidden, `sr-only`) provides the same information in a tabular format accessible to screen readers.

### Motion Accessibility

- `prefers-reduced-motion: reduce` disables:
  - All particle animations (Wazuh telemetry, lateral movement particles)
  - Attacker dwelling breathe pulse
  - Honeypot trigger ring expansion
  - Probability ring fill animation (ring snaps to target value)
- `prefers-reduced-motion: reduce` preserves:
  - Opacity transitions (all durations halved)
  - Node state colour changes (halved duration)
  - Panel expansion/compression (opacity-only, no transform)

### Contrast Verification

| Text Element | Background (computed) | Text Colour | Ratio | WCAG AA |
|---|---|---|---|---|
| Node labels (11px, muted) | ~#050810 (graph bg) | #475569 | ~4.7:1 | Pass (boundary) |
| DWELL timer text | ~#050810 | #94A3B8 | ~7.2:1 | Pass |
| [SIM] badge text | ~#020408 + cyan bg | #00E5FF at 70% | ~8.1:1 | Pass |
| [TRAPPED] badge text | ~#020408 + amber bg | #FFB300 | ~9.8:1 | Pass |
| Panel header text | ~#070A12 (glass bg) | #F1F5F9 | ~15.5:1 | Pass |

---

## 10. Responsive Behaviour

| Viewport | Adaptation |
|----------|------------|
| 1920x1080 | Gamma height is constrained. Mini-indicator is 40px (reduced from 48px). Investigation mode: heatmap collapses, timeline compresses to 36px strip. Node labels hidden below 14px font -- show on hover only. |
| 2560x1440 | Full specification as documented. All elements render at defined sizes. |
| 3840x2160 | Node sizes scale 1.25x (physical pixel density). Stroke widths remain 1px/1.5px/2px CSS pixels (rendered at device pixel ratio). Probability ring stroke-width increases to 3px for visibility. Label font sizes remain at CSS pixel values (browser scaling handles DPI). |

---

## 11. Performance Constraints

- D3.js graph rendering: maximum 200 nodes and 400 edges before progressive disclosure kicks in (nodes beyond 200 are clustered into aggregate nodes).
- Particle animations: maximum 50 concurrent particles across all edges. If edge count exceeds particle budget, prioritise lateral movement edges over telemetry edges.
- `requestAnimationFrame` for all continuous animations. No `setInterval`. No `setTimeout` for animation loops.
- SVG `will-change: transform` on all animated elements. GPU layer promotion for the graph container.
- Probability ring updates: debounced to 1 update per 500ms maximum. Ring interpolation handles the smoothing.

---

*Intruder Presence Layer specification produced by the Creative Director, ThreatSaga Plot B: Creative & Visual Swarm.*
*Ready for Critic Agent review. No implementation code in this document -- all specifications are directional for the UI Generator, Motion Designer, and Asset Crafter sub-agents.*
*Cite this document as: `intruder-presence-layer-spec.md`, version 1.0, 2026-03-05.*

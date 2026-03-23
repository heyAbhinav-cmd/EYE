# Threat Intelligence Dashboard -- 3 Premium Design Directions
**ThreatSaga | Plot B: Creative & Visual Swarm**
**Produced by:** Creative Director
**Date:** 2026-03-05
**Status:** READY FOR CRITIC REVIEW
**Upstream:** `threat-intelligence-dashboard-logic-map.md` v1.0

---

## Direction 1 -- "STRATCOM"

### Vibe Statement
"A hardened strategic command post where silence is the default state and every photon of light on screen has earned its place by carrying intelligence."

### Colour Application

| Zone | Background | Border | Text Dominant | Accent Use |
|------|-----------|--------|---------------|------------|
| Alpha (Command Strip) | `--ts-bg-primary` | `--ts-border-subtle` | `--ts-text-secondary` | `--ts-accent-cyan` on threat level indicator only |
| Beta (Triage Console) | `--ts-bg-surface` at 75% opacity | `--ts-border-active` (left edge only, 1px) | `--ts-text-primary` for narratives, `--ts-text-secondary` for metadata | `--ts-accent-red` for P1, `--ts-accent-amber` for P2, `--ts-accent-cyan` for action targets |
| Gamma (Investigation Stage) | `--ts-bg-surface` at 60% opacity | `--ts-border-subtle` | `--ts-text-primary` for timeline nodes, `--ts-text-muted` for inactive stages | `--ts-accent-cyan` for confirmed detections, `--ts-accent-amber` for suspected |
| Delta (Intelligence Rail) | `--ts-bg-surface` at 50% opacity | `--ts-border-subtle` | `--ts-text-secondary` default, `--ts-text-primary` for newly matched items | `--ts-accent-blue` for actor designations, `--ts-accent-green` for resolved IOCs |
| Epsilon (ATT&CK Bar) | `--ts-bg-primary` | `--ts-border-subtle` (top edge only) | `--ts-text-muted` default | `--ts-accent-cyan` active techniques, `--ts-accent-amber` coverage gaps, `--ts-bg-elevated` for no-coverage cells |

### Layout Sketch

```
+============================================================================+
| ZONE ALPHA -- Command Strip (48px fixed)                                   |
| [ThreatSaga]  [---|---NOMINAL---|---]  [5C 12H 47M]  [Analyst] [Mode] [X] |
+===========+==========================================+=====================+
|           |                                          |                     |
| ZONE BETA | ZONE GAMMA                               | ZONE DELTA          |
| 28% width | 44% width                                | 28% width           |
|           |                                          |                     |
| +-------+ | +--------------------------------------+ | +-----------------+ |
| |TRIAGE | | | INCIDENT TIMELINE                    | | | THREAT ACTOR    | |
| |QUEUE  | | | (kill chain progression strip)       | | | INTELLIGENCE    | |
| |       | | |                                      | | | PANEL           | |
| | Card 1| | | IA > EX > PE > PE > DE > CA > DI > LM| | |                 | |
| | Card 2| | | [==o====o=======o====o=======>       ]| | | APT29           | |
| | Card 3| | |                                      | | | Nation: RUS     | |
| | Card 4| | +--------------------------------------+ | | Motive: ESP     | |
| | Card 5| | +--------------------------------------+ | | Last TTP: 2h    | |
| | Card 6| | | GLOBAL THREAT HEATMAP                | | +-----------------+ |
| | Card 7| | | (D3.js geo projection)               | | +-----------------+ |
| | Card 8| | |                                      | | | IOC FEED        | |
| |       | | |        . .    .                      | | | ENRICHMENT      | |
| +-------+ | |   .  .. ... .  ..                    | | | RAIL            | |
| +-------+ | |  ..............  .                   | | |                 | |
| |ASSET  | | |    .  ..  .   .                      | | | [IOC entries    | |
| |RISK   | | |                                      | | |  scrollable]    | |
| |PULSE  | | +--------------------------------------+ | +-----------------+ |
| | Top 5 | |                                          | +-----------------+ |
| +-------+ |                                          | | COLLAB STATE    | |
|           |                                          | | [analyst avs]   | |
|           |                                          | +-----------------+ |
+===========+==========================================+=====================+
| ZONE EPSILON -- ATT&CK Matrix + Sparklines (80px fixed)                   |
| [IA][EX][PE][PE][DE][CA][DI][LM][CO][EX][IM]  ~~~~  ~~~~  ~~~~  ~~~~     |
|  Abhinav Kadam                                                             |
+============================================================================+
```

**Visual Weight Distribution:**
- Zone Beta: HEAVIEST. 75% glass opacity. 1px left-edge cyan border creates a vertical anchor line. Alert cards are the densest typographic surface on screen.
- Zone Gamma: LARGE but QUIETER. 60% opacity. The timeline is sparse -- nodes on a horizontal rail with generous whitespace. The heatmap uses low-saturation colour fields. This zone breathes.
- Zone Delta: LIGHTEST. 50% opacity. Text is predominantly `--ts-text-secondary`. This zone recedes until the analyst needs it.
- Zones Alpha and Epsilon: STRUCTURAL. They frame the operational space like steel I-beams. Minimal decoration, maximum information density per pixel.

### Glass Layer Specification

| Zone | Background RGBA | Backdrop Blur | Border | Box Shadow |
|------|----------------|---------------|--------|------------|
| Alpha | `rgba(10, 15, 26, 0.85)` | `blur(48px)` | `1px solid rgba(255, 255, 255, 0.03)` bottom only | `0 1px 0 rgba(0, 229, 255, 0.04)` |
| Beta | `rgba(10, 15, 26, 0.75)` | `blur(40px)` | `1px solid rgba(0, 229, 255, 0.2)` left edge only | `0 0 30px rgba(0, 229, 255, 0.03)` |
| Gamma | `rgba(10, 15, 26, 0.60)` | `blur(40px)` | `1px solid rgba(255, 255, 255, 0.03)` all sides | `0 0 20px rgba(0, 229, 255, 0.02)` |
| Delta | `rgba(10, 15, 26, 0.50)` | `blur(40px)` | `1px solid rgba(255, 255, 255, 0.03)` all sides | none |
| Epsilon | `rgba(10, 15, 26, 0.85)` | `blur(48px)` | `1px solid rgba(255, 255, 255, 0.03)` top only | `0 -1px 0 rgba(0, 229, 255, 0.04)` |
| Alert Card (Z=2) | `rgba(17, 24, 39, 0.80)` | `blur(20px)` | `1px solid rgba(0, 229, 255, 0.2)` | `0 0 12px rgba(0, 229, 255, 0.06)` |
| Selected Item (Z=3) | `rgba(17, 24, 39, 0.90)` | `blur(8px)` | `2px solid rgba(0, 229, 255, 0.4)` | `0 0 20px rgba(0, 229, 255, 0.1)` |

### Typography Hierarchy

| Element | Role Token | Font | Size | Weight | Colour Token |
|---------|-----------|------|------|--------|-------------|
| Threat level indicator | Display | Inter | 32px | 700 | `--ts-text-primary` |
| Alert fused narrative | Subheading | Inter | 18px | 600 | `--ts-text-primary` |
| Alert metadata (time, source) | Caption | Inter | 12px | 400 | `--ts-text-secondary` |
| Triage action buttons | Body | Inter | 14px | 400 | `--ts-accent-cyan` |
| ATT&CK technique labels | Code/Data | JetBrains Mono | 13px | 400 | `--ts-text-muted` (inactive), `--ts-accent-cyan` (active) |
| IOC hashes, IPs, domains | Code/Data | JetBrains Mono | 13px | 400 | `--ts-text-secondary` |
| Threat actor designation | Heading | Inter | 24px | 600 | `--ts-text-primary` |
| Sparkline labels | Caption | Inter | 12px | 400 | `--ts-text-muted` |
| Watermark | Code/Data | JetBrains Mono | 11px | 400 | `--ts-text-muted` at 15% opacity, tracking +0.1em |

### Motion Notes

| Trigger | Animation | Duration | Easing | Notes |
|---------|-----------|----------|--------|-------|
| New alert enters triage queue | `fadeIn` + `translateY(8px)` | 200ms | ease-out | Card slides down from position above, pushing existing cards. No reflow jank -- use `transform` only. |
| Alert severity P1 (critical) | Border pulse on `--ts-accent-red` | 2 cycles, 600ms per cycle | ease-in-out | Exactly 2 pulses then static. Never infinite. |
| Analyst clicks alert in Beta | Zone Gamma crossfade from ambient to investigation layout | 300ms | ease-in-out | Timeline and heatmap fade out, process tree and network graph fade in. Opacity transition, no layout shift. |
| IOC feed new item | `fadeIn` + `translateY(8px)` | 300ms | ease-in-out | Scroll position maintained for existing items. New item appears at top. |
| Hover on triage action button | `scale(1.02)` | 100ms | ease-out | Minimal. No colour change on hover -- only scale. |
| ATT&CK technique highlight (investigation mode) | Opacity from `--ts-text-muted` to `--ts-accent-cyan` | 300ms | ease-in-out | Sequential highlight along kill chain with 50ms stagger per technique. |
| Sparkline data update | Path morph | 300ms | ease-in-out | D3 path interpolation. Never instant redraw. |
| Mode toggle (Monitoring/Investigation) | All zone glass opacities shift to new targets | 300ms | ease-in-out | Beta increases to 80% in investigation mode. Gamma increases to 75%. Delta maintains. |

### Differentiator

STRATCOM is defined by its **single-edge vertical anchor** on Zone Beta. The 1px cyan left-edge border on the triage console creates a strong vertical axis that the entire layout hangs from. This is borrowed from military situation board framing -- the left edge is the decision edge, the surface the commander's eye returns to. Everything to the right of that line is context supporting the decision made at that line. No other direction uses a single-edge accent as a structural organising principle.

---

## Direction 2 -- "NIGHTWATCH"

### Vibe Statement
"A low-light surveillance operations room where data breathes in the dark and the interface reveals itself only to the degree the threat landscape demands."

### Colour Application

| Zone | Background | Border | Text Dominant | Accent Use |
|------|-----------|--------|---------------|------------|
| Alpha (Command Strip) | `--ts-bg-primary` | None -- uses a 1px bottom line of `--ts-bg-elevated` as a separator | `--ts-text-muted` default, `--ts-text-primary` on threat level only | `--ts-accent-red` ONLY when threat level is High or Critical. Otherwise no accent in Alpha at all. |
| Beta (Triage Console) | `--ts-bg-surface` at 70% opacity | `--ts-border-subtle` all sides | `--ts-text-primary` | Severity stripe: 3px left-edge per card using `--ts-accent-red`, `--ts-accent-amber`, `--ts-accent-cyan`, `--ts-accent-green` |
| Gamma (Investigation Stage) | `--ts-bg-primary` (no glass -- raw background) with contained glass sub-panels | Sub-panels use `--ts-border-subtle` | `--ts-text-secondary` for ambient, `--ts-text-primary` for investigation mode | `--ts-accent-cyan` for active nodes, `--ts-accent-blue` for connections |
| Delta (Intelligence Rail) | `--ts-bg-surface` at 45% opacity | `--ts-border-subtle` | `--ts-text-secondary` | `--ts-accent-blue` for threat actor names only |
| Epsilon (ATT&CK Bar) | `--ts-bg-primary` | 1px top line of `--ts-bg-elevated` | `--ts-text-muted` | Technique cells use opacity modulation only: 15% opacity = no coverage, 40% = coverage exists, 100% = active detection |

**Key colour philosophy:** NIGHTWATCH uses accent colour with extreme restraint. In ambient monitoring mode, the screen is almost monochromatic -- shades of the `--ts-bg-*` and `--ts-text-*` tokens only. Colour activates proportionally to threat severity. A completely quiet shift produces an almost entirely grey-blue screen. A critical incident floods the triage console with red severity stripes and the command strip with a red threat level. The screen itself becomes the threat barometer.

### Layout Sketch

```
+============================================================================+
| ZONE ALPHA -- Command Strip (48px fixed)                                   |
| [ThreatSaga]           NOMINAL            [Analyst ID] [Shift:MON] [FS]   |
|____________________________________________________________________________|
|           :                                          :                     |
| ZONE BETA : ZONE GAMMA                               : ZONE DELTA          |
| 28%       : 44%                                      : 28%                 |
|           :                                          :                     |
| +-------+ : . . . . . . . . . . . . . . . . . . . . : +-----------------+ |
| | ---|  | :                                          : |  THREAT ACTOR   | |
| | Card 1| : +------------------+ +---------------+  : |  BRIEF          | |
| | ---|  | : | INCIDENT         | | DETECTION     |  : |                 | |
| | Card 2| : | TIMELINE         | | VELOCITY      |  : |  [Compact       | |
| | ---|  | : | (floating panel)  | | (floating)    |  : |   card format]  | |
| | Card 3| : |                  | |               |  : |                 | |
| | ---|  | : +------------------+ +---------------+  : +-----------------+ |
| | Card 4| :                                          :          |         |
| | ---|  | : +--------------------------------------+ : +-----------------+ |
| | Card 5| : | GLOBAL THREAT HEATMAP                | : |  IOC FEED       | |
| | ---|  | : | (floating panel)                     | : |                 | |
| | Card 6| : |                                      | : |  [Scrollable    | |
| | ---|  | : |                                      | : |   list with     | |
| | Card 7| : +--------------------------------------+ : |   severity      | |
| | ---|  | :                                          : |   stripes]      | |
| | Card 8| : . . . . . . . . . . . . . . . . . . . . : |                 | |
| +-------+ :                                          : +-----------------+ |
| +-------+ :                                          : +-----------------+ |
| | ASSET | :                                          : | COLLAB STATE    | |
| | RISK  | :                                          : | [initials +     | |
| | PULSE | :                                          : |  status dots]   | |
| +-------+ :                                          : +-----------------+ |
|           :                                          :                     |
+===========+==========================================+=====================+
| ZONE EPSILON -- ATT&CK (80px fixed)                                       |
| [..][..][..][..][..][..][..][..][..][..][..]   _/~\__  _/~\_  __/~\__    |
|                                                              Abhinav Kadam |
+============================================================================+
```

**Visual Weight Distribution:**
- Zone Gamma uses the raw `--ts-bg-primary` background as its base canvas. Sub-panels (timeline, heatmap) FLOAT on this canvas as discrete glass islands with `--ts-8` (32px) gaps between them. The dark gaps between panels create negative space that reads as depth -- the analyst perceives the panels as floating over a void.
- Zone Beta and Delta are solid glass columns flanking the void.
- The dotted separator lines (`:`) between zones are NOT rendered borders -- they are `--ts-1` (4px) gaps of raw `--ts-bg-primary` showing through. The zones are separated by absence, not by lines.

### Glass Layer Specification

| Zone | Background RGBA | Backdrop Blur | Border | Box Shadow |
|------|----------------|---------------|--------|------------|
| Alpha | `rgba(2, 4, 8, 0.95)` | `blur(48px)` | None. Bottom: `1px solid rgba(17, 24, 39, 1.0)` | none |
| Beta | `rgba(10, 15, 26, 0.70)` | `blur(40px)` | `1px solid rgba(255, 255, 255, 0.03)` | `0 0 40px rgba(2, 4, 8, 0.5)` (shadow INTO the gap, not outward) |
| Gamma (canvas) | none -- raw `--ts-bg-primary` | none | none | none |
| Gamma sub-panels | `rgba(10, 15, 26, 0.65)` | `blur(40px)` | `1px solid rgba(255, 255, 255, 0.03)` | `0 4px 24px rgba(2, 4, 8, 0.6)` (downward drop shadow creating float) |
| Delta | `rgba(10, 15, 26, 0.45)` | `blur(40px)` | `1px solid rgba(255, 255, 255, 0.03)` | `0 0 40px rgba(2, 4, 8, 0.5)` |
| Epsilon | `rgba(2, 4, 8, 0.95)` | `blur(48px)` | Top: `1px solid rgba(17, 24, 39, 1.0)` | none |
| Alert Card (Z=2) | `rgba(17, 24, 39, 0.75)` | `blur(20px)` | Left: `3px solid [severity colour]`, others: `1px solid rgba(255, 255, 255, 0.03)` | none |
| Selected Item (Z=3) | `rgba(17, 24, 39, 0.85)` | `blur(12px)` | Left: `3px solid [severity colour]`, others: `1px solid rgba(0, 229, 255, 0.3)` | `0 0 16px rgba(0, 229, 255, 0.08)` |

### Typography Hierarchy

| Element | Role Token | Font | Size | Weight | Colour Token |
|---------|-----------|------|------|--------|-------------|
| Threat level word (NOMINAL, CRITICAL, etc.) | Heading | Inter | 24px | 600 | `--ts-text-muted` (Nominal), `--ts-text-primary` (High/Critical) |
| Alert fused narrative | Subheading | Inter | 18px | 600 | `--ts-text-primary` |
| Alert metadata | Caption | Inter | 12px | 400 | `--ts-text-muted` |
| Triage action buttons | Caption | Inter | 12px | 400 | `--ts-text-secondary`, `--ts-accent-cyan` on hover |
| Kill chain stage labels | Code/Data | JetBrains Mono | 13px | 400 | `--ts-text-muted` (passed), `--ts-text-primary` (current), `--ts-accent-cyan` (confirmed detection) |
| IOC data | Code/Data | JetBrains Mono | 13px | 400 | `--ts-text-secondary` |
| Threat actor designation | Subheading | Inter | 18px | 600 | `--ts-accent-blue` |
| Asset hostnames | Code/Data | JetBrains Mono | 13px | 400 | `--ts-text-primary` |
| Watermark | Code/Data | JetBrains Mono | 11px | 400 | `--ts-text-muted` at 15% opacity, tracking +0.1em |

### Motion Notes

| Trigger | Animation | Duration | Easing | Notes |
|---------|-----------|----------|--------|-------|
| Threat level state change | Text colour crossfade from current to target | 300ms | ease-in-out | If escalating to Critical, the entire Alpha strip background shifts from 95% opacity to 98% with a `box-shadow: inset 0 0 60px rgba(255, 23, 68, 0.05)` -- a barely perceptible red interior glow. |
| New alert | `fadeIn` + `translateY(8px)` | 200ms | ease-out | Standard entrance. |
| Critical alert | Severity stripe (3px left border) pulses from 100% to 60% opacity | 2 cycles, 500ms per cycle | ease-in-out | Only the 3px stripe pulses, not the card. Minimal surface area animating. |
| Ambient to investigation mode (Gamma) | Floating sub-panels slide apart (`translateX` + `opacity: 0`) | 200ms | ease-in | Then investigation panels slide in from below (`translateY(16px)` + `fadeIn`) | 250ms | ease-out | Two-phase: exit then enter. Total 450ms. |
| IOC feed update | `fadeIn` + `translateY(8px)` | 300ms | ease-in-out | Identical to design system standard. |
| Hover on floating panel in Gamma | `translateY(-2px)` + box shadow depth increase | 150ms | ease-out | Panel lifts slightly. Micro-spatial cue. |
| ATT&CK cell activation | Opacity transition from 15% to 100% | 300ms | ease-in-out | No colour change -- pure opacity modulation. |
| Sparkline update | Path morph | 300ms | ease-in-out | Standard. |

### Differentiator

NIGHTWATCH is defined by its **colour-as-threat-barometer** philosophy and **floating island layout** in Zone Gamma. No other direction treats the absence of colour as a positive signal. In NIGHTWATCH, a quiet screen is a nearly monochrome screen -- the analyst's peripheral vision registers "calm" without conscious processing. When threats escalate, colour bleeds into the interface proportionally. The floating panel layout in Zone Gamma, with visible dark gaps between sub-panels, creates a spatial depth that the other directions achieve with glass opacity alone. Here, the void between panels is the depth cue.

---

## Direction 3 -- "MERIDIAN"

### Vibe Statement
"A cartographic intelligence surface where every data element is plotted on a spatial coordinate and the analyst navigates threat terrain, not a software interface."

### Colour Application

| Zone | Background | Border | Text Dominant | Accent Use |
|------|-----------|--------|---------------|------------|
| Alpha (Command Strip) | `--ts-bg-surface` at 80% opacity | `--ts-border-subtle` bottom | `--ts-text-secondary` | `--ts-accent-cyan` for active counters, `--ts-accent-red` for critical count only |
| Beta (Triage Console) | `--ts-bg-surface` at 70% opacity | `--ts-border-subtle` | `--ts-text-primary` | Thin `--ts-accent-cyan` top border (1px) on each card acts as a latitude line. Cards with active investigation get `--ts-accent-blue` top border. |
| Gamma (Investigation Stage) | `--ts-bg-surface` at 55% opacity | `--ts-border-active` (all sides, faint) | `--ts-text-primary` for active data, `--ts-text-muted` for gridlines | `--ts-accent-cyan` for plot points, `--ts-accent-amber` for warning markers, `--ts-accent-red` for critical markers |
| Delta (Intelligence Rail) | `--ts-bg-surface` at 50% opacity | `--ts-border-subtle` | `--ts-text-secondary` | `--ts-accent-blue` for links and references |
| Epsilon (ATT&CK Bar) | `--ts-bg-surface` at 80% opacity | `--ts-border-subtle` top | `--ts-text-muted` for labels | Matrix cells use background fills: `--ts-bg-primary` (no coverage), `--ts-bg-elevated` (coverage), `--ts-accent-cyan` at 30% opacity (active) |

**Key colour philosophy:** MERIDIAN introduces a subtle coordinate grid overlay on Zone Gamma rendered in `--ts-text-muted` at 8% opacity. This grid is not decorative -- it provides spatial anchoring for timeline nodes and heatmap data points. The grid lines create a sense of cartographic precision. Every data point is plotted, not listed.

### Layout Sketch

```
+============================================================================+
| ZONE ALPHA -- Command Strip (48px fixed)                                   |
| [ThreatSaga]  [5c|12h|47m|---]  ELEVATED  [...APT29...]  [A] [INV] [FS]  |
+=====+====================================================+=================+
|     |                                                    |                 |
|  B  |  ZONE GAMMA                                        |  ZONE DELTA     |
|  E  |  44%                                               |  28%            |
|  T  |                                                    |                 |
|  A  |  +------------------------------------------------+|  +-----------+  |
|     |  |  INCIDENT TIMELINE (plotted on coordinate grid) ||  | THREAT    |  |
|  28%|  |                                                 ||  | ACTOR     |  |
|     |  |  T+0h        T+2h        T+4h        T+6h      ||  | DOSSIER   |  |
|  +--+  |  ---+----------+-----------+----------+------   ||  |           |  |
|  |TR|  |  IA |    o     |           |          |         ||  | [Photo    |  |
|  |IA|  |  EX |          |  o        |          |         ||  |  silhouet |  |
|  |GE|  |  PE |          |     o     |    o     |         ||  |  te, TTP  |  |
|  |  |  |  DE |          |           |       o  |         ||  |  matrix,  |  |
|  |Q |  |  LM |          |           |          |  o      ||  |  campaign |  |
|  |U |  |  ---+----------+-----------+----------+------   ||  |  history] |  |
|  |E |  |                                                 ||  +-----------+  |
|  |U |  +------------------------------------------------+|                 |
|  |E |  +------------------------------------------------+|  +-----------+  |
|  |  |  |  GEOSPATIAL THREAT PLOT                         ||  | IOC FEED  |  |
|  +--+  |  (D3 mercator with plotted threat origins)      ||  |           |  |
|  +--+  |                                                 ||  | [Tabular  |  |
|  |AS|  |     o RUS        o CHN                          ||  |  format   |  |
|  |SE|  |           o IRN                                 ||  |  with     |  |
|  |T |  |                       o PRK                     ||  |  coord-   |  |
|  |  |  +------------------------------------------------+|  |  style    |  |
|  +--+  |                                                    |  IDs]      |  |
|     |                                                    |  +-----------+  |
|     |                                                    |  +-----------+  |
|     |                                                    |  | COLLAB    |  |
|     |                                                    |  +-----------+  |
+=====+====================================================+=================+
| ZONE EPSILON -- ATT&CK Grid + Velocity (80px fixed)                       |
| [IA][EX][PE][PE][DE][CA][DI][LM][CO][EX][IM] | _/~\_ _/~\_ _/~\_ _/~\_  |
|                                                              Abhinav Kadam |
+============================================================================+
```

**Visual Weight Distribution:**
- Zone Gamma is the cartographic centre. The coordinate grid gives it a measured, scientific quality. Timeline nodes and geo markers are plotted with precision -- not floating in arbitrary space.
- Zone Beta is a narrow, high-density column. Cards are more compact than in STRATCOM or NIGHTWATCH -- reduced to essential fused narrative + severity indicator + single-row action bar. This compactness allows more vertical space for the Asset Risk Pulse below.
- Zone Delta uses a dossier format for the threat actor panel -- structured like an intelligence agency file card with labelled fields and monospaced data.
- Zone Epsilon divides cleanly into left (ATT&CK matrix cells) and right (sparklines) with a thin vertical separator of `--ts-border-subtle`.

### Glass Layer Specification

| Zone | Background RGBA | Backdrop Blur | Border | Box Shadow |
|------|----------------|---------------|--------|------------|
| Alpha | `rgba(10, 15, 26, 0.80)` | `blur(48px)` | Bottom: `1px solid rgba(255, 255, 255, 0.03)` | `0 2px 8px rgba(2, 4, 8, 0.3)` |
| Beta | `rgba(10, 15, 26, 0.70)` | `blur(40px)` | `1px solid rgba(255, 255, 255, 0.03)` | `0 0 30px rgba(0, 229, 255, 0.03)` |
| Gamma | `rgba(10, 15, 26, 0.55)` | `blur(40px)` | `1px solid rgba(0, 229, 255, 0.2)` all sides | `inset 0 0 60px rgba(2, 4, 8, 0.3)` (inward shadow creates recessed surface feel) |
| Delta | `rgba(10, 15, 26, 0.50)` | `blur(40px)` | `1px solid rgba(255, 255, 255, 0.03)` | none |
| Epsilon | `rgba(10, 15, 26, 0.80)` | `blur(48px)` | Top: `1px solid rgba(255, 255, 255, 0.03)` | `0 -2px 8px rgba(2, 4, 8, 0.3)` |
| Gamma sub-panels | `rgba(10, 15, 26, 0.65)` | `blur(20px)` | `1px solid rgba(255, 255, 255, 0.03)` | none |
| Grid overlay (Gamma) | none | none | Lines: `1px solid rgba(71, 85, 105, 0.08)` | none |
| Alert Card | `rgba(17, 24, 39, 0.70)` | `blur(20px)` | Top: `1px solid rgba(0, 229, 255, 0.2)`, others: `1px solid rgba(255, 255, 255, 0.03)` | none |
| Selected Card | `rgba(17, 24, 39, 0.85)` | `blur(12px)` | Top: `2px solid rgba(41, 121, 255, 0.5)`, others: `1px solid rgba(0, 229, 255, 0.3)` | `0 0 16px rgba(41, 121, 255, 0.08)` |

### Typography Hierarchy

| Element | Role Token | Font | Size | Weight | Colour Token |
|---------|-----------|------|------|--------|-------------|
| Threat level + alert counts | Subheading | Inter | 18px | 600 | `--ts-text-primary` |
| Alert fused narrative | Body | Inter | 14px | 400 | `--ts-text-primary` |
| Alert sub-details (compact) | Caption | Inter | 12px | 400 | `--ts-text-secondary` |
| Action labels | Caption | Inter | 12px | 400 | `--ts-accent-cyan` |
| Timeline axis labels (T+0h, T+2h) | Code/Data | JetBrains Mono | 13px | 400 | `--ts-text-muted` |
| Timeline node labels | Code/Data | JetBrains Mono | 13px | 400 | `--ts-text-primary` |
| ATT&CK stage labels (Y-axis) | Code/Data | JetBrains Mono | 13px | 400 | `--ts-text-secondary` |
| Geo markers (country codes) | Code/Data | JetBrains Mono | 13px | 400 | `--ts-text-secondary` |
| Threat actor dossier fields | Caption | Inter | 12px | 400 | `--ts-text-muted` (labels), `--ts-text-primary` (values) |
| Dossier data values | Code/Data | JetBrains Mono | 13px | 400 | `--ts-text-primary` |
| Coordinate grid numbers | Caption | Inter | 12px | 400 | `--ts-text-muted` at 30% opacity |
| Watermark | Code/Data | JetBrains Mono | 11px | 400 | `--ts-text-muted` at 15% opacity, tracking +0.1em |

### Motion Notes

| Trigger | Animation | Duration | Easing | Notes |
|---------|-----------|----------|--------|-------|
| New alert enters queue | `fadeIn` + `translateY(8px)` | 200ms | ease-out | Standard. Cards are compact so the visual displacement is small. |
| Critical alert | Top border colour transitions from `--ts-accent-cyan` to `--ts-accent-red` | 300ms | ease-in-out | Colour shift on the 1px top line. No pulse -- the line changes state permanently until severity changes. |
| Timeline node appears (new detection) | Node scales from `scale(0)` to `scale(1)` at its plotted coordinate | 200ms | ease-out | Node materialises at its exact coordinate position. Like a point being plotted on a map. |
| Investigation mode transition | Grid overlay opacity increases from 8% to 15%, sub-panels reflow | 300ms | ease-in-out | The coordinate grid becomes more visible, reinforcing the spatial metaphor as the analyst zooms into investigation. |
| Geo marker update | New marker fades in at coordinates | 200ms | ease-out | If associated with active threat actor, a 1px line connects marker to threat actor dossier in Delta (rendered as an SVG path, 300ms draw animation). |
| Hover on timeline node | Tooltip appears with `fadeIn`, 150ms. Node gains `--ts-accent-cyan` ring, 100ms. | 100-150ms | ease-out | Tooltip shows: technique name, timestamp, confidence level, associated IOCs. |
| ATT&CK cell state change | Background fill crossfade | 300ms | ease-in-out | Standard data transition timing. |
| Sparkline update | Path morph | 300ms | ease-in-out | Standard. |
| Kill chain highlight (select alert) | Staggered row highlight on Y-axis, 30ms delay per row | 30ms stagger, 200ms per row | ease-out | Rows light up top-to-bottom, showing kill chain progression as a sequential reveal. |

### Differentiator

MERIDIAN is defined by its **coordinate grid metaphor** and **plotted data points**. Where STRATCOM uses a vertical anchor line and NIGHTWATCH uses floating islands in a void, MERIDIAN treats Zone Gamma as a measured cartographic surface. Data points are not items in a list or nodes in a graph -- they are coordinates plotted on a spatial grid with time on the X-axis and kill chain stage on the Y-axis. This creates a unique visual grammar: the analyst reads threat progression the way an intelligence officer reads troop movements on a situation map. The inset shadow on Zone Gamma reinforces this -- the centre of the screen feels like a recessed plotting surface, a table the analyst looks down into rather than a screen they look at.

---

## Recommended Direction Summary

### Recommendation: Direction 1 -- STRATCOM

**Rationale:**

STRATCOM is the direction that most faithfully serves the Logic Map's core finding: **zero-pivot intelligence fusion at the moment of triage.**

Here is why:

1. **Visual weight hierarchy matches cognitive priority.** The Logic Map identifies the Priority Triage Queue as the primary decision-making surface. STRATCOM assigns it the highest visual weight (75% glass opacity, unique left-edge cyan border) while keeping the intelligence rail (Delta) deliberately receded at 50% opacity. This weight distribution maps directly to the analyst's attention allocation: primary decisions left, context right, investigation centre.

2. **The single-edge anchor is operationally sound.** The 1px cyan left-edge on Zone Beta is not a decorative choice -- it creates a persistent vertical anchor point that the analyst's eye returns to at the start of every triage cycle. This directly supports the Hick's Law recommendation in the Logic Map: the analyst always knows where to look to begin a decision.

3. **Simplest mode transition.** STRATCOM's ambient-to-investigation transition is a single crossfade in Zone Gamma (300ms). NIGHTWATCH requires a two-phase exit-then-enter animation (450ms total). MERIDIAN requires grid opacity changes plus panel reflow. STRATCOM's transition is the fastest to execute and the least disorienting -- which matters when an analyst transitions to investigation mode under time pressure during a P1 incident.

4. **Highest information density without sacrificing readability.** STRATCOM uses the full Subheading type role (18px/600) for fused alert narratives, providing strong legibility in the primary decision zone. MERIDIAN compresses alerts to Body (14px/400) to achieve compactness, which may sacrifice scan speed under stress. STRATCOM keeps the alerts large where they matter most.

5. **Most robust at all three target resolutions.** The solid-column layout of STRATCOM (three continuous glass columns flanked by two structural bars) scales predictably from 1920x1080 to 3840x2160. NIGHTWATCH's floating island layout in Gamma requires careful gap management at 1080p where vertical space is constrained. MERIDIAN's coordinate grid requires careful line-weight management at 4K where 1px lines may become imperceptible.

**What to borrow from the other directions:**

- From NIGHTWATCH: the colour-as-threat-barometer concept. STRATCOM should reduce accent colour usage in ambient mode and allow threat severity to drive how much colour is present on screen. This can be applied without changing the layout structure.
- From MERIDIAN: the plotted coordinate approach for the incident timeline in Zone Gamma. Even within STRATCOM's layout, the timeline sub-panel can use a time-vs-stage grid rather than a simple horizontal rail. This adds spatial precision to the investigation workspace.

**Final note:** STRATCOM is the direction that a CISO would look at and immediately understand as a serious operational tool. It does not need a visual gimmick to justify its existence. Its restraint IS its premium signal.

---

*Creative directions produced by the Creative Director, ThreatSaga Plot B: Creative & Visual Swarm.*
*Ready for Critic Agent review. No implementation code in this document -- all specifications are directional for the UI Generator, Motion Designer, and Asset Crafter sub-agents.*
*Cite this document as: `threat-intelligence-dashboard-directions.md`, version 1.0, 2026-03-05.*

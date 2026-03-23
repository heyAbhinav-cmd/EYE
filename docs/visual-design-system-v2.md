ThreatSage Visual Design System (VDS) v2.0

The 2026 Decision-First SOC Interface Standard

Version: 2.0
Date: 2026-03-05

1. Purpose

This document defines the visual language, chromatic hierarchy, motion system, and cognitive load rules for the ThreatSage interface.

The goal is to transform the interface from a log viewer into a decision engine by minimizing analyst fatigue and prioritizing actionable signals.

This specification extends the earlier UI/UX Completion Specification and formalizes the final visual system for implementation.

2. The 2026 Base Environment

ThreatSage uses a deep dark command-center environment optimized for long SOC analyst shifts and OLED displays.

Base Background
Base Background
#05070A
(Onyx Blue-Black)

Purpose:

reduce eye fatigue

maximize contrast for telemetry signals

improve OLED power efficiency

3. Glass Interface Hierarchy

ThreatSage uses three depth layers to create spatial awareness without clutter.

Tier 1 — Surface Layer

Used for passive telemetry panels.

Background: rgba(15,18,25,0.70)
Blur: 8px
Border: rgba(255,255,255,0.05)

Purpose:

background dashboards
log streams
system health panels
Tier 2 — Active Investigation Layer

Used when analysts interact with objects.

Background: rgba(20,25,35,0.85)
Blur: 20px
Border: rgba(255,255,255,0.10)

Purpose:

incident cards
analysis panels
node inspection
Tier 3 — Emergent Alert Layer

Used for high-priority threats.

Background: rgba(30,35,45,0.95)
Blur: 40px
Outer glow enabled

Purpose:

critical alerts
escalated incidents
center-stage warnings
4. Chromatic Hierarchy
The "Loud vs Quiet" Principle

To prevent red fatigue, the system separates threat signals, assets, and human activity.

Category	Element	Colour	Hex
Asset	Crown Jewel	Electric Cyan	#00F2FF
Asset	Honeypot	Amber	#FFB300
Threat	Attacker Node	Neon Red	#FF3B30
Threat	Compromised Asset	Quiet Red	#85141C
Human	Investigating	Purple	#BF5AF2
Telemetry	Data Flow	Accent Blue	#2F81F7
5. Alert Severity System

Alerts follow a left-border severity rule.

Severity	Colour	Hex
Critical	Red	#FF3B30
High	Safety Orange	#FF9500
Medium	Amber	#FFCC00
Low / Info	Steel Grey	#8E8E93
Visual treatment

Critical alerts include:

red glow
full opacity

Lower severity alerts progressively reduce glow intensity.

6. Success & Containment State

To signal threat resolution, ThreatSage introduces a Neutralized Green state.

Neutralized Green
#30D158

When an alert is resolved:

Threat colour → soft green fade

Purpose:

psychological closure
analyst confirmation
clear visual completion
7. Focus Highlight System

Selected objects must always be visually clear.

Focus colour:

Vivid Cyan
#64D2FF

Visual treatment:

2px glowing outer ring

Applied to:

selected asset node
selected alert card
selected incident
selected investigation panel
8. State & Animation Logic
Honeypot Trigger

Visual transition:

ghost state (60% opacity)
→ amber pulse (1Hz)
→ dashed border
Signal Lost

Instead of colour change:

50% desaturation
alpha 0.3

Meaning:

telemetry timeout
not necessarily malicious
Telemetry Flow

Telemetry lines use Accent Blue only.

#2F81F7

Never used for alerts.

9. Animation Timing System
The SOC Rhythm

To maintain consistency across the interface.

Action	Duration	Curve	Purpose
Node Expansion	150-200ms	Ease-out	instant interaction feedback
Panel Transition	200-300ms	Linear-out	smooth context switching
Alert Pulse	1.5-2s	Sine wave	visible but calm
Telemetry Flow	3-5s	Constant	system alive indicator
10. Cognitive Load Rules
The Operational Core

ThreatSage enforces strict rules to prevent analyst fatigue.

Rule 1 — Glow Threshold

Maximum glowing elements:

3 per screen

If a fourth appears:

lowest priority glow is desaturated
Rule 2 — Pulse Restriction

Only one pulsing object per panel.

Purpose:

prevent visual noise
preserve urgency signals
Rule 3 — Glow Decay

After analyst acknowledgement:

Red → Amber

Meaning:

danger handled
investigation ongoing
Rule 4 — Escalation Logic

If a critical alert remains unacknowledged for 3 seconds:

alert expands
background telemetry blurs
alert moves to center stage

Purpose:

force analyst awareness
prevent missed critical threats
11. Incident Clustering
The Decision Engine Rule

To prevent alert spam.

If N alerts share a SessionID or OriginIP
→ collapse into a single Incident Node
Visual treatment

Collapsed card style:

stacked card effect
top card shows highest severity

Example:

+11 alerts

Colour:

#6E7681

Goal:

reduce alert noise
present incidents instead of logs
12. Micro Sparkline (Cluster Preview)

Clustered incidents may include a minimal sparkline preview.

Purpose:

show attack pattern
not detailed analytics

Design rules:

height: 12–16px
width: 60–80px
colour: #6E7681
no animation
no glow

Shown only when:

cluster size > 3 alerts
13. AI Advisory Layer

ThreatSage AI functions as a reasoning assistant, not an authority.

AI may:

suggest investigation
analyze telemetry
recommend mitigation

AI may NOT:

block IP
isolate host
execute containment

All enforcement actions require human analyst approval.

14. Design Principles

ThreatSage follows three principles:

Decision-First Design

The interface prioritizes incidents and decisions, not raw logs.

Cognitive Load Minimization

Visual noise is aggressively reduced through:

clustering
glow limits
pulse restrictions
Human-Authority Model

AI assists analysts but never replaces them.

End of Specification

ThreatSage Visual Design System v2.0 defines the final visual and cognitive interface logic required to implement the ThreatSage SOC platform.
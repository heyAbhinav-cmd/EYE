ThreatSaga — UI/UX Completion Specification

Example header:

# ThreatSaga — UI/UX Completion Specification
Version: 1.0
Date: 2026-03-05

Purpose:
This document defines the remaining UI and interaction components required
to complete the ThreatSaga NIGHTWATCH interface.

Scope:
These components extend the existing dashboard architecture without altering
core system layers or telemetry contracts.
Section 1 — Command Palette
## 1. Command Palette

Purpose:
Provide fast navigation and search across alerts, sessions, assets,
and threat intelligence.

Shortcut:
⌘K (Mac)
Ctrl+K (Windows)

Functions:
- Search alert ID
- Search asset hostname
- Search IP address
- Open attack session
- Jump to case
- Open system pages

Data sources:
- alerts
- sessions
- assets
- IOC database

Example UI:

Search ThreatSaga
────────────────────────

> AL-87234
> ATK-22
> DB-CROWN-01
> 185.231.44.11

Recent
AL-87234 — spearphishing alert
ATK-22 — active intrusion
Section 2 — Notification System
## 2. Notification System

Purpose:
Provide real-time event notifications triggered by critical telemetry events.

Event triggers:
- decoy_trigger
- threat_actor_match
- crown_jewel_proximity
- session_close
- signal_lost

Notification example:

HONEYPOT ACTIVATED
DEC-SSH-01 · credential_probe
185.231.44.11
12:22:10Z

Display rules:

Toast visible for 8 seconds

Critical alerts persist until acknowledged

Multiple events stack vertically

Section 3 — Case Management Interface
## 3. Case Management Interface

Purpose:
Allow SOC analysts to group alerts and sessions into structured investigations.

Workflow:
Alert → Case → Investigation → Containment → Closed

Case object:

{
 "case_id": "CASE-104",
 "session_id": "ATK-22",
 "status": "investigation",
 "assigned_analyst": "analyst_abhinav",
 "created_at": "2026-03-05T12:30:00Z"
}

Case UI sections:

Case Header
Investigation Timeline
Evidence Panel
Analyst Notes
Response Actions
Section 4 — System Health Panel
## 4. System Health Panel

Purpose:
Provide visibility into system infrastructure status and sensor health.

Displayed metrics:

Suricata IDS status
Zeek network monitor
Wazuh agent count
Decoy VM cluster status
Kafka event stream health
Event ingestion rate

Example UI:

SYSTEM HEALTH
────────────────────────

Suricata IDS       ✓ Healthy
Zeek Monitor       ✓ Healthy
Wazuh Agents       42 / 45 online
Decoy VM Cluster   ✓ Active
Kafka Stream       ✓ Stable
Event Rate         3,200 events/min

Location:

Zone Alpha
CommandStrip right section
Section 5 — Integrations / Settings
## 5. Integrations and Settings

Purpose:
Allow administrators to configure system integrations and platform behaviour.

Sections:

Threat Intelligence APIs
Sensor configuration
Demo mode settings
User management
System configuration

Example UI:

SETTINGS
────────────────────────

Threat Intelligence
NVD API Key
[ ************ ]

LLM Advisory
ChatGPT API Key
[ ************ ]

Sensors
Suricata Edge 01   ✓ Connected
Zeek Monitor 02    ✓ Connected
Decoy Cluster      ✓ Active
Section 6 — Final UI Layout
## 6. Updated UI Layout

ThreatSaga NIGHTWATCH interface structure after UI completion.

Dashboard:

CommandStrip
 ├ SystemHealthPanel
 └ Demo mode indicator

Triage Console
 └ Alert cards

OperationsCanvas
 ├ Incident Timeline
 ├ Intruder Presence Layer
 └ Global Threat Heatmap

Threat Intelligence Panel
Notification Center

Additional pages:

/cases
/settings
Final note section (important)

Add something like this:

Design Principle

These components extend the ThreatSaga NIGHTWATCH interface
without modifying the telemetry contracts, signal pipeline,
or event schemas.

All UI components remain driven exclusively by normalized
telemetry events delivered via WebSocket streams.
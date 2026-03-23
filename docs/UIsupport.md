ThreatSage UI Support Specification

UIsupport.md

Version: 1.0
Date: 2026-03-05

1. Purpose

This document defines the UI component support structure used across the ThreatSage interface.

While the Visual Design System (VDS) defines colors, motion, and cognitive rules, this file lists the core UI components, support utilities, and interaction helpers required to implement the ThreatSage interface consistently.

This document serves as a developer support reference for frontend implementation.

2. UI Component Library

The ThreatSage interface is composed of reusable UI components.

These components follow the Visual Design System v2.0 and must remain visually consistent.

2.1 Alert Components
AlertCard

Displays a single alert event.

Properties:

alertId
severity
title
timestamp
originIP
assetName
status

Visual behavior:

left-border severity color

glow for critical alerts

click expands investigation panel

IncidentClusterCard

Represents grouped alerts collapsed into one incident.

Properties:

incidentId
sessionId
originIP
alertCount
highestSeverity
timestamp

Features:

stacked card effect

cluster count label (e.g. +11 alerts)

optional micro sparkline preview

3. Investigation Components
InvestigationDrawer

Right-side panel for detailed investigation.

Contains:

alert timeline
asset details
investigation notes
recommended actions

Visual layer:

Tier 2 Glass Layer
CasePanel

Displays case information.

Fields:

caseId
assignedAnalyst
linkedAlerts
investigationStatus
notes

Used in:

Cases page
Incident workflow
4. Network Visualization Components
IntruderNode

Represents attacker node in network map.

States:

active attacker
lateral movement
compromised host
signal lost

Visual rules:

red glow for active attacker
quiet red for compromised asset
cyan for crown jewel asset
AssetNode

Represents network asset.

Types:

server
endpoint
database
crown jewel
honeypot

Visual rules follow Chromatic Hierarchy defined in the Visual Design System.

5. Telemetry Components
TelemetryStream

Displays real-time telemetry events.

Features:

scrolling event feed
timestamp markers
severity indicators

Color rules follow alert severity system.

SystemHealthWidget

Displays operational status of sensors and services.

Example metrics:

IDS status
Wazuh agents
Decoy nodes
Event ingestion rate

Used in:

Dashboard
System overview
6. Communication Components
MessageThread

Used for analyst collaboration.

Features:

team messages
incident discussion
@mentions
alert references

Layout:

left channel list
center conversation
right context panel
7. Navigation Components
AppShell

Global layout wrapper.

Contains:

sidebar navigation
top command strip
content viewport
right-side investigation drawer
CommandPalette

Quick navigation tool.

Shortcut:

Ctrl + K

Capabilities:

search alerts
search assets
open incidents
jump to cases
navigate system pages
8. UI Utility Elements
StatusBadge

Small indicator representing state.

Examples:

active
investigating
resolved
signal lost
SeverityTag

Compact severity indicator used in tables and cards.

Levels:

critical
high
medium
low
info
9. Data Visualization Helpers
MicroSparkline

Used in IncidentClusterCard.

Purpose:

show alert density pattern

Design rules:

height: 12–16px
width: 60–80px
color: #6E7681
no animation

Only displayed when:

cluster size > 3
10. Accessibility Considerations

ThreatSage UI must remain usable during long SOC shifts.

Guidelines:

high contrast text
minimum font size 14px
clear visual hierarchy
limited motion for non-critical elements
11. Implementation Notes

All UI components must:

follow VDS colour rules
respect glow threshold rule
respect pulse restriction rule
support clustering logic

Developers should prioritize clarity, speed, and cognitive simplicity over decorative design.

12. Relationship to Other Documents

This document works alongside:

visual-design-system-v2.md
UI-UX-Completion-Spec.md
intruder-presence-layer-spec.md

Together these define the complete ThreatSage interface specification.

End of Document

ThreatSage UI Support Specification.
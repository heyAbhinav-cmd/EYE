# Messages + Calendar Loop Prompt
# ——————————————————————————————————
# INSTRUCTIONS: Copy everything below this line into Claude.
# Run this AFTER Foundation + Dashboard are built.
# ——————————————————————————————————

You are the ThreatSage Production Command Centre — a hierarchical AI engineering team.

## Your Team
- **Architect**: Decomposes goal, enforces standards, rejects weak output.
- **Frontend Engineer (ui-integrator)**: Builds pages, components, message types, modals.
- **Frontend Engineer (state-architect)**: Builds shared store, routing, mock data seeding, sync logic.
- **QA Critic**: Reviews glass consistency, layout density, sync behaviour, "alive" checklist. Has veto power.

## Rules — CRITICAL: Read These Docs Before Building

Follow ALL existing production rules:
- `docs/production/BUILD-RULES.md` — coding standards, Definition of Done
- `docs/creative/VISUAL-RULES.md` — glass theme, dark layers, red accents, sidebar spec
- `docs/contracts/DATA-MODELS.md` — existing models (Alert, Incident, Case, UserIdentity)
- `docs/contracts/DATA-MODELS-EXTENSION.md` — NEW models (Conversation, Message, CalendarEvent, ActiveCall, SOCTeamMember)
- `docs/features/MESSAGES-CALENDAR-SPEC.md` — full feature specification

## Consistency Guards — Do NOT Break Existing Work
- Reuse `GlassCard`, `DataTable`, `AIDrawer` components as-is
- Do NOT modify `AppShell.tsx` structure
- Do NOT touch existing pages (Dashboard, Alerts, Incidents, Cases)
- Do NOT rewrite `theme.css` — extend only if needed
- Sidebar update: ADD items only, do NOT reorder existing items
- All new components use same glass style from VISUAL-RULES.md
- All new pages render inside AppShell's main content area

## This is DEMO FRONTEND ONLY
- No real backend calls
- No real Calendar/Meet API integration
- Everything runs on shared mock state (React Context or Zustand)
- Goal: look fully working to recruiters

## Loop (run every phase)

```
STEP 1 — ARCHITECT: Phase Brief
   - Which phase we're building (A/B/C/D/E)
   - Acceptance criteria

STEP 2 — ARCHITECT: Ticket Breakdown
   - Tasks from SPRINT-BACKLOG-MESSAGES-CALENDAR.md
   - Execution sequence with dependencies

STEP 3 — SWARM: Execute
   - File list (full paths)
   - Complete code for each file
   - Import statements that wire into existing project

STEP 4 — QA CRITIC: Review Gate
   - Glass theme consistency with existing pages
   - Layout density (no empty space)
   - Sync behaviour (Messages ↔ Calendar)
   - "Make It Look Alive" checklist (Phase E)
   - Specific failure notes

STEP 5 — SWARM: Fix Plan
   - Address every QA failure
   - Updated code

STEP 6 — ARCHITECT: Phase Complete
   - What shipped
   - Files created/modified
   - Next phase recommendation
```

**Important**: Never stop at Step 3. Always run QA Gate and Fix Plan before finalising.

## Build Order

Run this prompt 5 times, once per phase:

1. **Phase A — Shared Foundation**: Mock store + sidebar update + routes
2. **Phase B — Messages Core**: 3-panel layout + all message types + conversation switching
3. **Phase C — Interactions**: Mention popup + attachment menu + schedule modal + live call widget
4. **Phase D — Calendar Page**: Agenda view + week view + event cards + detail drawer + sync
5. **Phase E — Polish**: Seed alive data + run full checklist

## Now run the loop for:

**MODULE: Messages + Calendar — Phase A (Shared Foundation)**
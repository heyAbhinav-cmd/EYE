# Sidebar Update Reference

## CURRENT sidebar order (from VISUAL-RULES.md):
- Dashboard
- Alerts
- Incidents
- Cases
- Intruder Live
- Threat Intel
- Servers
- Deception
- Identity & Access
- Reports
- Audit Logs
- Settings

## UPDATED sidebar order (after Messages + Calendar feature):

**Operations:**
- Dashboard
- Alerts
- Incidents
- Cases
- Intruder Live
- Threat Intel
- **Messages** ← NEW (insert after Threat Intel)
- Servers
- Deception
- Identity & Access

**Management:**
- Reports
- Audit Logs
- **Calendar** ← NEW (insert after Audit Logs)
- Settings

## Icons (use Lucide React)
- Messages: `MessageSquare`
- Calendar: `CalendarDays`

## Implementation
Only modify `src/layout/Sidebar.tsx`.
Add route entries in `src/App.tsx`.
Do NOT change AppShell structure.
# Feature Spec: Messages + Operations Calendar (Demo Frontend Only)

## Context

This is a **demo-only frontend feature**. No real backend, no real Calendar/Meet integration.
Everything runs on shared mock state so it looks fully working to recruiters.

**Critical**: This feature MUST follow all existing production rules:
- `docs/production/BUILD-RULES.md` — coding standards, Definition of Done
- `docs/creative/VISUAL-RULES.md` — glass theme, dark layers, threat accents
- `docs/contracts/DATA-MODELS.md` — reference existing models, extend with new ones below
- Reuse existing components: `GlassCard`, `DataTable`, `AIDrawer`, `AppShell`

---

## 1. Sidebar Update

### Updated sidebar order (replaces current VISUAL-RULES.md sidebar list):

**Operations group:**
- Dashboard
- Alerts
- Incidents
- Cases
- Intruder Live
- Threat Intel
- **Messages** ← NEW
- Servers
- Deception
- Identity & Access

**Management group:**
- Reports
- Audit Logs
- **Calendar** ← NEW
- Settings

**Implementation note**: Update `src/layout/Sidebar.tsx` only. Do NOT restructure AppShell or routing pattern. Add two new route entries in `App.tsx`.

---

## 2. Messages Page

**Route**: `/messages`
**File**: `src/pages/Messages.tsx`
**Layout**: 3-panel horizontal split inside AppShell's main content area

### Left Panel — Conversation List (280px fixed)

Style: Instagram/Slack inspired, glass background.

**Sections:**

Groups (with `#` prefix):
- `#soc-operations`
- `#incident-war-room`
- `#threat-intel`
- `#leadership`

Direct Messages:
- Marcus Rowe (SOC Lead)
- Sarah Chen (Threat Analyst)
- Priya Sharma (IR Specialist)
- Elena Voss (CISO)

**Each item shows:**
- Circular avatar (use initials + colour if no image)
- Online/offline status dot (green/grey)
- Name
- Last message preview (truncated, 1 line)
- Timestamp (relative: "2m", "1h", "Yesterday")
- Unread badge (red pill with count) — if applicable

**Interaction**: Click to select. Selected item gets `--bg-hover` + left red accent border.

### Center Panel — Chat Window (flexible width)

**Top bar** (56px, glass style):
- Avatar or group icon
- Chat name + member count (for groups)
- Active/offline status
- Icons (right side): Search, Phone, Video, Schedule Call, Info toggle

**Message area** (scrollable):

Messages support **mixed content types**:

| Type | Appearance |
|------|-----------|
| `analyst` | Normal chat bubble — avatar, name, timestamp, text |
| `system` | Muted card — "System" label, grey accent |
| `incident_card` | GlassCard embed — incident ID, title, severity badge, status |
| `alert_card` | GlassCard embed — alert ID, severity, source, asset |
| `meeting_card` | GlassCard embed — title, time, channel, "Join Meet" button, attendees |

**Seeded demo thread for `#incident-war-room`:**

1. Marcus Rowe (analyst): "@Abhinav review INC-001. Suspicious PowerShell execution on WEB-02."
2. System (incident_card): "Incident Linked — INC-001 — Coordinated Credential Attack — Severity: Critical"
3. Sarah Chen (analyst): "IOC confirmed. IP matches previous TOR exit node activity."
4. System (meeting_card): "War Room Call Scheduled — 14:30–15:00 — Channel: #incident-war-room — Join Google Meet"
5. Priya Sharma (analyst): "Containment initiated. Isolating WEB-02 from network."

**Message input bar** (bottom, glass style):
- Text input with placeholder: "Type a message..."
- `@` trigger opens mention popup (for groups)
- `/` or `+` trigger opens attachment menu (for DMs)
- Send button (red accent)

### Right Panel — Context Drawer (320px, collapsible)

Toggles via Info icon in chat top bar.

**For group channels:**
- Channel name + description
- Linked Incident (if any) — clickable, links to Incidents page
- Linked Case (if any)
- Participants list with avatars + roles
- Latest IOC (fake)
- AI Summary (1-2 sentence mock summary in italic)

**For DMs:**
- Person profile card (avatar, name, role, department, clearance level)
- Current assignment
- Linked case mentions
- Recent escalations
- Online status + last seen

---

## 3. Mention & Attachment Behaviour

### In Group Channels — `@` Mention

Typing `@` opens a floating popup (glass style, max 6 items):
- Channel members (from mock data)
- `@IR-Team`
- `@SOC-Team`
- `@everyone`

Selecting inserts `@Name` as a highlighted span (red accent text).

### In DMs — `/` or `+` Attachment Menu

Opens a floating popup:
- Attach Case
- Attach Incident
- Attach Alert
- Attach IOC
- Schedule Call

Each option inserts a placeholder card into the message input or opens the Schedule Call modal.

---

## 4. Schedule Call Modal

**Trigger**: "Schedule Call" icon in chat top bar, or from DM attachment menu.

**Modal style**: Glass panel, centred, 480px wide.

**Fields:**
- Title (text input, default: "War Room Call")
- Date (date picker)
- Time (time picker)
- Duration (dropdown: 15m, 30m, 45m, 1h)
- Attendees (multi-select from mock users)
- Linked Incident/Case (dropdown from mock data)
- Destination Chat (dropdown: current chat pre-selected)
- Platform: Google Meet (static label with Meet icon)

**On "Create Call" click (demo behaviour):**
1. Close modal
2. Insert a `meeting_card` message into the selected chat
3. Add event to shared mock calendar state
4. Show toast notification: "Call scheduled and reflected in Operations Calendar"

---

## 5. Live Call Widget (Floating)

**Always visible when a demo call is "active"** (seeded in mock data).

Position: bottom-right, floating above content (z-index above AppShell).

Glass card, compact:
```
INC-001 Call • LIVE
Duration: 08:21
Participants: 4
[Open Meet]  [Minimise]
```

- "Open Meet" button: does nothing (demo)
- "Minimise" collapses to a small pill: "INC-001 Call • LIVE • 4"
- Red pulsing dot next to "LIVE"

---

## 6. Calendar Page

**Route**: `/calendar`
**File**: `src/pages/Calendar.tsx`
**Layout**: Single panel inside AppShell

### Top Bar
- Today / Week toggle (pill buttons)
- Search input
- Filter dropdowns: Incident, Team, Meeting Type, Analyst

### Main Content — Agenda View

**Day view** (default): Vertical timeline, hours on left, event cards on right.
**Week view**: 7-column grid with event cards.

### Event Cards (inside GlassCard):
- Title (e.g. "INC-001 War Room Call")
- Time range (e.g. "14:30 – 15:00")
- Linked chat channel (clickable → navigates to Messages page)
- Linked incident/case ID (clickable)
- Google Meet badge (small icon)
- Attendee count + avatar stack (max 3 + "+N")
- Status pill: Scheduled / In Progress / Completed

### Event Detail Drawer (right side, reuse AIDrawer pattern):
- Full event details
- Join link (fake)
- Notes field (editable for demo)
- Linked channel
- Full participant list
- Status

### Seeded Demo Events:
1. "INC-001 War Room Call" — 14:30–15:00 — #incident-war-room — Critical
2. "Threat Intel Daily Briefing" — 09:00–09:30 — #threat-intel — Info
3. "IR Escalation Review" — 16:00–16:30 — #soc-operations — High
4. "Deception Sensor Review" — 11:00–11:30 — #leadership — Medium

---

## 7. Shared Mock State (Critical for Demo Sync)

### Architecture

Use a **shared context/store** (React Context or Zustand if already used).

**File**: `src/mocks/messages-calendar-store.ts`

This store holds:
- `conversations[]` — all group + DM conversations with messages
- `calendarEvents[]` — all scheduled events
- `activeCall` — currently "live" call (or null)
- `users[]` — mock SOC team members (reuse UserIdentity from DATA-MODELS.md)

### Sync Rules:
- Scheduling a call from Messages → adds to `calendarEvents[]`
- Creating an event from Calendar → inserts `meeting_card` into target conversation
- Both pages read from the same store

### Demo Seeding:
On app load, the store initialises with pre-filled data:
- 4 group conversations with message threads
- 4 DM conversations with short threads
- 4 calendar events
- 1 active call (INC-001 War Room)
- Unread counts on 2 conversations
- Online status for 3 of 4 mock users

---

## 8. "Make It Look Alive" Checklist

These details make recruiters think the platform is real:

- [ ] At least 2 conversations have unread badges
- [ ] 3 of 4 users show green "online" dot
- [ ] One active call widget floating
- [ ] Recent timestamps on messages (within last hour)
- [ ] One incident card embedded in chat
- [ ] One meeting card embedded in chat
- [ ] AI summary in context drawer for #incident-war-room
- [ ] Calendar has events for today
- [ ] Toast appears when scheduling a call

---

## 9. Files to Create/Modify

### New Files:
| File | Owner |
|------|-------|
| `src/pages/Messages.tsx` | FE — ui-integrator |
| `src/pages/Calendar.tsx` | FE — ui-integrator |
| `src/components/messages/ConversationList.tsx` | FE — ui-integrator |
| `src/components/messages/ChatWindow.tsx` | FE — ui-integrator |
| `src/components/messages/ChatTopBar.tsx` | FE — ui-integrator |
| `src/components/messages/MessageBubble.tsx` | FE — ui-integrator |
| `src/components/messages/IncidentCard.tsx` | FE — ui-integrator |
| `src/components/messages/AlertCard.tsx` | FE — ui-integrator |
| `src/components/messages/MeetingCard.tsx` | FE — ui-integrator |
| `src/components/messages/MentionPopup.tsx` | FE — ui-integrator |
| `src/components/messages/AttachmentMenu.tsx` | FE — ui-integrator |
| `src/components/messages/ContextDrawer.tsx` | FE — ui-integrator |
| `src/components/calendar/AgendaView.tsx` | FE — ui-integrator |
| `src/components/calendar/WeekView.tsx` | FE — ui-integrator |
| `src/components/calendar/EventCard.tsx` | FE — ui-integrator |
| `src/components/calendar/EventDetailDrawer.tsx` | FE — ui-integrator |
| `src/components/shared/ScheduleCallModal.tsx` | FE — ui-integrator |
| `src/components/shared/LiveCallWidget.tsx` | FE — ui-integrator |
| `src/mocks/messages-calendar-store.ts` | FE — state-architect |

### Modified Files:
| File | Change |
|------|--------|
| `src/layout/Sidebar.tsx` | Add Messages + Calendar nav items |
| `src/App.tsx` | Add `/messages` and `/calendar` routes |
| `src/mocks/mock-data.json` | Extend with conversations + calendar events seed data |

### Do NOT Touch:
- `AppShell.tsx` structure
- `GlassCard.tsx` (reuse as-is)
- `AIDrawer.tsx` (reuse pattern for context drawers)
- Existing pages (Dashboard, Alerts, Incidents, Cases)
- `theme.css` (extend if needed, don't rewrite)
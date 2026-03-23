# Sprint Backlog Extension: Messages + Calendar

**These tickets continue from the existing SPRINT-BACKLOG.md (tickets 1–34).**
**Priority: P2.5 — build AFTER Alerts (P2), BEFORE Incidents (P3) or in parallel.**

---

## Phase A — Shared Foundation (do first)

| # | Squad | Task | Files | Depends On |
|---|-------|------|-------|------------|
| 35 | FE — state-architect | Create messages-calendar shared mock store (Context/Zustand) | `src/mocks/messages-calendar-store.ts` | Ticket 10 (mock-data.json) |
| 36 | FE — state-architect | Seed store with 4 conversations, messages, 4 calendar events, 1 active call, 5 mock users | `src/mocks/messages-calendar-store.ts` | #35 |
| 37 | FE — ui-integrator | Update Sidebar: add Messages + Calendar nav items in correct order | `src/layout/Sidebar.tsx` | Ticket 7 |
| 38 | FE — state-architect | Add `/messages` and `/calendar` routes in App.tsx | `src/App.tsx` | #37 |

**Gate**: QA confirms sidebar order matches spec, routes load empty pages, store initialises without errors.

---

## Phase B — Messages Page (core)

| # | Squad | Task | Files | Depends On |
|---|-------|------|-------|------------|
| 39 | FE — ui-integrator | Messages page shell — 3-panel layout (left 280px, centre flex, right 320px collapsible) | `src/pages/Messages.tsx` | #38 |
| 40 | FE — ui-integrator | ConversationList — groups + DMs, avatars, online dots, unread badges, last message preview | `src/components/messages/ConversationList.tsx` | #39, #36 |
| 41 | FE — ui-integrator | ChatTopBar — avatar, name, status, action icons (search, phone, video, schedule, info) | `src/components/messages/ChatTopBar.tsx` | #39 |
| 42 | FE — ui-integrator | MessageBubble — analyst type (avatar, name, timestamp, text) | `src/components/messages/MessageBubble.tsx` | #39 |
| 43 | FE — ui-integrator | IncidentCard embed — GlassCard with incident ID, title, severity badge, status | `src/components/messages/IncidentCard.tsx` | #42 |
| 44 | FE — ui-integrator | AlertCard embed — GlassCard with alert ID, severity, source, asset | `src/components/messages/AlertCard.tsx` | #42 |
| 45 | FE — ui-integrator | MeetingCard embed — GlassCard with title, time, channel, "Join Meet" button, attendees | `src/components/messages/MeetingCard.tsx` | #42 |
| 46 | FE — ui-integrator | ChatWindow — renders message list by type, scrollable, input bar at bottom | `src/components/messages/ChatWindow.tsx` | #42, #43, #44, #45 |
| 47 | FE — ui-integrator | ContextDrawer — group view (linked incident, participants, IOC, AI summary) + DM view (profile, assignment) | `src/components/messages/ContextDrawer.tsx` | #39 |
| 48 | QA | Messages core review: layout density, glass consistency, scroll behaviour, conversation switching | — | #40–#47 |

**Gate**: QA confirms 3-panel layout works, all message types render, conversation switching is smooth.

---

## Phase C — Interactions (mentions, attachments, schedule)

| # | Squad | Task | Files | Depends On |
|---|-------|------|-------|------------|
| 49 | FE — ui-integrator | MentionPopup — `@` trigger in groups, shows channel members + team tags | `src/components/messages/MentionPopup.tsx` | #46 |
| 50 | FE — ui-integrator | AttachmentMenu — `/` or `+` trigger in DMs, shows attach options | `src/components/messages/AttachmentMenu.tsx` | #46 |
| 51 | FE — ui-integrator | ScheduleCallModal — glass modal with form fields, creates meeting card + calendar event | `src/components/shared/ScheduleCallModal.tsx` | #36, #45 |
| 52 | FE — ui-integrator | LiveCallWidget — floating bottom-right, LIVE indicator, minimise toggle | `src/components/shared/LiveCallWidget.tsx` | #36 |
| 53 | FE — state-architect | Wire schedule modal: on submit → insert meeting_card into conversation + add calendarEvent to store + toast | `src/mocks/messages-calendar-store.ts` | #51 |
| 54 | QA | Interactions review: mention popup positioning, modal glass style, toast works, live widget z-index | — | #49–#53 |

**Gate**: QA confirms scheduling flow works end-to-end (modal → chat card → calendar sync → toast).

---

## Phase D — Calendar Page

| # | Squad | Task | Files | Depends On |
|---|-------|------|-------|------------|
| 55 | FE — ui-integrator | Calendar page shell — top bar (today/week toggle, search, filters) + main content | `src/pages/Calendar.tsx` | #38 |
| 56 | FE — ui-integrator | AgendaView — day timeline with event cards | `src/components/calendar/AgendaView.tsx` | #55, #36 |
| 57 | FE — ui-integrator | WeekView — 7-column grid with event cards | `src/components/calendar/WeekView.tsx` | #55, #36 |
| 58 | FE — ui-integrator | EventCard — title, time, linked chat, linked incident, Meet badge, attendee stack | `src/components/calendar/EventCard.tsx` | #56 |
| 59 | FE — ui-integrator | EventDetailDrawer — right panel with full details, join link, notes, participants | `src/components/calendar/EventDetailDrawer.tsx` | #55 |
| 60 | FE — state-architect | Wire calendar: creating event from Calendar → inserts meeting_card into target conversation | `src/mocks/messages-calendar-store.ts` | #53 |
| 61 | QA | Calendar review: glass cards, event detail drawer, sync with Messages, filter UX | — | #55–#60 |

**Gate**: QA confirms both directions of sync work (Messages→Calendar and Calendar→Messages).

---

## Phase E — Polish ("Make It Look Alive")

| # | Squad | Task | Depends On |
|---|-------|------|------------|
| 62 | FE | Seed 2 conversations with unread badges | #40 |
| 63 | FE | Set 3 of 4 users to online with green dot | #36 |
| 64 | FE | Seed 1 active call widget on load (INC-001 War Room) | #52 |
| 65 | FE | Set all message timestamps to within last hour | #36 |
| 66 | FE | Add AI summary text in #incident-war-room context drawer | #47 |
| 67 | FE | Ensure Calendar shows events for "today" (dynamic date) | #56 |
| 68 | QA | Full "alive" checklist — verify all 9 items from spec section 8 | #62–#67 |

**Gate**: QA runs the full "Make It Look Alive" checklist. All 9 items must pass.

---

## Build Sequence Summary

```
Phase A (foundation)  →  Phase B (messages core)  →  Phase C (interactions)
                                                           ↓
                                                      Phase D (calendar)
                                                           ↓
                                                      Phase E (polish)
```

Total new files: **19 created, 3 modified**
Estimated tickets: **34** (tickets 35–68)
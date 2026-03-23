# Data Models Extension: Messages + Calendar (v1.1)

**These models EXTEND the existing DATA-MODELS.md. Do NOT modify existing models.**
**Agents must use these exact fields. No inventing.**

---

## Conversation

```typescript
interface Conversation {
  id: string;
  type: 'group' | 'dm';
  name: string;                    // "#soc-operations" or "Marcus Rowe"
  description?: string;            // group description
  avatarUrl?: string;
  participants: string[];          // userIds
  lastMessage: string;             // preview text (truncated)
  lastMessageAt: string;           // ISO 8601
  unreadCount: number;
  linkedIncidentId?: string;       // for incident-related channels
  linkedCaseId?: string;
}
```

## Message

```typescript
interface Message {
  id: string;
  conversationId: string;
  type: 'analyst' | 'system' | 'incident_card' | 'alert_card' | 'meeting_card';
  authorId?: string;               // null for system messages
  content: string;                 // text content or description
  timestamp: string;               // ISO 8601
  mentions?: string[];             // userIds mentioned
  linkedEntityId?: string;         // incidentId, alertId, or calendarEventId
  linkedEntityType?: 'incident' | 'alert' | 'case' | 'calendar_event';
}
```

## Calendar Event

```typescript
interface CalendarEvent {
  id: string;
  title: string;
  date: string;                    // YYYY-MM-DD
  startTime: string;               // "14:30"
  endTime: string;                 // "15:00"
  durationMinutes: number;
  attendeeIds: string[];
  linkedIncidentId?: string;
  linkedCaseId?: string;
  linkedConversationId?: string;   // which chat channel
  platform: 'google_meet';
  meetLink: string;                // fake URL for demo
  status: 'scheduled' | 'in_progress' | 'completed';
  notes?: string;
  createdBy: string;               // userId
}
```

## Active Call (singleton)

```typescript
interface ActiveCall {
  calendarEventId: string;
  title: string;
  startedAt: string;               // ISO 8601
  participantCount: number;
  linkedIncidentId?: string;
  isMinimised: boolean;
}
```

## SOC Team Member (extends UserIdentity)

```typescript
// Reuse UserIdentity from DATA-MODELS.md, add these display fields:
interface SOCTeamMember extends UserIdentity {
  title: string;                   // "SOC Lead", "Threat Analyst", etc.
  isOnline: boolean;
  lastSeen?: string;               // ISO 8601 (shown when offline)
  currentAssignment?: string;      // e.g. "INC-001"
  recentEscalations?: string[];    // incidentIds
}
```

---

## Mock Users (pre-seeded)

| id | name | title | roleLevel | isOnline |
|----|------|-------|-----------|----------|
| user-001 | Abhinav Kadam | SOC Commander | A | true |
| user-002 | Marcus Rowe | SOC Lead | B | true |
| user-003 | Sarah Chen | Threat Analyst | C | true |
| user-004 | Priya Sharma | IR Specialist | C | true |
| user-005 | Elena Voss | CISO | A | false |
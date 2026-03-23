// Messages + Calendar data model extensions.
// Exact contract from docs/production/DATA-MODELS-EXTENSION.md — do NOT add fields.

export interface Conversation {
  id: string;
  type: 'group' | 'dm';
  name: string;                   // "#soc-operations" or "Marcus Rowe"
  description?: string;
  avatarUrl?: string;
  participants: string[];         // userIds
  lastMessage: string;            // preview text (truncated)
  lastMessageAt: string;          // ISO 8601
  unreadCount: number;
  linkedIncidentId?: string;
  linkedCaseId?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  type: 'analyst' | 'system' | 'incident_card' | 'alert_card' | 'meeting_card';
  authorId?: string;              // undefined for system messages
  content: string;
  timestamp: string;              // ISO 8601
  mentions?: string[];            // userIds
  linkedEntityId?: string;        // incidentId, alertId, calendarEventId
  linkedEntityType?: 'incident' | 'alert' | 'case' | 'calendar_event';
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;                   // YYYY-MM-DD
  startTime: string;              // "14:30"
  endTime: string;                // "15:00"
  durationMinutes: number;
  attendeeIds: string[];
  linkedIncidentId?: string;
  linkedCaseId?: string;
  linkedConversationId?: string;
  platform: 'google_meet';
  meetLink: string;               // fake URL for demo
  status: 'scheduled' | 'in_progress' | 'completed';
  severity?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  notes?: string;
  createdBy: string;              // userId
}

export interface ActiveCall {
  calendarEventId: string;
  title: string;
  startedAt: string;              // ISO 8601
  participantCount: number;
  linkedIncidentId?: string;
  isMinimised: boolean;
}

export interface SOCTeamMember {
  id: string;
  name: string;
  email: string;
  role: 'A' | 'B' | 'C' | 'D' | 'E';
  title: string;                  // "SOC Lead", "Threat Analyst", etc.
  isOnline: boolean;
  lastSeen?: string;              // ISO 8601 (shown when offline)
  currentAssignment?: string;     // e.g. "INC-001"
  recentEscalations?: string[];   // incidentIds
}

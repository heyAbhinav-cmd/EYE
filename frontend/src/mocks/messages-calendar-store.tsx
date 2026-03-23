import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { collaborationService } from '@/services/collaborationService';
import { identityService } from '@/services/identityService';
import type {
  Conversation,
  Message,
  CalendarEvent,
  ActiveCall,
  SOCTeamMember,
} from '@/types/messages';

const SELF_ID = 'user-001';

function toTeamMember(user: {
  id: string;
  name: string;
  email: string;
  role: 'A' | 'B' | 'C' | 'D' | 'E';
  department: string;
}): SOCTeamMember {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    title: user.department || 'Security Team',
    isOnline: false,
  };
}

export interface MessagesCalendarState {
  conversations: Conversation[];
  messages: Message[];
  calendarEvents: CalendarEvent[];
  activeCall: ActiveCall | null;
  users: SOCTeamMember[];
  activeConversationId: string;
}

const INITIAL_STATE: MessagesCalendarState = {
  conversations: [],
  messages: [],
  calendarEvents: [],
  activeCall: null,
  users: [],
  activeConversationId: '',
};

interface MessagesCalendarContextValue {
  state: MessagesCalendarState;
  sendMessage: (msg: Omit<Message, 'id' | 'timestamp'>) => void;
  markRead: (conversationId: string) => void;
  scheduleCall: (event: Omit<CalendarEvent, 'id'>, conversationId: string) => void;
  toggleCallMinimised: () => void;
  dismissCall: () => void;
  setActiveConversation: (conversationId: string) => void;
  getUserById: (id: string) => SOCTeamMember | undefined;
  getConversationById: (id: string) => Conversation | undefined;
  getMessagesForConversation: (conversationId: string) => Message[];
}

const MessagesCalendarContext = createContext<MessagesCalendarContextValue | null>(null);

export function MessagesCalendarProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<MessagesCalendarState>(INITIAL_STATE);

  useEffect(() => {
    let cancelled = false;

    async function loadBaseData() {
      try {
        const [conversationData, userData] = await Promise.all([
          collaborationService.listConversations(),
          identityService.list({ page: 1, pageSize: 100 }),
        ]);

        if (cancelled) {
          return;
        }

        const users = userData.data.map(toTeamMember);
        setState((current) => {
          const activeConversationId =
            current.activeConversationId && conversationData.some((conv) => conv.id === current.activeConversationId)
              ? current.activeConversationId
              : conversationData[0]?.id ?? '';

          return {
            ...current,
            conversations: conversationData as Conversation[],
            users,
            activeConversationId,
            messages: activeConversationId
              ? current.messages.filter((message) => message.conversationId === activeConversationId)
              : [],
          };
        });
      } catch {
        if (!cancelled) {
          setState((current) => ({
            ...current,
            conversations: [],
            users: [],
            activeConversationId: '',
            messages: [],
          }));
        }
      }
    }

    void loadBaseData();
    const handler = () => { void loadBaseData(); };
    window.addEventListener('eye_mock_config_changed', handler);

    return () => {
      cancelled = true;
      window.removeEventListener('eye_mock_config_changed', handler);
    };
  }, []);

  useEffect(() => {
    if (!state.activeConversationId) {
      setState((current) => ({ ...current, messages: [] }));
      return;
    }

    let cancelled = false;

    async function loadMessages() {
      try {
        const messages = await collaborationService.listMessages(state.activeConversationId);
        if (!cancelled) {
          setState((current) => ({
            ...current,
            messages: messages as Message[],
          }));
        }
      } catch {
        if (!cancelled) {
          setState((current) => ({ ...current, messages: [] }));
        }
      }
    }

    void loadMessages();
    return () => {
      cancelled = true;
    };
  }, [state.activeConversationId]);

  const api = useMemo<MessagesCalendarContextValue>(() => ({
    state,

    sendMessage: (msg) => {
      if (!msg.conversationId) {
        return;
      }

      const pendingMessage: Message = {
        ...msg,
        id: `msg-${Date.now()}`,
        timestamp: new Date().toISOString(),
      };

      setState((current) => ({
        ...current,
        messages: [...current.messages, pendingMessage],
        conversations: current.conversations.map((conversation) =>
          conversation.id === msg.conversationId
            ? {
                ...conversation,
                lastMessage: pendingMessage.content,
                lastMessageAt: pendingMessage.timestamp,
              }
            : conversation
        ),
      }));

      void collaborationService.postMessage(msg.conversationId, msg.content);
    },

    markRead: (conversationId) => {
      setState((current) => ({
        ...current,
        conversations: current.conversations.map((conversation) =>
          conversation.id === conversationId ? { ...conversation, unreadCount: 0 } : conversation
        ),
      }));
    },

    scheduleCall: (eventData, conversationId) => {
      const eventId = `evt-${Date.now()}`;
      const event: CalendarEvent = { ...eventData, id: eventId };
      const message: Message = {
        id: `msg-${Date.now()}`,
        conversationId,
        type: 'meeting_card',
        content: `${event.title} Scheduled — ${event.startTime}–${event.endTime} — Join Google Meet`,
        timestamp: new Date().toISOString(),
        linkedEntityId: eventId,
        linkedEntityType: 'calendar_event',
      };

      setState((current) => ({
        ...current,
        calendarEvents: [...current.calendarEvents, event],
        messages: current.activeConversationId === conversationId ? [...current.messages, message] : current.messages,
        conversations: current.conversations.map((conversation) =>
          conversation.id === conversationId
            ? { ...conversation, lastMessage: message.content, lastMessageAt: message.timestamp }
            : conversation
        ),
        activeCall: {
          calendarEventId: event.id,
          title: event.title,
          startedAt: new Date().toISOString(),
          participantCount: event.attendeeIds.length,
          linkedIncidentId: event.linkedIncidentId,
          isMinimised: false,
        },
      }));
    },

    toggleCallMinimised: () => {
      setState((current) => ({
        ...current,
        activeCall: current.activeCall
          ? { ...current.activeCall, isMinimised: !current.activeCall.isMinimised }
          : null,
      }));
    },

    dismissCall: () => {
      setState((current) => ({ ...current, activeCall: null }));
    },

    setActiveConversation: (conversationId) => {
      setState((current) => ({
        ...current,
        activeConversationId: conversationId,
        conversations: current.conversations.map((conversation) =>
          conversation.id === conversationId ? { ...conversation, unreadCount: 0 } : conversation
        ),
      }));
    },

    getUserById: (id) => state.users.find((user) => user.id === id),
    getConversationById: (id) => state.conversations.find((conversation) => conversation.id === id),
    getMessagesForConversation: (conversationId) =>
      state.messages.filter((message) => message.conversationId === conversationId),
  }), [state]);

  return (
    <MessagesCalendarContext.Provider value={api}>
      {children}
    </MessagesCalendarContext.Provider>
  );
}

export function useMessagesCalendar(): MessagesCalendarContextValue {
  const ctx = useContext(MessagesCalendarContext);
  if (!ctx) {
    throw new Error('useMessagesCalendar must be used within MessagesCalendarProvider');
  }
  return ctx;
}

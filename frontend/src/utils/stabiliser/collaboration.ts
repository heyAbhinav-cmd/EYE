// src/utils/stabiliser/collaboration.ts
import { extractArray, safeStr, safeNum, safeArr, normaliseDate } from './base';

export interface StabilisedConversation {
  id: string;
  type: string;
  name: string;
  description: string;
  participants: string[];
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  linkedIncidentId: string | null;
}

export interface StabilisedMessage {
  id: string;
  conversationId: string;
  type: string;
  authorId: string;
  content: string;
  timestamp: string;
  mentions: string[];
}

export function normaliseConversation(raw: unknown): StabilisedConversation {
  const r = raw as Record<string, unknown>;
  const rawType = safeStr(r?.type || r?.channel_type || r?.kind, 'dm');
  return {
    id: safeStr(r?.id || r?.conversation_id, `CONV-${Date.now()}`),
    type: rawType === 'direct' ? 'dm' : rawType,
    name: safeStr(r?.name || r?.title || r?.subject, 'Conversation'),
    description: safeStr(r?.description || r?.about, ''),
    participants: safeArr<string>(r?.participants || r?.members || r?.users),
    lastMessage: safeStr(r?.lastMessage || r?.last_message || r?.preview, ''),
    lastMessageAt: normaliseDate(r?.lastMessageAt || r?.lastMessageTime || r?.last_message_at || r?.updatedAt),
    unreadCount: safeNum(r?.unreadCount || r?.unread_count || r?.unread, 0),
    linkedIncidentId: r?.linkedIncidentId ? safeStr(r.linkedIncidentId) :
                      r?.incident_id ? safeStr(r.incident_id) : null,
  };
}

export function normaliseMessage(raw: unknown): StabilisedMessage {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.message_id, `MSG-${Date.now()}`),
    conversationId: safeStr(r?.conversationId || r?.conversation_id || r?.channelId, ''),
    type: safeStr(r?.type || r?.message_type, 'text'),
    authorId: safeStr(r?.authorId || r?.author_id || r?.senderId || r?.sender_id || r?.userId || r?.user_id, 'unknown'),
    content: safeStr(r?.content || r?.text || r?.body || r?.message, ''),
    timestamp: normaliseDate(r?.timestamp || r?.created_at || r?.time),
    mentions: safeArr<string>(r?.mentions || r?.tagged || r?.at),
  };
}

export function normaliseMessageList(response: unknown) {
  return extractArray(response).map(normaliseMessage);
}

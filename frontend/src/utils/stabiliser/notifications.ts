// src/utils/stabiliser/notifications.ts
import { extractArray, safeStr, safeBool, normaliseDate, normalisePagination } from './base';

export interface StabilisedNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  targetId: string | null;
}

export function normaliseNotification(raw: unknown): StabilisedNotification {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.notification_id, `NOTIF-${Date.now()}`),
    type: safeStr(r?.type || r?.notification_type || r?.category, 'info'),
    title: safeStr(r?.title || r?.subject || r?.name, 'Notification'),
    message: safeStr(r?.message || r?.body || r?.content || r?.description, ''),
    timestamp: normaliseDate(r?.timestamp || r?.created_at || r?.time),
    read: safeBool(r?.read || r?.is_read || r?.seen),
    targetId: r?.targetId ? safeStr(r.targetId) :
              r?.target_id ? safeStr(r.target_id) :
              r?.entityId ? safeStr(r.entityId) : null,
  };
}

export function normaliseNotificationList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseNotification),
    pagination: normalisePagination(response),
  };
}

import { apiFetch } from '@/utils/mockConfig';
import { normaliseNotificationList } from '@/utils/stabiliser';
import type { StabilisedNotification } from '@/utils/stabiliser/notifications';

const PAGE = 'notifications' as const;

export interface NotificationListResponse {
  data: StabilisedNotification[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export const notificationService = {
  async list(): Promise<NotificationListResponse> {
    const raw = await apiFetch<unknown>(PAGE, '/api/v1/notifications');
    return normaliseNotificationList(raw) as NotificationListResponse;
  },

  async markAllRead(): Promise<void> {
    await apiFetch(PAGE, '/api/v1/notifications/read-all', {
      method: 'PATCH',
    });
  },
};

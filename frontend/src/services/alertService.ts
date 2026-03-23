import type { Alert, AlertFilters, AlertListResponse, AlertStatus } from '@/types/alert';
import { apiFetch } from '@/utils/mockConfig';
import { normaliseAlertList, normaliseAlert } from '@/utils/stabiliser';
import { auditService } from '@/services/auditService';
import { getCurrentRole, hasMinimumRole } from '@/services/authService';

const PAGE = 'alerts' as const;

export const alertService = {
  async list(filters: AlertFilters = {}): Promise<AlertListResponse> {
    const params = new URLSearchParams();
    if (filters.q)         params.set('q',         filters.q);
    if (filters.severity)  params.set('severity',  filters.severity);
    if (filters.status)    params.set('status',     filters.status);
    if (filters.source)    params.set('source',     filters.source);
    if (filters.page)      params.set('page',       String(filters.page));
    if (filters.pageSize)  params.set('pageSize',   String(filters.pageSize));
    if (filters.sortBy)    params.set('sortBy',     filters.sortBy as string);
    if (filters.sortOrder) params.set('sortOrder',  filters.sortOrder);
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/alerts?${params}`);
    return normaliseAlertList(raw) as unknown as AlertListResponse;
  },

  async getById(id: string): Promise<Alert | null> {
    try {
      const raw = await apiFetch<unknown>(PAGE, `/api/v1/alerts/${id}`);
      return normaliseAlert(raw) as unknown as Alert;
    } catch {
      return null;
    }
  },

  async updateStatus(id: string, newStatus: AlertStatus): Promise<{ ok: boolean; error?: string }> {
    const role = getCurrentRole();
    if (!role || !hasMinimumRole('C')) {
      auditService.emit({ actorId: 'current-user', actorRole: role ?? 'E', action: 'alert.status_change', targetType: 'alert', targetId: id, result: 'denied', metadata: { attemptedStatus: newStatus } });
      return { ok: false, error: 'Insufficient clearance. Level C or above required.' };
    }
    try {
      await apiFetch(PAGE, `/api/v1/alerts/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: newStatus }) });
      auditService.emit({ actorId: 'current-user', actorRole: role, action: 'alert.status_change', targetType: 'alert', targetId: id, result: 'success', metadata: { to: newStatus } });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  async createAlert(alert: Partial<Alert>): Promise<{ ok: boolean; error?: string }> {
    const role = getCurrentRole();
    if (!role || !hasMinimumRole('D')) return { ok: false, error: 'Level D+ required.' };
    try {
      await apiFetch(PAGE, '/api/v1/alerts', { method: 'POST', body: JSON.stringify(alert) });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  async getSources(): Promise<string[]> {
    try {
      return await apiFetch<string[]>(PAGE, '/api/v1/alerts/sources');
    } catch {
      return [];
    }
  },
};

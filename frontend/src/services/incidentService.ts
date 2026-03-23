import type { Incident, IncidentFilters, IncidentListResponse, IncidentStatus } from '@/types/incident';
import { apiFetch } from '@/utils/mockConfig';
import { normaliseIncidentList, normaliseIncident, extractArray } from '@/utils/stabiliser';
import { auditService } from '@/services/auditService';
import { getCurrentRole, hasMinimumRole } from '@/services/authService';

const PAGE = 'incidents' as const;

const ANALYST_DISPLAY_NAMES: Record<string, string> = {
  'user-001': 'Abhinav Kadam',
  'user-002': 'Sarah Chen',
  'user-003': 'Marcus Rowe',
  'user-004': 'Priya Sharma',
};

export const incidentService = {
  async list(filters: IncidentFilters = {}): Promise<IncidentListResponse> {
    const params = new URLSearchParams();
    if (filters.severity)  params.set('severity',  filters.severity);
    if (filters.status)    params.set('status',     filters.status);
    if (filters.q)         params.set('q',          filters.q);
    if (filters.page)      params.set('page',        String(filters.page));
    if (filters.pageSize)  params.set('pageSize',    String(filters.pageSize));
    if (filters.sortBy)    params.set('sortBy',      filters.sortBy);
    if (filters.sortOrder) params.set('sortOrder',   filters.sortOrder);
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/incidents?${params}`);
    return normaliseIncidentList(raw) as unknown as IncidentListResponse;
  },

  async getById(id: string): Promise<Incident | null> {
    try {
      const raw = await apiFetch<unknown>(PAGE, `/api/v1/incidents/${id}`);
      return normaliseIncident(raw) as unknown as Incident;
    } catch {
      return null;
    }
  },

  async updateStatus(id: string, newStatus: IncidentStatus): Promise<{ ok: boolean; error?: string }> {
    const role = getCurrentRole();
    if (!role || !hasMinimumRole('B')) {
      auditService.emit({ actorId: 'current-user', actorRole: role ?? 'E', action: 'incident.status_change', targetType: 'incident', targetId: id, result: 'denied' });
      return { ok: false, error: 'Level B+ required.' };
    }
    try {
      await apiFetch(PAGE, `/api/v1/incidents/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: newStatus }) });
      auditService.emit({ actorId: 'current-user', actorRole: role, action: 'incident.status_change', targetType: 'incident', targetId: id, result: 'success', metadata: { to: newStatus } });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  async assign(id: string, userId: string): Promise<{ ok: boolean; error?: string }> {
    const role = getCurrentRole();
    if (!role || !hasMinimumRole('B')) return { ok: false, error: 'Level B+ required.' };
    try {
      await apiFetch(PAGE, `/api/v1/incidents/${id}/assign`, { method: 'PATCH', body: JSON.stringify({ userId }) });
      auditService.emit({ actorId: 'current-user', actorRole: role, action: 'incident.assignment', targetType: 'incident', targetId: id, result: 'success', metadata: { to: userId } });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  userName(userId: string | undefined): string {
    if (!userId) return '—';
    return ANALYST_DISPLAY_NAMES[userId] ?? userId;
  },

  getUsers(): Array<{ id: string; name: string }> {
    return [
      { id: 'unassigned', name: '— Unassign —' },
      ...Object.entries(ANALYST_DISPLAY_NAMES).map(([id, name]) => ({ id, name })),
    ];
  },

  async getAssets(id: string) {
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/incidents/${id}/assets`);
    return extractArray(raw);
  },

  async getEvidence(id: string) {
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/incidents/${id}/evidence`);
    return extractArray(raw);
  },

  async getNotes(id: string) {
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/incidents/${id}/notes`);
    return extractArray(raw);
  },

  async getTasks(id: string) {
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/incidents/${id}/tasks`);
    return extractArray(raw);
  },
};

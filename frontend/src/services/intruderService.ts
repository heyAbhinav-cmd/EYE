import { apiFetch } from '@/utils/mockConfig';
import { normaliseSessionList } from '@/utils/stabiliser';
import { auditService } from './auditService';
import { getCurrentRole, getCurrentUser } from './authService';
import type { LiveSession, SessionFilters, SessionListResponse } from '@/types/intruder';

const PAGE = 'intruder' as const;

export const intruderService = {
  async list(filters: SessionFilters = {}): Promise<SessionListResponse> {
    const params = new URLSearchParams();
    if (filters.severity) params.set('severity', filters.severity);
    if (filters.status)   params.set('status',   filters.status);
    if (filters.q)        params.set('q',         filters.q);
    if (filters.page)     params.set('page',      String(filters.page));
    if (filters.pageSize) params.set('pageSize',  String(filters.pageSize));
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/intruder/sessions?${params}`);
    return normaliseSessionList(raw) as unknown as SessionListResponse;
  },

  async terminate(id: string): Promise<{ ok: boolean; error?: string }> {
    const role = getCurrentRole();
    const user = getCurrentUser();

    if (!role || !['A', 'B'].includes(role)) {
      auditService.emit({
        actorId: user?.id ?? 'unknown', actorRole: role ?? 'E',
        action: 'session.terminate', targetType: 'session', targetId: id,
        result: 'denied', metadata: { reason: 'insufficient clearance' },
      });
      return { ok: false, error: 'Insufficient clearance: Level B+ required.' };
    }

    try {
      await apiFetch(PAGE, `/api/v1/intruder/sessions/${id}/kill`, { method: 'POST' });
      auditService.emit({
        actorId: user!.id, actorRole: role,
        action: 'session.terminate', targetType: 'session', targetId: id,
        result: 'success',
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  /** Kept for backward compat — no-op in API mode */
  _generateRandomEvent(): LiveSession {
    throw new Error('_generateRandomEvent not available in API mode');
  },

  _reset(): void { /* no-op */ },
};

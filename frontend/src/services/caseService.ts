import type { Case, CaseFilters, CaseListResponse, CaseStatus, CreateCasePayload } from '@/types/case';
import { apiFetch } from '@/utils/mockConfig';
import { normaliseCaseList, normaliseCase } from '@/utils/stabiliser';
import { auditService } from '@/services/auditService';
import { getCurrentRole, hasMinimumRole } from '@/services/authService';

const PAGE = 'cases' as const;

function currentUserId(): string {
  const token = localStorage.getItem('eye_jwt') ?? '';
  const map: Record<string, string> = {
    'eye-jwt-level-A': 'user-001', 'eye-jwt-level-B': 'user-002',
    'eye-jwt-level-C': 'user-003', 'eye-jwt-level-D': 'user-004',
  };
  return map[token] ?? 'unknown';
}

export const caseService = {
  async list(filters: CaseFilters = {}): Promise<CaseListResponse> {
    const params = new URLSearchParams();
    if (filters.status)    params.set('status',    filters.status);
    if (filters.q)         params.set('q',          filters.q);
    if (filters.page)      params.set('page',        String(filters.page));
    if (filters.pageSize)  params.set('pageSize',    String(filters.pageSize));
    if (filters.sortBy)    params.set('sortBy',      filters.sortBy);
    if (filters.sortOrder) params.set('sortOrder',   filters.sortOrder);
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/cases?${params}`);
    return normaliseCaseList(raw) as unknown as CaseListResponse;
  },

  async getById(id: string): Promise<Case | null> {
    try {
      const raw = await apiFetch<unknown>(PAGE, `/api/v1/cases/${id}`);
      return normaliseCase(raw) as unknown as Case;
    } catch {
      return null;
    }
  },

  async create(payload: CreateCasePayload): Promise<{ ok: boolean; data?: Case; error?: string }> {
    const role = getCurrentRole();
    if (!role || !hasMinimumRole('B')) {
      auditService.emit({ actorId: currentUserId(), actorRole: role ?? 'E', action: 'case.create', targetType: 'case', targetId: 'new', result: 'denied' });
      return { ok: false, error: 'Level B+ required.' };
    }
    try {
      const data = await apiFetch<Case>(PAGE, '/api/v1/cases', { method: 'POST', body: JSON.stringify(payload) });
      auditService.emit({ actorId: currentUserId(), actorRole: role, action: 'case.create', targetType: 'case', targetId: data.id, result: 'success' });
      return { ok: true, data };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  async addUpdate(id: string, content: string): Promise<{ ok: boolean; error?: string }> {
    const role = getCurrentRole();
    if (!role || !hasMinimumRole('B')) return { ok: false, error: 'Level B+ required.' };
    try {
      await apiFetch(PAGE, `/api/v1/cases/${id}/notes`, { method: 'POST', body: JSON.stringify({ content, authorId: currentUserId() }) });
      auditService.emit({ actorId: currentUserId(), actorRole: role, action: 'case.update', targetType: 'case', targetId: id, result: 'success' });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  async updateStatus(id: string, newStatus: CaseStatus): Promise<{ ok: boolean; error?: string }> {
    const role = getCurrentRole();
    if (!role || !hasMinimumRole('B')) return { ok: false, error: 'Level B+ required.' };
    try {
      await apiFetch(PAGE, `/api/v1/cases/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: newStatus }) });
      auditService.emit({ actorId: currentUserId(), actorRole: role, action: 'case.status_change', targetType: 'case', targetId: id, result: 'success', metadata: { to: newStatus } });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  _reset(): void { /* no-op — data lives in mock engine */ },
};

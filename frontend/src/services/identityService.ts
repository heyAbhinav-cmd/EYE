import { apiFetch } from '@/utils/mockConfig';
import { normaliseUserList } from '@/utils/stabiliser';
import { auditService } from './auditService';
import { getCurrentRole, getCurrentUser } from './authService';
import type { UserAccount, IdentityFilters, IdentityListResponse, AccountStatus } from '@/types/identity';

const PAGE = 'identity' as const;

export const identityService = {
  async list(filters: IdentityFilters = {}): Promise<IdentityListResponse> {
    const params = new URLSearchParams();
    if (filters.status)   params.set('status',   filters.status);
    if (filters.role)     params.set('role',     filters.role);
    if (filters.q)        params.set('q',         filters.q);
    if (filters.page)     params.set('page',      String(filters.page));
    if (filters.pageSize) params.set('pageSize',  String(filters.pageSize));
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/identity/users?${params}`);
    return normaliseUserList(raw) as unknown as IdentityListResponse;
  },

  async toggleLock(id: string): Promise<{ ok: boolean; newStatus?: AccountStatus; error?: string }> {
    const role = getCurrentRole();
    const user = getCurrentUser();

    if (role !== 'A') {
      auditService.emit({
        actorId: user?.id ?? 'unknown', actorRole: role ?? 'E',
        action: 'identity.lock_toggle', targetType: 'user', targetId: id,
        result: 'denied', metadata: { reason: 'insufficient clearance' },
      });
      return { ok: false, error: 'Level A (SOC Lead) required.' };
    }

    try {
      const data = await apiFetch<{ newStatus: AccountStatus }>(PAGE, `/api/v1/identity/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'locked' }),
      });
      auditService.emit({
        actorId: user!.id, actorRole: role,
        action: 'identity.lock_toggle', targetType: 'user', targetId: id,
        result: 'success', metadata: { newStatus: data.newStatus },
      });
      return { ok: true, newStatus: data.newStatus };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  async lockUser(id: string): Promise<{ ok: boolean; error?: string }> {
    try {
      await apiFetch(PAGE, `/api/v1/identity/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'locked' }),
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  async unlockUser(id: string): Promise<{ ok: boolean; error?: string }> {
    try {
      await apiFetch(PAGE, `/api/v1/identity/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'active' }),
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  async setUserClearance(id: string, level: string): Promise<{ ok: boolean; error?: string }> {
    try {
      await apiFetch(PAGE, `/api/v1/identity/users/${id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: level }),
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  _reset(): void { /* no-op */ },
};

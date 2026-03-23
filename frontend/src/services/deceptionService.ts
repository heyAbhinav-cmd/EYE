import { apiFetch } from '@/utils/mockConfig';
import { normaliseTrapList, normaliseTrap } from '@/utils/stabiliser';
import { auditService } from './auditService';
import { getCurrentRole, getCurrentUser } from './authService';
import type {
  DeceptionAsset, DeceptionFilters, DeceptionListResponse, CreateDeceptionPayload,
} from '@/types/deception';

const PAGE = 'deception' as const;

export const deceptionService = {
  async list(filters: DeceptionFilters = {}): Promise<DeceptionListResponse> {
    const params = new URLSearchParams();
    if (filters.type)     params.set('type',     filters.type);
    if (filters.status)   params.set('status',   filters.status);
    if (filters.q)        params.set('q',         filters.q);
    if (filters.page)     params.set('page',      String(filters.page));
    if (filters.pageSize) params.set('pageSize',  String(filters.pageSize));
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/deception/traps?${params}`);
    return normaliseTrapList(raw) as unknown as DeceptionListResponse;
  },

  async getById(id: string): Promise<DeceptionAsset | undefined> {
    try {
      const raw = await apiFetch<unknown>(PAGE, `/api/v1/deception/traps/${id}`);
      return normaliseTrap(raw) as unknown as DeceptionAsset;
    } catch {
      return undefined;
    }
  },

  async deploy(payload: CreateDeceptionPayload): Promise<{ ok: boolean; data?: DeceptionAsset; error?: string }> {
    const role = getCurrentRole();
    const user = getCurrentUser();

    if (!role || !['A', 'B'].includes(role)) {
      auditService.emit({
        actorId: user?.id ?? 'unknown', actorRole: role ?? 'E',
        action: 'deception.deploy', targetType: 'deception', targetId: 'new',
        result: 'denied', metadata: { reason: 'insufficient clearance' },
      });
      return { ok: false, error: 'Level B+ required to deploy deception assets.' };
    }

    try {
      const data = await apiFetch<DeceptionAsset>(PAGE, '/api/v1/deception/traps', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      auditService.emit({
        actorId: user!.id, actorRole: role,
        action: 'deception.deploy', targetType: 'deception', targetId: data.id,
        result: 'success', metadata: { name: data.name, type: data.type },
      });
      return { ok: true, data };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  _reset(): void { /* no-op — data lives in mock engine */ },
};

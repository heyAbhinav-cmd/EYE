import { apiFetch } from '@/utils/mockConfig';
import { normaliseServerList, normaliseServer } from '@/utils/stabiliser';
import type { Server, ServerFilters, ServerListResponse } from '@/types/server';

const PAGE = 'servers' as const;

export const serverService = {
  async list(filters: ServerFilters = {}): Promise<ServerListResponse> {
    const params = new URLSearchParams();
    if (filters.status)    params.set('status',    filters.status);
    if (filters.role)      params.set('role',      filters.role);
    if (filters.q)         params.set('q',          filters.q);
    if (filters.page)      params.set('page',       String(filters.page));
    if (filters.pageSize)  params.set('pageSize',   String(filters.pageSize));
    if (filters.sortBy)    params.set('sortBy',     filters.sortBy ?? 'hostname');
    if (filters.sortOrder) params.set('sortOrder',  filters.sortOrder ?? 'asc');
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/servers?${params}`);
    return normaliseServerList(raw) as unknown as ServerListResponse;
  },

  async getById(id: string): Promise<Server | undefined> {
    try {
      const raw = await apiFetch<unknown>(PAGE, `/api/v1/servers/${id}`);
      return normaliseServer(raw) as unknown as Server;
    } catch {
      return undefined;
    }
  },
};

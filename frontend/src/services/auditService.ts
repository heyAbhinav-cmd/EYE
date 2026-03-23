import { apiFetch } from '@/utils/mockConfig';
import { normaliseAuditList } from '@/utils/stabiliser';

export interface AuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorRole: 'A' | 'B' | 'C' | 'D' | 'E';
  action: string;
  targetType: string;
  targetId: string;
  result: 'success' | 'denied' | 'error';
  metadata?: Record<string, unknown>;
}

export interface AuditFilters {
  page?: number;
  pageSize?: number;
  actorId?: string;
  action?: string;
  result?: 'success' | 'denied' | 'error';
  dateFrom?: string;
  dateTo?: string;
}

export interface AuditListResponse {
  data: AuditLog[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

const PAGE = 'audit' as const;

export const auditService = {
  /** Fire-and-forget — synchronous from caller perspective */
  emit(entry: Omit<AuditLog, 'id' | 'timestamp'>): void {
    apiFetch(PAGE, '/api/v1/audit', {
      method: 'POST',
      body: JSON.stringify({ ...entry, timestamp: new Date().toISOString() }),
    }).catch(() => { /* silently ignore network errors */ });
  },

  async list(filters: AuditFilters = {}): Promise<AuditListResponse> {
    const params = new URLSearchParams();
    if (filters.page)      params.set('page',      String(filters.page));
    if (filters.pageSize)  params.set('pageSize',  String(filters.pageSize));
    if (filters.actorId)   params.set('actorId',   filters.actorId);
    if (filters.action)    params.set('action',    filters.action);
    if (filters.result)    params.set('result',    filters.result);
    if (filters.dateFrom)  params.set('dateFrom',  filters.dateFrom);
    if (filters.dateTo)    params.set('dateTo',    filters.dateTo);
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/audit?${params}`);
    return normaliseAuditList(raw) as unknown as AuditListResponse;
  },

  async getAll(): Promise<readonly AuditLog[]> {
    const result = await auditService.list({ pageSize: 1000 });
    return result.data;
  },

  _reset(): void { /* no-op */ },
};

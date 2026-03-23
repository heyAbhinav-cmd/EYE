import { apiFetch } from '@/utils/mockConfig';
import { normaliseIOCList, normaliseIOC, normaliseDRPList, normaliseCVEList } from '@/utils/stabiliser';
import { auditService } from './auditService';
import { getCurrentRole, getCurrentUser } from './authService';
import type { IOC, IOCFilters, IOCListResponse, DRPSignal } from '@/types/threatIntel';

const PAGE = 'threat-intel' as const;

export const threatIntelService = {
  async list(filters: IOCFilters = {}): Promise<IOCListResponse> {
    const params = new URLSearchParams();
    if (filters.type)     params.set('type',     filters.type);
    if (filters.q)        params.set('q',         filters.q);
    if (filters.page)     params.set('page',      String(filters.page));
    if (filters.pageSize) params.set('pageSize',  String(filters.pageSize));
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/intel/iocs?${params}`);
    return normaliseIOCList(raw) as unknown as IOCListResponse;
  },

  async getById(id: string): Promise<IOC | undefined> {
    try {
      const raw = await apiFetch<unknown>(PAGE, `/api/v1/intel/iocs/${id}`);
      return normaliseIOC(raw) as unknown as IOC;
    } catch {
      return undefined;
    }
  },

  async listDRP(): Promise<DRPSignal[]> {
    const raw = await apiFetch<unknown>(PAGE, '/api/v1/intel/drp');
    return normaliseDRPList(raw).data.map((item) => ({
      id: item.id,
      source: ['twitter', 'reddit', 'news', 'darkweb', 'linkedin', 'paste'].includes(item.platform.toLowerCase())
        ? item.platform.toLowerCase() as DRPSignal['source']
        : 'news',
      severity: item.severity.toUpperCase() as DRPSignal['severity'],
      type: 'brand_mention',
      title: item.content || 'DRP signal',
      summary: item.content || 'DRP signal',
      url: item.url || undefined,
      detectedAt: item.detectedAt,
      keyword: '',
      riskScore: item.severity === 'critical' ? 90 : item.severity === 'high' ? 75 : item.severity === 'medium' ? 55 : 35,
      status: ['new', 'reviewed', 'dismissed', 'escalated'].includes(item.status) ? item.status as DRPSignal['status'] : 'new',
    }));
  },

  async listCVEs() {
    const raw = await apiFetch<unknown>(PAGE, '/api/v1/intel/cves');
    return normaliseCVEList(raw);
  },

  async addTag(id: string, tag: string): Promise<{ ok: boolean; error?: string }> {
    const role = getCurrentRole();
    const user = getCurrentUser();

    if (!role || !['A', 'B'].includes(role)) {
      auditService.emit({
        actorId: user?.id ?? 'unknown', actorRole: role ?? 'E',
        action: 'ioc.tag', targetType: 'ioc', targetId: id,
        result: 'denied', metadata: { tag, reason: 'insufficient clearance' },
      });
      return { ok: false, error: 'Level B+ required to tag IOCs.' };
    }

    try {
      await apiFetch(PAGE, `/api/v1/intel/iocs/${id}/tags`, {
        method: 'POST',
        body: JSON.stringify({ tag: tag.trim().toLowerCase() }),
      });
      auditService.emit({
        actorId: user!.id, actorRole: role,
        action: 'ioc.tag', targetType: 'ioc', targetId: id,
        result: 'success', metadata: { tag: tag.trim().toLowerCase() },
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  async addIOC(ioc: IOC): Promise<{ ok: boolean; error?: string }> {
    const role = getCurrentRole();
    const user = getCurrentUser();
    if (!role || !['A', 'B', 'C'].includes(role)) {
      auditService.emit({
        actorId: user?.id ?? 'unknown', actorRole: role ?? 'E',
        action: 'intel.ioc_add_denied', targetType: 'ioc', targetId: ioc.id,
        result: 'denied', metadata: { reason: 'insufficient clearance' },
      });
      return { ok: false, error: 'Level C+ required to add IOCs.' };
    }
    try {
      await apiFetch(PAGE, '/api/v1/intel/iocs', { method: 'POST', body: JSON.stringify(ioc) });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },

  _reset(): void { /* no-op */ },
};

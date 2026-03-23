// src/utils/stabiliser/audit.ts
import { extractArray, normaliseStatus, safeStr, normaliseDate, normalisePagination } from './base';

export interface StabilisedAuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  result: 'success' | 'denied' | 'error';
  metadata: Record<string, unknown>;
}

export function normaliseAuditLog(raw: unknown): StabilisedAuditLog {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.log_id || r?.audit_id, `AUDIT-${Date.now()}`),
    timestamp: normaliseDate(r?.timestamp || r?.created_at || r?.time),
    actorId: safeStr(r?.actorId || r?.actor_id || r?.userId || r?.user_id, 'unknown'),
    actorRole: safeStr(r?.actorRole || r?.actor_role || r?.role, 'E'),
    action: safeStr(r?.action || r?.event || r?.activity, 'unknown'),
    targetType: safeStr(r?.targetType || r?.target_type || r?.entity, 'unknown'),
    targetId: safeStr(r?.targetId || r?.target_id || r?.entityId, 'unknown'),
    result: normaliseStatus(r?.result || r?.outcome,
      ['success', 'denied', 'error'], 'success'),
    metadata: (r?.metadata && typeof r.metadata === 'object' && !Array.isArray(r.metadata))
      ? r.metadata as Record<string, unknown>
      : {},
  };
}

export function normaliseAuditList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseAuditLog),
    pagination: normalisePagination(response),
  };
}

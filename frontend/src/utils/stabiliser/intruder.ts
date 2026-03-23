// src/utils/stabiliser/intruder.ts
import { extractArray, normaliseSeverity, normaliseStatus, safeStr, normaliseDate, normalisePagination } from './base';

export interface StabilisedSession {
  id: string;
  endpoint: string;
  user: string;
  process: string;
  action: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  timestamp: string;
  status: 'active' | 'terminated';
  entryPoint: string;
}

export function normaliseSession(raw: unknown): StabilisedSession {
  const r = raw as Record<string, unknown>;
  // entryPoint was the source of the toLowerCase crash — always safe-string it
  const rawEntry = r?.entryPoint || r?.entry_point || r?.entrypoint || r?.origin;
  return {
    id: safeStr(r?.id || r?.session_id, `SES-${Date.now()}`),
    endpoint: safeStr(r?.endpoint || r?.host || r?.hostname || r?.ip, 'Unknown'),
    user: safeStr(r?.user || r?.username || r?.actor, 'Unknown'),
    process: safeStr(r?.process || r?.processName || r?.process_name, 'Unknown'),
    action: safeStr(r?.action || r?.activity || r?.event, 'Unknown'),
    severity: normaliseSeverity(r?.severity || r?.level),
    timestamp: normaliseDate(r?.timestamp || r?.created_at || r?.time),
    status: normaliseStatus(r?.status || r?.state,
      ['active', 'terminated'], 'active'),
    entryPoint: safeStr(rawEntry, 'Unknown'),
  };
}

export function normaliseSessionList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseSession),
    pagination: normalisePagination(response),
  };
}

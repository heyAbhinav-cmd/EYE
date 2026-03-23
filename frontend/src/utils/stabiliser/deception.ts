// src/utils/stabiliser/deception.ts
import { extractArray, normaliseStatus, safeStr, safeArr, normaliseDate, normalisePagination } from './base';

export interface StabilisedTrap {
  id: string;
  name: string;
  type: 'honeypot' | 'canary-token' | 'honey-share';
  status: 'active' | 'triggered' | 'disabled';
  deployedAt: string;
  location: string;
  description: string;
  triggers: Array<{
    id: string;
    timestamp: string;
    sourceIp: string;
    action: string;
  }>;
}

export function normaliseTrap(raw: unknown): StabilisedTrap {
  const r = raw as Record<string, unknown>;
  const rawType = safeStr(r?.type || r?.trap_type || r?.category, 'honeypot');
  const type = rawType === 'canary-token' || rawType === 'honey-share' ? rawType : 'honeypot';
  const rawStatus = safeStr(r?.status, 'active').toLowerCase();
  return {
    id: safeStr(r?.id || r?.trap_id, `TRAP-${Date.now()}`),
    name: safeStr(r?.name || r?.label, 'Unnamed Trap'),
    type,
    status: normaliseStatus(rawStatus === 'inactive' ? 'disabled' : rawStatus, ['active', 'triggered', 'disabled'], 'active'),
    deployedAt: normaliseDate(r?.deployedAt || r?.createdAt || r?.created_at),
    location: safeStr(r?.location || r?.ip || r?.ip_address, ''),
    description: safeStr(r?.description || r?.strategy, ''),
    triggers: safeArr<Record<string, unknown>>(r?.triggers).map((trigger, index) => ({
      id: safeStr(trigger?.id || `${safeStr(r?.id, 'TRAP')}-TRIGGER-${index + 1}`),
      timestamp: normaliseDate(trigger?.timestamp),
      sourceIp: safeStr(trigger?.sourceIp || trigger?.source_ip, ''),
      action: safeStr(trigger?.action, ''),
    })),
  };
}

export function normaliseTrapList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseTrap),
    pagination: normalisePagination(response),
  };
}

// src/utils/stabiliser/alerts.ts
import { extractArray, normaliseSeverity, normaliseStatus, safeStr, safeNum, safeArr, normaliseDate, normalisePagination } from './base';

export interface StabilisedAlert {
  id: string;
  timestamp: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  title: string;
  description: string;
  source: string;
  asset: string;
  status: 'new' | 'triaged' | 'escalated' | 'resolved' | 'false_positive';
  confidence: number;
  tags: string[];
  incidentId: string | null;
  mitreTactics: string[];
  createdBy: string;
}

export function normaliseAlert(raw: unknown): StabilisedAlert {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.alert_id, `ALT-${Date.now()}`),
    timestamp: normaliseDate(r?.timestamp || r?.created_at || r?.time),
    severity: normaliseSeverity(r?.severity || r?.level || r?.priority),
    title: safeStr(r?.title || r?.name || r?.message, 'Untitled Alert'),
    description: safeStr(r?.description || r?.details || r?.msg, ''),
    source: safeStr(r?.source || r?.sensor || r?.origin, 'Unknown'),
    asset: safeStr(r?.asset || r?.host || r?.hostname || r?.ip, 'Unknown'),
    status: normaliseStatus(r?.status || r?.state,
      ['new', 'triaged', 'escalated', 'resolved', 'false_positive'], 'new'),
    confidence: safeNum(r?.confidence || r?.score, 80),
    tags: safeArr<string>(r?.tags || r?.labels || r?.categories),
    incidentId: r?.incidentId ? safeStr(r.incidentId) :
                r?.incident_id ? safeStr(r.incident_id) : null,
    mitreTactics: safeArr<string>(r?.mitreTactics || r?.mitre_tactics || r?.tactics),
    createdBy: safeStr(r?.createdBy || r?.created_by || r?.user, 'system'),
  };
}

export function normaliseAlertList(response: unknown): { data: StabilisedAlert[]; pagination: ReturnType<typeof normalisePagination> } {
  return {
    data: extractArray(response).map(normaliseAlert),
    pagination: normalisePagination(response),
  };
}

// src/utils/stabiliser/incidents.ts
import { extractArray, normaliseSeverity, normaliseStatus, safeStr, safeNum, safeArr, normaliseDate, normalisePagination } from './base';

export interface StabilisedIncident {
  id: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  status: 'open' | 'investigating' | 'contained' | 'resolved' | 'closed';
  stage: string;
  alertCount: number;
  alertIds: string[];
  assignedTo: string | null;
  mitreTags: string[];
  createdAt: string;
  updatedAt: string;
}

export function normaliseIncident(raw: unknown): StabilisedIncident {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.incident_id, `INC-${Date.now()}`),
    severity: normaliseSeverity(r?.severity) as 'critical' | 'high' | 'medium' | 'low',
    title: safeStr(r?.title || r?.name, 'Untitled Incident'),
    description: safeStr(r?.description || r?.details, ''),
    status: normaliseStatus(r?.status,
      ['open', 'investigating', 'contained', 'resolved', 'closed'], 'open'),
    stage: safeStr(r?.stage, 'Validate'),
    alertCount: typeof r?.alertCount === 'number' ? r.alertCount :
                typeof r?.alert_count === 'number' ? r.alert_count : safeNum(r?.alertCount || r?.alert_count, 0),
    alertIds: safeArr<string>(r?.alertIds || r?.alert_ids || r?.alerts),
    assignedTo: r?.assignedTo ? safeStr(r.assignedTo) :
                r?.assigned_to ? safeStr(r.assigned_to) : null,
    mitreTags: safeArr<string>(r?.mitreTags || r?.mitre_tags || r?.tactics),
    createdAt: normaliseDate(r?.createdAt || r?.created_at),
    updatedAt: normaliseDate(r?.updatedAt || r?.updated_at || r?.createdAt),
  };
}

export function normaliseIncidentList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseIncident),
    pagination: normalisePagination(response),
  };
}

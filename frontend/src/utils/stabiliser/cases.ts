// src/utils/stabiliser/cases.ts
import { extractArray, normaliseStatus, safeStr, safeArr, normaliseDate, normalisePagination } from './base';

export interface StabilisedCase {
  id: string;
  name: string;
  description: string;
  status: 'open' | 'in_progress' | 'pending_review' | 'closed';
  assignee: string | null;
  createdAt: string;
  updatedAt: string;
  incidentIds: string[];
  updates: unknown[];
  evidenceLinks: string[];
}

export function normaliseCase(raw: unknown): StabilisedCase {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.case_id, `CASE-${Date.now()}`),
    name: safeStr(r?.name || r?.title, 'Untitled Case'),
    description: safeStr(r?.description || r?.details, ''),
    status: normaliseStatus(r?.status,
      ['open', 'in_progress', 'pending_review', 'closed'], 'open'),
    assignee: r?.assignee ? safeStr(r.assignee) :
              r?.assignedTo ? safeStr(r.assignedTo) :
              r?.assigned_to ? safeStr(r.assigned_to) : null,
    createdAt: normaliseDate(r?.createdAt || r?.created_at),
    updatedAt: normaliseDate(r?.updatedAt || r?.updated_at || r?.createdAt),
    incidentIds: safeArr<string>(r?.incidentIds || r?.incident_ids || r?.incidents),
    updates: safeArr<unknown>(r?.updates || r?.notes || r?.timeline),
    evidenceLinks: safeArr<string>(r?.evidenceLinks || r?.evidence_links || r?.evidence),
  };
}

export function normaliseCaseList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseCase),
    pagination: normalisePagination(response),
  };
}

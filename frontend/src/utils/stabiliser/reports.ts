// src/utils/stabiliser/reports.ts
import { extractArray, normaliseStatus, safeStr, safeArr, normaliseDate, normalisePagination } from './base';

export interface StabilisedReport {
  id: string;
  title: string;
  status: 'QUEUED' | 'PROCESSING' | 'DELIVERED' | 'FAILED';
  requestedBy: string;
  requestedAt: string;
  format: string;
  sections: string[];
  recipients: string[];
}

function normaliseReportStatus(val: unknown): StabilisedReport['status'] {
  const s = String(val || '').toUpperCase();
  if (s === 'QUEUED') return 'QUEUED';
  if (s === 'PROCESSING') return 'PROCESSING';
  if (s === 'DELIVERED') return 'DELIVERED';
  if (s === 'FAILED') return 'FAILED';
  return 'QUEUED';
}

export function normaliseReport(raw: unknown): StabilisedReport {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.report_id, `RPT-${Date.now()}`),
    title: safeStr(r?.title || r?.name || r?.subject, 'Untitled Report'),
    status: normaliseReportStatus(r?.status),
    requestedBy: safeStr(r?.requestedBy || r?.requested_by || r?.author, 'Unknown'),
    requestedAt: normaliseDate(r?.requestedAt || r?.requested_at || r?.createdAt),
    format: safeStr(r?.format || r?.file_format, 'PDF'),
    sections: safeArr<string>(r?.sections || r?.parts || r?.chapters),
    recipients: safeArr<string>(r?.recipients || r?.to || r?.emails),
  };
}

export function normaliseReportList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseReport),
    pagination: normalisePagination(response),
  };
}

// Keep normaliseStatus available via re-export for dashboard
export { normaliseStatus };

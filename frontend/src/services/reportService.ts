import { apiFetch } from '@/utils/mockConfig';
import { normaliseReportList } from '@/utils/stabiliser';

export type ReportStatus = 'QUEUED' | 'PROCESSING' | 'DELIVERED' | 'FAILED';

export interface ReportJob {
  id: string;
  title: string;
  recipients: string[];
  cc: string[];
  format: 'PDF' | 'CSV' | 'JSON' | 'HTML';
  dateRange: { from: string; to: string };
  sections: string[];
  notes: string;
  priority: boolean;
  requestedBy: string;
  requestedAt: Date;
  status: ReportStatus;
}

const PAGE = 'reports' as const;

export const reportService = {
  /** Queue a report job. Simulates QUEUED → PROCESSING → DELIVERED lifecycle. */
  queueReport(
    job: Omit<ReportJob, 'id' | 'status'>,
    onStatusChange?: (id: string, status: ReportStatus) => void,
  ): ReportJob {
    const id = `RPT-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;
    const entry: ReportJob = { ...job, id, status: 'QUEUED' };

    // Fire-and-forget API call
    apiFetch(PAGE, '/api/v1/reports', {
      method: 'POST',
      body: JSON.stringify({ ...job, id }),
    }).catch(() => { /* ignore */ });

    // Simulate async lifecycle for UI feedback
    setTimeout(() => {
      entry.status = 'PROCESSING';
      onStatusChange?.(id, 'PROCESSING');
      setTimeout(() => {
        entry.status = 'DELIVERED';
        onStatusChange?.(id, 'DELIVERED');
      }, 1500);
    }, 500);

    return entry;
  },

  async getQueue(): Promise<readonly ReportJob[]> {
    try {
      const raw = await apiFetch<unknown>(PAGE, '/api/v1/reports');
      return normaliseReportList(raw).data.map((report) => ({
        id: report.id,
        title: report.title,
        recipients: report.recipients,
        cc: [],
        format: (report.format || 'PDF') as ReportJob['format'],
        dateRange: { from: '', to: '' },
        sections: report.sections,
        notes: '',
        priority: false,
        requestedBy: report.requestedBy,
        requestedAt: new Date(report.requestedAt),
        status: report.status === 'DELIVERED' || report.status === 'FAILED' || report.status === 'PROCESSING' ? report.status : 'QUEUED',
      }));
    } catch {
      return [];
    }
  },

  nextId(): string {
    return `RPT-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;
  },

  async getKPIs() {
    const raw = await apiFetch<Record<string, unknown>>(PAGE, '/api/v1/reports/kpis');
    return {
      totalAlerts: Number(raw?.totalAlerts || 0),
      criticalAlerts: Number(raw?.criticalAlerts || 0),
      activeIncidents: Number(raw?.activeIncidents || 0),
      openCases: Number(raw?.openCases || 0),
      resolvedAlerts: Number(raw?.resolvedAlerts || 0),
      iocCount: Number(raw?.iocCount || 0),
      honeypotTriggers: Number(raw?.honeypotTriggers || 0),
      topThreatActors: Array.isArray(raw?.topThreatActors) ? raw.topThreatActors : [],
      alertsBySeverity: typeof raw?.alertsBySeverity === 'object' && raw.alertsBySeverity ? raw.alertsBySeverity : {},
      incidentsByStatus: typeof raw?.incidentsByStatus === 'object' && raw.incidentsByStatus ? raw.incidentsByStatus : {},
      casesByStatus: typeof raw?.casesByStatus === 'object' && raw.casesByStatus ? raw.casesByStatus : {},
    };
  },

  async getHistory() {
    const raw = await apiFetch<unknown>(PAGE, '/api/v1/reports/history');
    return normaliseReportList(raw);
  },

  _reset(): void { /* no-op */ },
};

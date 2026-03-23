// Exact match to DATA-MODELS.md Alert contract
export interface Alert {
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
  incidentId?: string;
  mitreTactics?: string[];
}

export type AlertSeverity = Alert['severity'];
export type AlertStatus = Alert['status'];

export interface AlertListResponse {
  data: Alert[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface AlertFilters {
  severity?: AlertSeverity | '';
  status?: AlertStatus | '';
  source?: string;
  q?: string;
  page?: number;
  pageSize?: number;
  sortBy?: keyof Alert;
  sortOrder?: 'asc' | 'desc';
}

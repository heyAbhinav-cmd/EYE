// Exact match to DATA-MODELS.md Incident + TimelineEvent contracts
export interface TimelineEvent {
  timestamp: string;
  type: 'alert_added' | 'status_change' | 'comment' | 'assignment' | 'action';
  actorId: string;
  detail: string;
}

export interface Incident {
  id: string;
  createdAt: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  alertCount: number;
  alertIds: string[];
  status: 'open' | 'investigating' | 'contained' | 'resolved' | 'closed';
  assignedTo?: string;
  timeline: TimelineEvent[];
}

export type IncidentSeverity = Incident['severity'];
export type IncidentStatus   = Incident['status'];

export interface IncidentListResponse {
  data: Incident[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface IncidentFilters {
  severity?: IncidentSeverity | '';
  status?: IncidentStatus | '';
  q?: string;
  page?: number;
  pageSize?: number;
  sortBy?: keyof Pick<Incident, 'createdAt' | 'severity' | 'status' | 'alertCount'>;
  sortOrder?: 'asc' | 'desc';
}

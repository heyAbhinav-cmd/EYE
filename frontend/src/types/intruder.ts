export type SessionSeverity = 'critical' | 'high' | 'medium' | 'low';
export type SessionStatus   = 'active' | 'terminated';

export interface LiveSession {
  id:        string;
  endpoint:  string;
  user:      string;
  process:   string;
  action:    string;
  severity:  SessionSeverity;
  timestamp: string;
  status:    SessionStatus;
}

export interface SessionFilters {
  severity?: SessionSeverity | '';
  status?:   SessionStatus   | '';
  q?:        string;
  page?:     number;
  pageSize?: number;
}

export interface SessionListResponse {
  data: LiveSession[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

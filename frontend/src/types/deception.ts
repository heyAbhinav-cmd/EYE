export type DeceptionType   = 'honeypot' | 'canary-token' | 'honey-share';
export type DeceptionStatus = 'active' | 'triggered' | 'disabled';

export interface DeceptionTrigger {
  id:        string;
  timestamp: string;
  sourceIp:  string;
  action:    string;
}

export interface DeceptionAsset {
  id:          string;
  name:        string;
  type:        DeceptionType;
  status:      DeceptionStatus;
  deployedAt:  string;
  location:    string;
  description: string;
  triggers:    DeceptionTrigger[];
}

export interface DeceptionFilters {
  type?:     DeceptionType   | '';
  status?:   DeceptionStatus | '';
  q?:        string;
  page?:     number;
  pageSize?: number;
}

export interface CreateDeceptionPayload {
  name:        string;
  type:        DeceptionType;
  location:    string;
  description: string;
}

export interface DeceptionListResponse {
  data: DeceptionAsset[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

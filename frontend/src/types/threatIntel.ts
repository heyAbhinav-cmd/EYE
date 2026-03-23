export interface DRPSignal {
  id: string;
  source: 'twitter' | 'reddit' | 'news' | 'darkweb' | 'linkedin' | 'paste';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  type: 'brand_mention' | 'negative_sentiment' | 'data_leak' | 'credential_exposure' |
        'executive_mention' | 'domain_spoof' | 'dark_web_chatter' | 'paste_site';
  title: string;
  summary: string;
  url?: string;
  detectedAt: string;
  keyword: string;
  sentiment?: 'negative' | 'neutral' | 'positive';
  riskScore: number;
  status: 'new' | 'reviewed' | 'dismissed' | 'escalated';
}

export type IOCType = 'ip' | 'domain' | 'hash' | 'cve' | 'url' | 'email' | 'registry';
export type IOCSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
export type IOCTLP = 'TLP:RED' | 'TLP:AMBER' | 'TLP:GREEN' | 'TLP:CLEAR';
export type IOCStatus = 'ACTIVE' | 'EXPIRED';

export interface IOC {
  id:          string;
  indicator:   string;
  type:        IOCType;
  confidence:  number;   // 0–100
  tags:        string[];
  source:      string;
  firstSeen:   string;
  lastSeen:    string;
  description: string;
  // Extended fields for manually-added IOCs
  severity?:   IOCSeverity;
  tlp?:        IOCTLP;
  status?:     IOCStatus;
  addedBy?:    string;
  addedAt?:    string;
  expiresAt?:  string | null;
}

export interface IOCFilters {
  type?:     IOCType | '';
  q?:        string;
  page?:     number;
  pageSize?: number;
}

export interface IOCListResponse {
  data: IOC[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export type ServerStatus = 'online' | 'degraded' | 'offline';
export type ServerRole   = 'web' | 'database' | 'auth' | 'monitoring' | 'backup' | 'workstation';

export interface Server {
  id:         string;
  hostname:   string;
  ip:         string;
  os:         string;
  role:       ServerRole;
  status:     ServerStatus;
  cpu:        number;       // 0–100 %
  memory:     number;       // 0–100 %
  disk:       number;       // 0–100 %
  openAlerts: number;
  lastSeen:   string;       // ISO
  tags:       string[];
}

export interface ServerFilters {
  status?:    ServerStatus | '';
  role?:      ServerRole   | '';
  q?:         string;
  page?:      number;
  pageSize?:  number;
  sortBy?:    'hostname' | 'cpu' | 'memory' | 'disk' | 'openAlerts' | 'lastSeen';
  sortOrder?: 'asc' | 'desc';
}

export interface ServerListResponse {
  data: Server[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

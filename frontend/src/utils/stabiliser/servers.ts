// src/utils/stabiliser/servers.ts
import { extractArray, safeStr, safeNum, safeArr, normaliseDate, normalisePagination } from './base';

export interface StabilisedServer {
  id: string;
  hostname: string;
  ip: string;
  os: string;
  role: string;
  status: 'online' | 'degraded' | 'offline';
  cpu: number;
  memory: number;
  disk: number;
  openAlerts: number;
  lastSeen: string;
  tags: string[];
}

function normaliseServerStatus(val: unknown): StabilisedServer['status'] {
  const s = String(val || '').toLowerCase();
  if (s === 'online') return 'online';
  if (s === 'degraded' || s === 'warning') return 'degraded';
  if (s === 'offline' || s === 'down') return 'offline';
  return 'online';
}

export function normaliseServer(raw: unknown): StabilisedServer {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.server_id, `SRV-${Date.now()}`),
    hostname: safeStr(r?.hostname || r?.name || r?.host, 'Unknown'),
    ip: safeStr(r?.ip || r?.ip_address || r?.ipv4, '0.0.0.0'),
    os: safeStr(r?.os || r?.operating_system || r?.platform, 'Unknown OS'),
    role: safeStr(r?.role || r?.server_role || r?.function, 'Unknown'),
    status: normaliseServerStatus(r?.status || r?.state),
    cpu: safeNum(r?.cpu || r?.cpu_usage, 0),
    memory: safeNum(r?.memory || r?.memory_usage || r?.ram, 0),
    disk: safeNum(r?.disk || r?.disk_usage, 0),
    openAlerts: safeNum(r?.openAlerts || r?.open_alerts || r?.alerts || r?.alert_count, 0),
    lastSeen: normaliseDate(r?.lastSeen || r?.last_seen || r?.updatedAt),
    tags: safeArr<string>(r?.tags || r?.labels),
  };
}

export function normaliseServerList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseServer),
    pagination: normalisePagination(response),
  };
}

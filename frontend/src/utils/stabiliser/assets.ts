// src/utils/stabiliser/assets.ts
import { extractArray, safeStr, safeNum, safeArr, normaliseDate, normalisePagination } from './base';

export interface StabilisedAsset {
  id: string;
  name: string;
  ip: string;
  type: string;
  os: string;
  status: 'Online' | 'Degraded' | 'Offline';
  riskLevel: 'Critical' | 'High' | 'Medium' | 'Low' | 'Normal';
  cpu: number;
  memory: number;
  disk: number;
  alerts: number;
  network: string;
  tags: string[];
  lastSeen: string;
}

function normaliseAssetStatus(val: unknown): StabilisedAsset['status'] {
  const s = String(val || '').toLowerCase();
  if (s === 'online') return 'Online';
  if (s === 'degraded' || s === 'warning') return 'Degraded';
  if (s === 'offline' || s === 'down') return 'Offline';
  return 'Online';
}

function normaliseRiskLevel(val: unknown): StabilisedAsset['riskLevel'] {
  const s = String(val || '').toLowerCase();
  if (s === 'critical' || s === 'crit') return 'Critical';
  if (s === 'high') return 'High';
  if (s === 'medium' || s === 'med') return 'Medium';
  if (s === 'low') return 'Low';
  return 'Normal';
}

export function normaliseAsset(raw: unknown): StabilisedAsset {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.asset_id, `ASSET-${Date.now()}`),
    name: safeStr(r?.name || r?.hostname || r?.host, 'Unknown Asset'),
    ip: safeStr(r?.ip || r?.ip_address || r?.ipv4, '0.0.0.0'),
    type: safeStr(r?.type || r?.asset_type || r?.category, 'Server'),
    os: safeStr(r?.os || r?.operating_system || r?.platform, 'Unknown OS'),
    status: normaliseAssetStatus(r?.status || r?.state),
    riskLevel: normaliseRiskLevel(r?.riskLevel || r?.risk_level || r?.risk || r?.severity),
    cpu: safeNum(r?.cpu || r?.cpu_usage, 0),
    memory: safeNum(r?.memory || r?.memory_usage || r?.ram, 0),
    disk: safeNum(r?.disk || r?.disk_usage, 0),
    alerts: safeNum(r?.alerts || r?.alert_count || r?.openAlerts || r?.open_alerts, 0),
    network: safeStr(r?.network || r?.network_usage || r?.bandwidth, '0 MB/s'),
    tags: safeArr<string>(r?.tags || r?.labels),
    lastSeen: normaliseDate(r?.lastSeen || r?.last_seen || r?.updatedAt),
  };
}

export function normaliseAssetList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseAsset),
    pagination: normalisePagination(response),
  };
}

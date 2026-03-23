// src/utils/stabiliser/dashboard.ts
import { safeStr, safeNum, safeArr } from './base';
import { normaliseIncident } from './incidents';

export interface StabilisedSensorHealth {
  name: string;
  status: 'online' | 'degraded' | 'offline';
  latency: number;
}

export interface StabilisedAlertTimelinePoint {
  time: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface StabilisedDashboard {
  threatScore: number;
  threatScoreTrend: 'rising' | 'falling' | 'stable';
  criticalAlerts: number;
  totalAlerts24h: number;
  openIncidents: number;
  openCases: number;
  sensorHealth: StabilisedSensorHealth[];
  alertsTimeline: StabilisedAlertTimelinePoint[];
}

function normaliseSensorStatus(val: unknown): StabilisedSensorHealth['status'] {
  const s = String(val || '').toLowerCase();
  if (s === 'online') return 'online';
  if (s === 'degraded' || s === 'warning') return 'degraded';
  if (s === 'offline' || s === 'down') return 'offline';
  return 'online';
}

function normaliseTrend(val: unknown): StabilisedDashboard['threatScoreTrend'] {
  const s = String(val || '').toLowerCase();
  if (s === 'rising' || s === 'up') return 'rising';
  if (s === 'falling' || s === 'down') return 'falling';
  return 'stable';
}

function normaliseSensorHealth(raw: unknown): StabilisedSensorHealth {
  const r = raw as Record<string, unknown>;
  return {
    name: safeStr(r?.name || r?.sensor || r?.label, 'Unknown Sensor'),
    status: normaliseSensorStatus(r?.status || r?.state),
    latency: safeNum(r?.latency || r?.latency_ms || r?.ping, 0),
  };
}

function normaliseTimelinePoint(raw: unknown): StabilisedAlertTimelinePoint {
  const r = raw as Record<string, unknown>;
  return {
    time: safeStr(r?.time || r?.hour || r?.timestamp || r?.label, ''),
    critical: safeNum(r?.critical, 0),
    high: safeNum(r?.high, 0),
    medium: safeNum(r?.medium, 0),
    low: safeNum(r?.low, 0),
  };
}

export function normaliseDashboard(response: unknown): StabilisedDashboard {
  const r = response as Record<string, unknown>;
  const raw = (r?.data && typeof r.data === 'object' ? r.data : response) as Record<string, unknown>;
  const sensorHealth = safeArr<unknown>(raw?.sensorHealth || raw?.sensor_health || raw?.sensors).map(normaliseSensorHealth);
  const incidents = safeArr<unknown>(raw?.incidents).map(normaliseIncident);
  return {
    threatScore: safeNum(raw?.threatScore || raw?.threat_score || raw?.score, 0),
    threatScoreTrend: normaliseTrend(raw?.threatScoreTrend || raw?.threat_score_trend || raw?.trend),
    criticalAlerts: safeNum(raw?.criticalAlerts || raw?.critical_alerts, 0),
    totalAlerts24h: safeNum(raw?.totalAlerts24h || raw?.total_alerts_24h || raw?.alerts24h, 0),
    openIncidents: safeNum(raw?.openIncidents || raw?.open_incidents || raw?.activeIncidents, incidents.length),
    openCases: safeNum(raw?.openCases || raw?.open_cases, 0),
    sensorHealth,
    alertsTimeline: safeArr<unknown>(raw?.alertsTimeline || raw?.alerts_timeline || raw?.timeline).map(normaliseTimelinePoint),
  };
}

export function normaliseDashboardSummary(response: unknown) {
  const raw = normaliseDashboard(response);
  const source = ((response as Record<string, unknown>)?.data && typeof (response as Record<string, unknown>).data === 'object'
    ? (response as Record<string, unknown>).data
    : response) as Record<string, unknown>;
  const incidents = safeArr<unknown>(source?.incidents).map(normaliseIncident);

  return {
    threatScore: raw.threatScore,
    threatScoreTrend: raw.threatScoreTrend === 'rising' ? 'up' : raw.threatScoreTrend === 'falling' ? 'down' : 'stable',
    activeIncidents: raw.openIncidents,
    criticalAlerts: raw.criticalAlerts,
    totalAlerts24h: raw.totalAlerts24h,
    openCases: raw.openCases,
    onlineSensors: safeNum(source?.sensorsOnline || source?.onlineSensors, raw.sensorHealth.filter((sensor) => sensor.status === 'online').length),
    totalSensors: safeNum(source?.sensorsTotal || source?.totalSensors, raw.sensorHealth.length),
    sensorHealth: raw.sensorHealth.map((sensor) => ({
      name: sensor.name,
      type: 'IDS' as const,
      status: sensor.status,
      lastSeen: '',
    })),
    alertsTimeline: raw.alertsTimeline.map((point) => ({
      hour: point.time,
      critical: point.critical,
      high: point.high,
      medium: point.medium,
      low: point.low,
    })),
    incidents: incidents.map((incident) => ({
      id: incident.id,
      title: incident.title,
      severity: incident.severity,
      status: incident.status,
      alertCount: incident.alertCount,
      createdAt: incident.createdAt,
    })),
    topThreats: safeArr<Record<string, unknown>>(source?.topThreats).map((item) => ({
      ip: safeStr(item?.ip || item?.sourceIp, ''),
      dest: safeStr(item?.dest || item?.destination, ''),
      protocol: safeStr(item?.protocol, ''),
      severity: safeStr(item?.severity, 'medium'),
      time: safeStr(item?.time || item?.lastSeen, ''),
    })),
  };
}

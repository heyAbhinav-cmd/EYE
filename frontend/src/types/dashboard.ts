export interface SensorStatus {
  name: string;
  type: 'IDS' | 'endpoint' | 'decoy' | 'firewall';
  status: 'online' | 'degraded' | 'offline';
  lastSeen: string;
}

export interface TimelinePoint {
  hour: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface ActiveIncidentItem {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: string;
  alertCount: number;
  createdAt: string;
}

export interface TopThreatItem {
  ip: string;
  dest: string;
  protocol: string;
  severity: string;
  time: string;
}

export interface DashboardSummary {
  threatScore: number;
  threatScoreTrend: 'up' | 'down' | 'stable';
  activeIncidents: number;
  criticalAlerts: number;
  totalAlerts24h: number;
  openCases: number;
  onlineSensors: number;
  totalSensors: number;
  sensorHealth: SensorStatus[];
  alertsTimeline: TimelinePoint[];
  incidents: ActiveIncidentItem[];
  topThreats: TopThreatItem[];
}

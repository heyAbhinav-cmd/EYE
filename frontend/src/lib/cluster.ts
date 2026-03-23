import type { AlertEvent } from "../types/telemetry";

export type IncidentCluster = {
  cluster_id: string;
  key: string; // session_id or origin_ip fallback
  highest_severity: AlertEvent["payload"]["severity"];
  count: number;
  alerts: AlertEvent[];
};

const severityRank: Record<string, number> = {
  critical: 5,
  high: 4,
  medium: 3,
  low: 2,
  info: 1,
};

export function clusterAlerts(alerts: AlertEvent[]): IncidentCluster[] {
  const groups = new Map<string, AlertEvent[]>();

  for (const a of alerts) {
    const key =
      a.session_id ||
      a.payload.origin_ip ||
      "unknown";

    const arr = groups.get(key) || [];
    arr.push(a);
    groups.set(key, arr);
  }

  const clusters: IncidentCluster[] = [];
  for (const [key, arr] of groups.entries()) {
    const highest = arr
      .map(x => x.payload.severity)
      .sort((s1, s2) => (severityRank[s2] ?? 0) - (severityRank[s1] ?? 0))[0] || "info";

    clusters.push({
      cluster_id: `INC-${key}`,
      key,
      highest_severity: highest,
      count: arr.length,
      alerts: arr.sort((a,b) => a.timestamp.localeCompare(b.timestamp)),
    });
  }

  // Sort clusters by highest severity then most alerts
  return clusters.sort((a,b) => {
    const d = (severityRank[b.highest_severity] ?? 0) - (severityRank[a.highest_severity] ?? 0);
    return d !== 0 ? d : b.count - a.count;
  });
}

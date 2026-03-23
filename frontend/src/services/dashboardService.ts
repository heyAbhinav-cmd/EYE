import { apiFetch } from '../utils/mockConfig';
import { extractArray, normaliseDashboardSummary, normaliseDRPList } from '../utils/stabiliser';

const PAGE = 'dashboard' as const;

export interface NetworkStatsPoint {
  time: string;
  packets: number;
  anomalies: number;
}

export interface NetworkStats {
  packetsAnalysed: number;
  anomaliesDetected: number;
  activeConnections: number;
  trafficData: NetworkStatsPoint[];
}

export const dashboardService = {
  getSummary: async () => {
    const [summaryRaw, incidentsRaw] = await Promise.all([
      apiFetch<unknown>(PAGE, '/api/v1/dashboard/summary'),
      apiFetch<unknown>(PAGE, '/api/v1/incidents?page=1&pageSize=3'),
    ]);
    return normaliseDashboardSummary({
      ...(summaryRaw as Record<string, unknown>),
      incidents: (incidentsRaw as Record<string, unknown>)?.data ?? [],
      topThreats: [],
    });
  },

  getTimeline: async () => {
    const raw = await apiFetch<unknown>(PAGE, '/api/v1/dashboard/timeline');
    return extractArray(raw);
  },

  getToolStatus: async () => {
    const raw = await apiFetch<unknown>(PAGE, '/api/v1/integrations/status');
    return extractArray(raw);
  },

  getTopThreats: async () => {
    const raw = await apiFetch<unknown>(PAGE, '/api/v1/threat-intel/top-threats');
    return extractArray<Record<string, unknown>>(raw).map((item) => ({
      ip: String(item?.sourceIp || ''),
      dest: String(item?.destination || ''),
      protocol: String(item?.protocol || ''),
      severity: String(item?.severity || 'medium'),
      time: String(item?.time || ''),
    }));
  },

  getDRPSignals: async () => {
    const raw = await apiFetch<unknown>(PAGE, '/api/v1/intel/drp?status=new,reviewed&limit=10');
    return normaliseDRPList(raw);
  },

  getNetworkStats: async (): Promise<NetworkStats> => {
    const raw = await apiFetch<Record<string, unknown>>(PAGE, '/api/v1/dashboard/network');
    const trafficData = extractArray<Record<string, unknown>>(raw?.trafficData).map((point) => ({
      time: String(point?.time || ''),
      packets: Number(point?.packets || 0),
      anomalies: Number(point?.anomalies || 0),
    }));

    return {
      packetsAnalysed: Number(raw?.packetsAnalysed || 0),
      anomaliesDetected: Number(raw?.anomaliesDetected || 0),
      activeConnections: Number(raw?.activeConnections || 0),
      trafficData,
    };
  },
};

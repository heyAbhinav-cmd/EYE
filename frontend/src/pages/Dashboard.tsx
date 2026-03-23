import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ThreatScore from '@/components/ThreatScore';
import ActiveIncidents from '@/components/ActiveIncidents';
import AlertsTimeline from '@/components/AlertsTimeline';
import SensorHealth from '@/components/SensorHealth';
import AIBriefPanel from '@/components/dashboard/AIBriefPanel';
import MockToggle from '@/components/ui/MockToggle';
import GlassCard from '@/components/GlassCard';
import GenerateReportButton from '@/components/ui/GenerateReportButton';
import { hasMinimumRole } from '@/services/authService';
import { orgConfigService } from '@/services/orgConfigService';
import { nerdService, type NERDResult } from '@/services/nerdService';
import { dashboardService, type NetworkStats } from '@/services/dashboardService';
import { threatIntelService } from '@/services/threatIntelService';
import type { DashboardSummary, TopThreatItem } from '@/types/dashboard';
import type { DRPSignal } from '@/types/threatIntel';

const SOURCE_ICONS: Record<DRPSignal['source'], string> = {
  twitter: 'X', reddit: 'Reddit', news: 'News', darkweb: 'Dark Web', linkedin: 'LinkedIn', paste: 'Paste',
};
const SOURCE_COLORS: Record<DRPSignal['source'], string> = {
  twitter: '#60a5fa', reddit: '#f97316', news: '#4ade80', darkweb: '#ef4444', linkedin: '#93c5fd', paste: '#facc15',
};
const SEV_COLOR: Record<string, string> = {
  CRITICAL: '#ef4444', HIGH: '#f97316', MEDIUM: '#eab308', LOW: '#3b82f6',
};

function formatTimeAgo(iso: string): string {
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000);
  if (h < 1) return '< 1h ago';
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function DRPWidget() {
  const navigate = useNavigate();
  const [orgConfig] = useState(orgConfigService.get());
  const [nerdHits, setNerdHits] = useState<NERDResult[]>([]);
  const [signals, setSignals] = useState<DRPSignal[]>([]);

  useEffect(() => {
    nerdService.scanOrganisationIPs().then(results => setNerdHits(results));
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await threatIntelService.listDRP();
        if (!cancelled) setSignals(res);
      } catch {
        if (!cancelled) setSignals([]);
      }
    }
    load();
    const handler = () => load();
    window.addEventListener('eye_mock_config_changed', handler);
    return () => { cancelled = true; window.removeEventListener('eye_mock_config_changed', handler); };
  }, []);

  const topSignals = signals.filter(s => s.status === 'new').slice(0, 3);
  const exposedOps = nerdHits.filter(r => r.isOperationalIP);

  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
          Digital Risk — {orgConfig.orgName}
        </span>
        <button
          onClick={() => navigate('/threat-intel?tab=digital-risk')}
          className="text-[10px] hover:underline"
          style={{ color: 'var(--accent)' }}
        >
          View all
        </button>
      </div>

      {topSignals.map(signal => (
        <div
          key={signal.id}
          className="flex items-center gap-2 py-2 border-b border-white/[0.06]"
        >
          <span
            className="text-[9px] font-bold px-1 rounded flex-shrink-0"
            style={{ background: SEV_COLOR[signal.severity] + '22', color: SEV_COLOR[signal.severity] }}
          >
            {signal.severity[0]}
          </span>
          <span className="text-[10px] font-semibold flex-shrink-0" style={{ color: SOURCE_COLORS[signal.source] }}>
            {SOURCE_ICONS[signal.source]}
          </span>
          <span className="text-[11px] truncate flex-1" style={{ color: 'var(--text-secondary)' }}>
            {signal.title}
          </span>
          <span className="text-[10px] flex-shrink-0 ml-auto" style={{ color: 'var(--text-muted)' }}>
            {formatTimeAgo(signal.detectedAt)}
          </span>
        </div>
      ))}

      {topSignals.length === 0 && (
        <p className="text-[11px] py-2" style={{ color: 'var(--text-muted)' }}>No new DRP signals.</p>
      )}

      {exposedOps.length > 0 && (
        <div
          className="mt-3 p-2.5 rounded-lg"
          style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}
        >
          <p className="text-[11px] font-semibold" style={{ color: '#ef4444' }}>
            NERD: {exposedOps.length} operational IP{exposedOps.length > 1 ? 's' : ''} found in public reputation database
          </p>
        </div>
      )}
    </GlassCard>
  );
}

type LoadState = 'loading' | 'success' | 'error';

interface TrafficPoint { time: string; packets: number; anomalies: number }

const SEV_BADGE: Record<string, { bg: string; fg: string }> = {
  critical: { bg: 'rgba(239,68,68,0.15)',    fg: 'var(--critical)' },
  high:     { bg: 'rgba(249,115,22,0.15)',   fg: 'var(--high)' },
  medium:   { bg: 'rgba(234,179,8,0.15)',    fg: 'var(--medium)' },
  low:      { bg: 'rgba(77,166,255,0.15)',   fg: 'var(--low)' },
};

function NetworkMonitor({ topThreats }: { topThreats: TopThreatItem[] }) {
  const [network, setNetwork] = useState<NetworkStats>({
    packetsAnalysed: 0,
    anomaliesDetected: 0,
    activeConnections: 0,
    trafficData: [],
  });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await dashboardService.getNetworkStats();
        if (!cancelled) setNetwork(data);
      } catch {
        if (!cancelled) {
          setNetwork({
            packetsAnalysed: 0,
            anomaliesDetected: 0,
            activeConnections: 0,
            trafficData: [],
          });
        }
      }
    }

    load();
    const handler = () => {
      load();
    };
    window.addEventListener('eye_mock_config_changed', handler);
    return () => {
      cancelled = true;
      window.removeEventListener('eye_mock_config_changed', handler);
    };
  }, []);

  const traffic = network.trafficData.length > 0 ? network.trafficData : generateZeroTrafficData();

  const W = 340, H = 80;
  const maxPackets   = Math.max(...traffic.map(d => d.packets));
  const maxAnomalies = Math.max(...traffic.map(d => d.anomalies), 1);
  const n = traffic.length;

  function toPoints(values: number[], maxVal: number): string {
    return values
      .map((v, i) => `${(i / (n - 1)) * W},${H - (v / maxVal) * (H - 4)}`)
      .join(' ');
  }

  return (
    <GlassCard className="p-5 space-y-4">
      <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
        Network Monitor
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
        {[
          { label: 'Packets Analysed',   value: network.packetsAnalysed.toLocaleString('en-GB') },
          { label: 'Anomalies Detected', value: network.anomaliesDetected.toLocaleString('en-GB') },
          { label: 'Active Connections', value: network.activeConnections.toLocaleString('en-GB') },
        ].map(card => (
          <div key={card.label} style={{
            padding: '12px 16px', borderRadius: 8,
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}>
            <p style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4 }}>{card.label}</p>
            <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div>
        <p style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 6 }}>Traffic (last 36 min)</p>
        <div style={{ display: 'flex', gap: 12, marginBottom: 4, fontSize: 9, color: 'var(--text-muted)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 12, height: 2, background: 'var(--accent)', display: 'inline-block' }} /> Packets
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 12, height: 2, background: '#f97316', display: 'inline-block' }} /> Anomalies
          </span>
        </div>
        <svg width={W} height={H} style={{ overflow: 'visible' }}>
          <polyline
            points={toPoints(traffic.map(d => d.packets), maxPackets)}
            fill="none" stroke="var(--accent)" strokeWidth={1.5} strokeLinejoin="round" opacity={0.85}
          />
          <polyline
            points={toPoints(traffic.map(d => d.anomalies), maxAnomalies)}
            fill="none" stroke="#f97316" strokeWidth={1.5} strokeLinejoin="round" opacity={0.85}
          />
        </svg>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
          {[0, 3, 6, 9, 11].map(i => (
            <span key={i} style={{ fontSize: 8, color: 'var(--text-muted)' }}>{traffic[i]?.time}</span>
          ))}
        </div>
      </div>

      <div>
        <p style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 }}>
          Top Threats
        </p>
        {topThreats.length === 0 ? (
          <p style={{ fontSize: 11, color: 'var(--text-muted)', padding: '8px 0' }}>No active threats detected.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
            <thead>
              <tr>
                {['Source IP', 'Destination', 'Protocol', 'Severity', 'Time'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '4px 8px', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topThreats.map((row, i) => {
                const badge = SEV_BADGE[row.severity] ?? SEV_BADGE.medium;
                return (
                  <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '6px 8px', fontFamily: 'monospace', color: 'var(--text-primary)' }}>{row.ip}</td>
                    <td style={{ padding: '6px 8px', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{row.dest}</td>
                    <td style={{ padding: '6px 8px', color: 'var(--text-secondary)' }}>{row.protocol}</td>
                    <td style={{ padding: '6px 8px' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 6, background: badge.bg, color: badge.fg, fontSize: 10, fontWeight: 700, textTransform: 'uppercase' }}>
                        {row.severity}
                      </span>
                    </td>
                    <td style={{ padding: '6px 8px', color: 'var(--text-muted)' }}>{row.time}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </GlassCard>
  );
}

function generateZeroTrafficData(): TrafficPoint[] {
  const now = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getTime() - (11 - i) * 3 * 60 * 1000);
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return { time: `${h}:${m}`, packets: 0, anomalies: 0 };
  });
}

interface MetricChipProps {
  label: string;
  value: string | number;
  color: 'red' | 'orange' | 'green' | 'cyan';
  pulse?: boolean;
  onClick?: () => void;
}

const CHIP_COLOR: Record<MetricChipProps['color'], { fg: string; bg: string; glow: string }> = {
  red:    { fg: 'var(--critical)', bg: 'rgba(239,68,68,0.1)',    glow: 'rgba(239,68,68,0.3)' },
  orange: { fg: 'var(--high)',     bg: 'rgba(249,115,22,0.1)',   glow: 'rgba(249,115,22,0.3)' },
  green:  { fg: '#22c55e',         bg: 'rgba(34,197,94,0.1)',    glow: 'rgba(34,197,94,0.3)' },
  cyan:   { fg: 'var(--accent)',   bg: 'rgba(0,191,255,0.1)',    glow: 'rgba(0,191,255,0.3)' },
};

function MetricChip({ label, value, color, pulse, onClick }: MetricChipProps) {
  const c = CHIP_COLOR[color];
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '6px 14px', borderRadius: 8,
        background: c.bg, border: `1px solid ${c.fg}33`,
        cursor: onClick ? 'pointer' : 'default',
        transition: 'box-shadow 0.2s',
      }}
      onMouseEnter={e => onClick && ((e.currentTarget as HTMLElement).style.boxShadow = `0 0 12px ${c.glow}`)}
      onMouseLeave={e => ((e.currentTarget as HTMLElement).style.boxShadow = 'none')}
    >
      {pulse && (
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: c.fg, animation: 'pulse 1.5s ease-in-out infinite' }} />
      )}
      <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
        {label}
      </span>
      <span style={{ fontSize: 14, fontWeight: 700, color: c.fg }}>{value}</span>
    </button>
  );
}

interface QuickActionBtnProps { label: string; onClick: () => void }
function QuickActionBtn({ label, onClick }: QuickActionBtnProps) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '6px 14px', borderRadius: 8, fontSize: 11, fontWeight: 600,
        background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
        color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.15s',
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(0,191,255,0.08)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent)'; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}
    >
      {label}
    </button>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [orgConfig] = useState(orgConfigService.get());
  const [state, setState] = useState<LoadState>('loading');
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [topThreats, setTopThreats] = useState<TopThreatItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setState('loading');
      setError(null);
      try {
        const [summary, threats] = await Promise.all([
          dashboardService.getSummary() as Promise<DashboardSummary>,
          dashboardService.getTopThreats(),
        ]);
        if (!cancelled) {
          setData(summary);
          setTopThreats(threats as TopThreatItem[]);
          setState('success');
        }
      } catch {
        if (!cancelled) {
          setData(null);
          setTopThreats([]);
          setError('Failed to load dashboard data');
          setState('error');
        }
      }
    }

    load();
    const handler = () => load();
    window.addEventListener('eye_mock_config_changed', handler);
    return () => { cancelled = true; window.removeEventListener('eye_mock_config_changed', handler); };
  }, []);

  const loading = state === 'loading';
  const activeIncidents = data?.incidents ?? [];

  const sensorLabel = data
    ? `${data.onlineSensors ?? data.sensorHealth.filter(s => s.status === 'online').length}/${data.totalSensors ?? data.sensorHealth.length}`
    : '—';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            Security Operations Centre
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {orgConfig.orgName} · {orgConfig.primaryDomain}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
          </p>
          <GenerateReportButton pageTitle="Dashboard" />
          <MockToggle page="dashboard" />
        </div>
      </div>

      <AIBriefPanel />

      {loading && (
        <div style={{ display: 'flex', gap: 8 }}>
          {[1,2,3,4].map(i => (
            <div key={i} style={{ width: 120, height: 36, background: 'rgba(255,255,255,0.06)', borderRadius: 8, animation: 'pulse 1.5s ease-in-out infinite' }} />
          ))}
        </div>
      )}

      {!loading && !error && !data && (
        <div style={{ padding: '12px 0', color: 'var(--text-muted)', fontSize: 12 }}>
          No dashboard data available.
        </div>
      )}

      {!loading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <MetricChip
            label="Critical"
            value={data?.criticalAlerts ?? 0}
            color="red"
            pulse={(data?.criticalAlerts ?? 0) > 0}
            onClick={() => navigate('/alerts?severity=critical')}
          />
          <MetricChip
            label="Open Cases"
            value={data?.openCases ?? 0}
            color="orange"
            onClick={() => navigate('/cases?status=open')}
          />
          <MetricChip
            label="Sensors"
            value={sensorLabel}
            color="green"
            onClick={() => navigate('/assets')}
          />
          <MetricChip
            label="Threat Score"
            value={data?.threatScore ?? 0}
            color="cyan"
          />
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {hasMinimumRole('D') && (
          <QuickActionBtn label="+ Create Alert" onClick={() => navigate('/alerts?action=create')} />
        )}
        {hasMinimumRole('D') && (
          <QuickActionBtn label="+ Open Case" onClick={() => navigate('/cases?new=true')} />
        )}
        {hasMinimumRole('C') && (
          <QuickActionBtn label="Threat Intel" onClick={() => navigate('/threat-intel')} />
        )}
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div
          className="cursor-pointer transition-all hover:ring-1 hover:ring-cyan-500/40 rounded-xl"
          onClick={() => navigate('/alerts?severity=critical')}
          title="View critical alerts"
        >
          <ThreatScore
            score={data?.threatScore ?? 0}
            trend={data?.threatScoreTrend ?? 'stable'}
            criticalAlerts={data?.criticalAlerts ?? 0}
            totalAlerts24h={data?.totalAlerts24h ?? 0}
            loading={loading}
            error={state === 'error' ? error : null}
          />
        </div>

        {hasMinimumRole('D') && (
          <div className="col-span-2">
            <ActiveIncidents
              incidents={activeIncidents}
              totalActive={data?.activeIncidents ?? 0}
              loading={loading}
              error={state === 'error' ? error : null}
            />
          </div>
        )}
      </div>

      {hasMinimumRole('C') && (
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2">
            <AlertsTimeline
              data={data?.alertsTimeline ?? []}
              loading={loading}
              error={state === 'error' ? error : null}
            />
          </div>
          <SensorHealth
            sensors={data?.sensorHealth ?? []}
            loading={loading}
            error={state === 'error' ? error : null}
          />
        </div>
      )}

      <NetworkMonitor topThreats={topThreats} />

      {hasMinimumRole('C') && <DRPWidget />}
    </div>
  );
}

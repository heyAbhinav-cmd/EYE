import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Sparkles, RefreshCw, ScanLine } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid,
} from 'recharts';
import GlassCard from '@/components/GlassCard';
import MockToggle from '@/components/ui/MockToggle';
import GenerateReportButton from '@/components/ui/GenerateReportButton';
import { llmService } from '@/services/llmService';
import { hasMinimumRole } from '@/services/authService';
import { showConfirmDialog } from '@/components/ui/ConfirmDialog';
import { auditService } from '@/services/auditService';
import { getCurrentUser } from '@/services/authService';
import { orgConfigService } from '@/services/orgConfigService';
import { mockConfig } from '@/utils/mockConfig';
import { assetService } from '@/services/assetService';

// ─── Asset Types ───────────────────────────────────────────────────────────

type AssetType =
  | 'Web Server'
  | 'Database'
  | 'Auth Server'
  | 'Endpoint'
  | 'Honeypot / Decoy'
  | 'Firewall'
  | 'VPN Node'
  | 'Cloud Instance'
  | 'Server'
  | 'Workstation'
  | 'Domain Controller'
  | 'Decoy'
  | 'Network';

interface Asset {
  id: string;
  name: string;
  type: AssetType;
  cpu: number;
  memory: number;
  network: string;
  alerts: number;
  riskLevel: 'Critical' | 'High' | 'Medium' | 'Low' | 'Normal';
  status: 'Online' | 'Degraded' | 'Offline';
}

// ─── Badge / Indicator Configs ─────────────────────────────────────────────

const ASSET_TYPE_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  'Web Server':         { bg: 'rgba(0,150,255,0.15)',   color: '#60a5fa', label: 'WEB'      },
  'Database':           { bg: 'rgba(168,85,247,0.15)',  color: '#c084fc', label: 'DB'       },
  'Auth Server':        { bg: 'rgba(34,197,94,0.15)',   color: '#4ade80', label: 'AUTH'     },
  'Honeypot / Decoy':   { bg: 'rgba(245,158,11,0.15)',  color: '#fbbf24', label: 'DECOY'    },
  'Firewall':           { bg: 'rgba(239,68,68,0.15)',   color: '#f87171', label: 'FW'       },
  'VPN Node':           { bg: 'rgba(20,184,166,0.15)',  color: '#2dd4bf', label: 'VPN'      },
  'Cloud Instance':     { bg: 'rgba(99,102,241,0.15)',  color: '#818cf8', label: 'CLOUD'    },
  'Endpoint':           { bg: 'rgba(148,163,184,0.15)', color: '#94a3b8', label: 'ENDPOINT' },
  'Server':             { bg: 'rgba(0,150,255,0.15)',   color: '#60a5fa', label: 'SERVER'   },
  'Workstation':        { bg: 'rgba(148,163,184,0.15)', color: '#94a3b8', label: 'WS'       },
  'Domain Controller':  { bg: 'rgba(34,197,94,0.15)',   color: '#4ade80', label: 'DC'       },
  'Decoy':              { bg: 'rgba(245,158,11,0.15)',  color: '#fbbf24', label: 'DECOY'    },
  'Network':            { bg: 'rgba(20,184,166,0.15)',  color: '#2dd4bf', label: 'NET'      },
};

const RISK_STYLES: Record<string, { dot: string; label: string }> = {
  Critical: { dot: '#ff2b2b', label: 'CRIT'   },
  High:     { dot: '#ef4444', label: 'HIGH'   },
  Medium:   { dot: '#eab308', label: 'MED'    },
  Low:      { dot: '#3b82f6', label: 'LOW'    },
  Normal:   { dot: '#22c55e', label: 'NORMAL' },
};

const ASSET_STATUS_COLOR: Record<string, string> = {
  Online:   '#4ade80',
  Degraded: '#fbbf24',
  Offline:  '#ef4444',
};

function metricColour(v: number): string {
  if (v >= 90) return '#ef4444';
  if (v >= 75) return '#f97316';
  if (v >= 60) return '#eab308';
  return '#4ade80';
}

// ─── Chart Data ────────────────────────────────────────────────────────────

function mkHour(h: number) {
  const d = new Date();
  d.setHours(d.getHours() - h);
  return `${d.getHours().toString().padStart(2, '0')}:00`;
}

const CPU_MEM_DATA = Array.from({ length: 13 }, (_, i) => {
  const h = 24 - i * 2;
  return {
    time: mkHour(h),
    'WEB-01':  45 + Math.round(Math.sin(i * 0.6) * 20 + Math.random() * 15),
    'DB-01':   70 + Math.round(Math.sin(i * 0.4 + 1) * 15 + Math.random() * 10),
    'AUTH-01': 30 + Math.round(Math.sin(i * 0.8 + 2) * 10 + Math.random() * 12),
  };
});

const NET_TRAFFIC_DATA = Array.from({ length: 13 }, (_, i) => {
  const h = 24 - i * 2;
  return {
    time: mkHour(h),
    Inbound:  Math.round(120 + Math.sin(i * 0.5) * 80 + Math.random() * 50),
    Outbound: Math.round(80  + Math.sin(i * 0.5 + 1) * 50 + Math.random() * 30),
  };
});

const UPTIME_DATA = [
  { server: 'WEB-01',  uptime: 99.97 },
  { server: 'WEB-02',  uptime: 98.12 },
  { server: 'DB-01',   uptime: 99.99 },
  { server: 'DB-02',   uptime: 95.40 },
  { server: 'AUTH-01', uptime: 99.85 },
  { server: 'MON-01',  uptime: 87.30 },
];

function uptimeColour(v: number): string {
  if (v >= 99) return '#4da6ff';
  if (v >= 95) return '#ff6a00';
  return '#ff2b2b';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'rgba(11,15,21,0.96)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px' }}>
      <p style={{ color: 'var(--text-muted)', fontSize: 10, marginBottom: 4 }}>{label}</p>
      {payload.map((p: { name: string; value: number; color: string }) => (
        <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.color, display: 'inline-block' }} />
          <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{p.name}:</span>
          <span style={{ color: p.color, fontSize: 11, fontWeight: 700 }}>
            {p.value}{p.name === 'Uptime' ? '%' : p.name.includes('bound') ? ' Mbps' : '%'}
          </span>
        </div>
      ))}
    </div>
  );
}

const glowStyle = (colour: string) => ({ filter: `drop-shadow(0 0 4px ${colour})` });

// ─── Risk Heatmap ──────────────────────────────────────────────────────────

const RISK_HEAT_COLOUR: Record<string, string> = {
  Critical: '#ff2b2b',
  High:     '#ef4444',
  Medium:   '#f97316',
  Low:      '#3b82f6',
  Normal:   '#22c55e',
};

// ─── Asset Detail Drawer ───────────────────────────────────────────────────

type DrawerTab = 'Overview' | 'Processes' | 'Network' | 'Files' | 'Security';

const MOCK_PROCESSES = [
  { pid: 1234, name: 'chrome.exe',     cpu: 12, mem: 8,  user: 'admin',    status: 'running' },
  { pid: 4521, name: 'svchost.exe',    cpu: 3,  mem: 2,  user: 'SYSTEM',   status: 'running' },
  { pid: 8810, name: 'powershell.exe', cpu: 45, mem: 22, user: 'admin',    status: 'running' },
  { pid: 9012, name: 'python3',        cpu: 67, mem: 31, user: 'svc-acct', status: 'running' },
];

const MOCK_CONNECTIONS = [
  { src: '10.0.1.22:49201', dst: '203.0.113.45:443',   proto: 'HTTPS', bytes: '1.4 MB'  },
  { src: '10.0.1.22:49205', dst: '198.51.100.8:80',    proto: 'HTTP',  bytes: '320 KB'  },
  { src: '10.0.1.22:49210', dst: '192.0.2.77:4444',    proto: 'TCP',   bytes: '88 KB'   },
];

const ASSET_FILES = [
  { path: 'C:\\Windows\\Temp\\x.exe',        action: 'create', user: 'SYSTEM',   ts: '2m ago' },
  { path: '/etc/passwd',                      action: 'modify', user: 'root',     ts: '5m ago' },
  { path: 'HKLM\\SOFTWARE\\Run\\autostart',  action: 'create', user: 'admin',    ts: '8m ago' },
];

function isSuspiciousProcess(name: string): boolean {
  return ['powershell', 'mimikatz', 'python3', 'cmd.exe'].some(s => name.toLowerCase().includes(s));
}

function isBadIP(dst: string): boolean {
  return dst.includes('192.0.2.77') || dst.includes('4444');
}

function isSensitiveFile(path: string): boolean {
  return path.includes('/etc/passwd') || path.includes('HKLM') || path.includes('autostart');
}

interface AssetDrawerProps {
  asset: Asset | null;
  onClose: () => void;
}

function AssetDrawer({ asset, onClose }: AssetDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('Overview');
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [processes, setProcesses] = useState(MOCK_PROCESSES.map(p => ({ ...p })));
  const canKillProcess = hasMinimumRole('B');
  const mockEnabled = mockConfig.isEnabled('assets');

  useEffect(() => {
    setAiSummary(null);
    setTab('Overview');
    setProcesses(mockEnabled ? MOCK_PROCESSES.map(p => ({ ...p })) : []);
  }, [asset?.id, mockEnabled]);

  async function generateSummary() {
    if (!asset) return;
    if (!mockEnabled && !llmService.canGenerateLive()) {
      setAiSummary('No live AI context available.');
      return;
    }
    setAiLoading(true);
    try {
      const result = await llmService.generate(
        `Asset: ${asset.name} (${asset.id})\nType: ${asset.type}\nStatus: ${asset.status}\nRisk: ${asset.riskLevel}\nAlerts: ${asset.alerts}\nCPU: ${asset.cpu}%, Memory: ${asset.memory}%\n\nProvide a concise security summary for this asset.`,
        'You are a SOC asset security AI. Summarise the asset security posture.',
        'assets'
      );
      setAiSummary(result);
    } catch {
      setAiSummary('No live AI context available.');
    } finally {
      setAiLoading(false);
    }
  }

  if (!asset) return null;

  return (
    <AnimatePresence>
      <motion.aside
        key={asset.id}
        initial={{ x: 420, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 420, opacity: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="glass-card rounded-none border-l border-white/[0.06] flex flex-col z-30 flex-shrink-0"
        style={{ width: 400, height: '100%', overflow: 'hidden' }}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/[0.06] flex-shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>{asset.id}</p>
              <h2 className="text-sm font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>{asset.name}</h2>
              <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{asset.type} · {asset.status}</p>
            </div>
            <button onClick={onClose} className="p-1.5 rounded hover:bg-white/10 flex-shrink-0" aria-label="Close">
              <X size={14} style={{ color: 'var(--text-muted)' }} />
            </button>
          </div>
          {/* Tabs */}
          <div className="flex gap-1 mt-3">
            {(['Overview','Processes','Network','Files','Security'] as DrawerTab[]).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className="px-2 py-1 rounded text-[9px] font-semibold transition-all"
                style={{
                  background: tab === t ? 'rgba(0,191,255,0.12)' : 'transparent',
                  color: tab === t ? 'var(--accent)' : 'var(--text-muted)',
                  border: tab === t ? '1px solid rgba(0,191,255,0.2)' : '1px solid transparent',
                }}>
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* OVERVIEW TAB */}
          {tab === 'Overview' && (
            <>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'CPU',     value: `${asset.cpu}%`,    colour: asset.cpu >= 75 ? '#ef4444' : '#4ade80' },
                  { label: 'Memory',  value: `${asset.memory}%`, colour: asset.memory >= 75 ? '#ef4444' : '#4ade80' },
                  { label: 'Network', value: asset.network,      colour: 'var(--text-secondary)' },
                ].map(m => (
                  <div key={m.label} className="rounded-lg p-2 text-center"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <p className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{m.label}</p>
                    <p className="text-sm font-bold mt-0.5" style={{ color: m.colour }}>{m.value}</p>
                  </div>
                ))}
              </div>
              {/* Recent alerts */}
              <div>
                <p className="text-[9px] uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>Recent Alerts ({asset.alerts})</p>
                {(mockEnabled ? [
                  { id: 'ALT-001', msg: 'High CPU spike detected', sev: 'high'   },
                  { id: 'ALT-002', msg: 'Outbound connection to suspicious IP', sev: 'critical' },
                  { id: 'ALT-003', msg: 'New process spawned from svchost', sev: 'medium' },
                ] : []).map((a, i) => (
                  <div key={i} className="flex items-center gap-2 px-2.5 py-1.5 rounded mb-1"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.04)' }}>
                    <span className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{ background: a.sev === 'critical' ? 'var(--critical)' : a.sev === 'high' ? 'var(--high)' : 'var(--medium)' }} />
                    <span className="font-mono text-[9px]" style={{ color: 'var(--text-muted)' }}>{a.id}</span>
                    <span className="text-[10px] flex-1" style={{ color: 'var(--text-secondary)' }}>{a.msg}</span>
                  </div>
                ))}
                {!mockEnabled && (
                  <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>No recent live alerts available.</p>
                )}
              </div>
              {/* AI summary */}
              <div className="rounded-lg p-3" style={{ background: 'rgba(0,191,255,0.04)', border: '1px solid rgba(0,191,255,0.12)' }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles size={11} style={{ color: 'var(--accent)' }} />
                    <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>AI Security Summary</span>
                  </div>
                  <button onClick={generateSummary} disabled={aiLoading}
                    className="flex items-center gap-1 px-2 py-1 rounded text-[9px] disabled:opacity-50 hover:bg-white/10"
                    style={{ color: 'var(--accent)' }}>
                    <RefreshCw size={9} className={aiLoading ? 'animate-spin' : ''} />
                    {aiSummary ? 'Regen' : 'Generate'}
                  </button>
                </div>
                {aiLoading && <div className="h-8 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.05)' }} />}
                {aiSummary && !aiLoading && <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{aiSummary}</p>}
                {!aiSummary && !aiLoading && <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{mockEnabled || llmService.canGenerateLive() ? 'Click Generate for AI security summary.' : 'No live AI context available.'}</p>}
              </div>
            </>
          )}

          {/* PROCESSES TAB */}
          {tab === 'Processes' && (
            <div className="space-y-2">
              {processes.map(proc => {
                const terminated = proc.status === 'Terminated';
                return (
                  <div key={proc.pid} className="flex items-center gap-2 px-3 py-2 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${terminated ? 'rgba(255,255,255,0.04)' : isSuspiciousProcess(proc.name) ? 'rgba(255,43,43,0.2)' : 'rgba(255,255,255,0.04)'}`, opacity: terminated ? 0.5 : 1 }}>
                    {!terminated && isSuspiciousProcess(proc.name) && <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: 'var(--critical)' }} />}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-semibold" style={{ color: terminated ? 'var(--text-muted)' : isSuspiciousProcess(proc.name) ? 'var(--critical)' : 'var(--text-primary)' }}>{proc.name}</span>
                        <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>PID {proc.pid}</span>
                        {terminated && <span className="text-[9px] px-1 rounded font-bold" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' }}>Terminated</span>}
                      </div>
                      <div className="flex gap-3 mt-0.5 text-[9px]" style={{ color: 'var(--text-muted)' }}>
                        <span>CPU {terminated ? '0' : proc.cpu}%</span>
                        <span>MEM {terminated ? '0' : proc.mem}%</span>
                        <span>{proc.user}</span>
                      </div>
                    </div>
                    {canKillProcess && !terminated && (
                      <button
                        onClick={async () => {
                          const ok = await showConfirmDialog({ title: 'Kill Process', message: `Terminate ${proc.name} (PID ${proc.pid}) on ${asset?.id}?`, confirmLabel: 'Kill', variant: 'destructive' });
                          if (ok) {
                            setProcesses(prev => prev.map(p => p.pid === proc.pid ? { ...p, status: 'Terminated', cpu: 0, mem: 0 } : p));
                            const actor = getCurrentUser();
                            auditService.emit({ action: 'response.kill_process', targetId: `${asset?.id}:${proc.pid}`, targetType: 'asset', actorId: actor?.id ?? 'unknown', actorRole: actor?.role ?? 'B', result: 'success', metadata: { process: proc.name, pid: proc.pid } });
                          }
                        }}
                        className="text-[9px] px-1.5 py-0.5 rounded hover:opacity-80"
                        style={{ background: 'rgba(255,43,43,0.15)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.25)' }}>
                        Kill
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* NETWORK TAB */}
          {tab === 'Network' && (
            <div className="space-y-2">
              {(mockEnabled ? MOCK_CONNECTIONS : []).map((c, i) => (
                <div key={i} className="px-3 py-2 rounded-lg"
                  style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${isBadIP(c.dst) ? 'rgba(255,43,43,0.2)' : 'rgba(255,255,255,0.04)'}` }}>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px]" style={{ color: isBadIP(c.dst) ? 'var(--critical)' : 'var(--text-secondary)' }}>
                      {c.src} → {c.dst}
                    </span>
                  </div>
                  <div className="flex gap-3 mt-0.5 text-[9px]" style={{ color: 'var(--text-muted)' }}>
                    <span>{c.proto}</span>
                    <span>{c.bytes}</span>
                    {isBadIP(c.dst) && <span style={{ color: 'var(--critical)' }}>SUSPICIOUS IP</span>}
                  </div>
                </div>
              ))}
              {!mockEnabled && <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>No live network behaviour available.</p>}
            </div>
          )}

          {/* FILES TAB */}
          {tab === 'Files' && (
            <div className="space-y-2">
              {(mockEnabled ? ASSET_FILES : []).map((f, i) => (
                <div key={i} className="px-3 py-2 rounded-lg"
                  style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${isSensitiveFile(f.path) ? 'rgba(249,115,22,0.2)' : 'rgba(255,255,255,0.04)'}` }}>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] px-1 rounded uppercase font-bold"
                      style={{ background: f.action === 'create' ? 'rgba(255,43,43,0.15)' : f.action === 'modify' ? 'rgba(249,115,22,0.15)' : 'rgba(77,166,255,0.1)',
                        color: f.action === 'create' ? 'var(--critical)' : f.action === 'modify' ? 'var(--high)' : 'var(--low)' }}>
                      {f.action}
                    </span>
                    {isSensitiveFile(f.path) && <span style={{ color: '#f97316', fontSize: 10 }}>⚑ SENSITIVE</span>}
                  </div>
                  <p className="font-mono text-[10px] mt-1 truncate" style={{ color: isSensitiveFile(f.path) ? '#f97316' : 'var(--text-secondary)' }}>{f.path}</p>
                  <p className="text-[9px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{f.user} · {f.ts}</p>
                </div>
              ))}
              {!mockEnabled && <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>No live file activity available.</p>}
            </div>
          )}

          {/* SECURITY TAB */}
          {tab === 'Security' && (
            <div className="space-y-3">
              <div>
                <p className="text-[9px] uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>Compliance Status</p>
                {(mockEnabled ? [
                  { name: 'GDPR',      status: 'PASS', pass: true  },
                  { name: 'ISO 27001', status: 'FAIL', pass: false },
                  { name: 'SOC 2',     status: 'PASS', pass: true  },
                ] : []).map(c => (
                  <div key={c.name} className="flex items-center justify-between px-3 py-2 rounded mb-1"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.04)' }}>
                    <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{c.name}</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded"
                      style={{ background: c.pass ? 'rgba(34,197,94,0.15)' : 'rgba(255,43,43,0.15)', color: c.pass ? '#22c55e' : 'var(--critical)' }}>
                      {c.status}
                    </span>
                  </div>
                ))}
                {!mockEnabled && <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>No live compliance snapshot available.</p>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(mockEnabled ? [
                  { label: 'Last Vuln Scan', value: '2 days ago' },
                  { label: 'Open CVEs',       value: '3', colour: 'var(--high)' },
                  { label: 'Patch Status',    value: 'Pending', colour: 'var(--medium)' },
                  { label: 'Agent Version',   value: '3.4.1' },
                ] : []).map(item => (
                  <div key={item.label} className="rounded-lg p-2"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <p className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{item.label}</p>
                    <p className="text-[11px] font-semibold mt-0.5" style={{ color: item.colour ?? 'var(--text-secondary)' }}>{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────

export default function Assets() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<AssetType | ''>('');
  const [filterStatus, setFilterStatus] = useState<'Online' | 'Degraded' | 'Offline' | ''>('');
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [scanningId, setScanningId] = useState<string | null>(null);
  const [scanToast, setScanToast] = useState<string | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const mockEnabled = mockConfig.isEnabled('assets');

  useEffect(() => {
    function load() {
      assetService.list()
        .then((r) => setAssets(r.data as unknown as Asset[]))
        .catch(() => setAssets([]));
    }
    load();
    const handler = () => load();
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, []);

  // Org-based cloud asset injection
  const orgConfig = orgConfigService.get();
  const cloudInjection: Asset | null = mockEnabled && orgConfig.cloudProvider ? {
    id: 'CLOUD-ORG-01',
    name: `${orgConfig.orgName} — Cloud Infrastructure`,
    type: 'Cloud Instance',
    cpu: 34,
    memory: 52,
    network: '2.1GB',
    alerts: 0,
    riskLevel: 'Normal',
    status: 'Online',
  } : null;
  const ALL_ASSETS = cloudInjection ? [...assets, cloudInjection] : assets;

  useEffect(() => {
    if (!scanToast) return;
    const t = setTimeout(() => setScanToast(null), 3500);
    return () => clearTimeout(t);
  }, [scanToast]);

  async function handleScanNow(asset: Asset, e: React.MouseEvent) {
    e.stopPropagation();
    setScanningId(asset.id);
    await new Promise(r => setTimeout(r, 2000));
    setScanningId(null);
    setScanToast(`Scan complete — 2 new findings on ${asset.name}`);
  }

  const filtered = ALL_ASSETS.filter(a => {
    const q = search.toLowerCase();
    const matchQ = !q || a.id.toLowerCase().includes(q) || a.name.toLowerCase().includes(q) || a.type.toLowerCase().includes(q);
    const matchType = !filterType || a.type === filterType;
    const matchStatus = !filterStatus || a.status === filterStatus;
    return matchQ && matchType && matchStatus;
  });

  const hasFilters = !!(search || filterType || filterStatus);
  const stats = {
    total: ALL_ASSETS.length,
    online: ALL_ASSETS.filter(a => a.status === 'Online').length,
    degraded: ALL_ASSETS.filter(a => a.status === 'Degraded').length,
    highRisk: ALL_ASSETS.filter(a => a.riskLevel === 'High').length,
  };
  const cpuMemData = mockEnabled ? CPU_MEM_DATA : CPU_MEM_DATA.map((row) => ({ ...row, 'WEB-01': 0, 'DB-01': 0, 'AUTH-01': 0 }));
  const netTrafficData = mockEnabled ? NET_TRAFFIC_DATA : NET_TRAFFIC_DATA.map((row) => ({ ...row, Inbound: 0, Outbound: 0 }));
  const uptimeData = mockEnabled ? UPTIME_DATA : [];

  return (
    <div className="flex h-full gap-0" style={{ minHeight: 0 }}>
    <div className="flex-1 flex flex-col gap-4 min-w-0 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Assets</h1>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {filtered.length} asset{filtered.length !== 1 ? 's' : ''}{hasFilters && ' (filtered)'}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <GenerateReportButton pageTitle="Assets" />
          <MockToggle page="assets" />
          <div className="flex gap-4">
            {([
              ['Total', stats.total, 'var(--text-primary)'],
              ['Online', stats.online, '#4ade80'],
              ['Degraded', stats.degraded, '#fbbf24'],
              ['High Risk', stats.highRisk, '#ef4444'],
            ] as const).map(([label, n, colour]) => (
              <div key={label} className="text-center">
                <p className="text-lg font-bold tabular-nums" style={{ color: colour }}>{n}</p>
                <p className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filters */}
      <GlassCard className="p-3 flex flex-wrap items-center gap-2 flex-shrink-0">
        <div className="relative flex-1 min-w-40">
          <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text" placeholder="Search asset ID, name, type…" value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-white/5 border border-white/[0.06] rounded-lg pl-7 pr-3 py-1.5 text-xs outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>
        <select value={filterType} onChange={e => setFilterType(e.target.value as AssetType | '')}
          className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none" style={{ color: 'var(--text-secondary)' }}>
          <option value="" style={{ background: '#0b0f15' }}>All types</option>
          {(['Web Server', 'Database', 'Auth Server', 'Endpoint', 'Honeypot / Decoy', 'Firewall', 'VPN Node', 'Cloud Instance'] as AssetType[]).map(t => (
            <option key={t} value={t} style={{ background: '#0b0f15' }}>{t}</option>
          ))}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as 'Online' | 'Degraded' | 'Offline' | '')}
          className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none" style={{ color: 'var(--text-secondary)' }}>
          <option value="" style={{ background: '#0b0f15' }}>All statuses</option>
          {['Online', 'Degraded', 'Offline'].map(s => (
            <option key={s} value={s} style={{ background: '#0b0f15' }}>{s}</option>
          ))}
        </select>
        {hasFilters && (
          <button onClick={() => { setSearch(''); setFilterType(''); setFilterStatus(''); }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
            <X size={10} /> Clear
          </button>
        )}
      </GlassCard>

      {/* Risk Heatmap */}
      <GlassCard className="p-4 flex-shrink-0">
        <p className="text-[10px] uppercase tracking-wider mb-3 font-bold" style={{ color: 'var(--text-muted)' }}>Asset Risk Heatmap</p>
        <div className="flex flex-wrap gap-2">
          {ALL_ASSETS.map(a => (
            <div
              key={a.id}
              title={`${a.name} — ${a.riskLevel}`}
              onClick={() => setSelectedAsset(prev => prev?.id === a.id ? null : a)}
              className="cursor-pointer rounded transition-transform hover:scale-110"
              style={{
                width: 36, height: 36,
                background: `${RISK_HEAT_COLOUR[a.riskLevel]}33`,
                border: `2px solid ${RISK_HEAT_COLOUR[a.riskLevel]}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: selectedAsset?.id === a.id ? `0 0 8px ${RISK_HEAT_COLOUR[a.riskLevel]}` : 'none',
              }}>
              <span style={{ fontSize: 8, fontFamily: 'monospace', color: RISK_HEAT_COLOUR[a.riskLevel], fontWeight: 700 }}>
                {a.id.slice(0, 3)}
              </span>
            </div>
          ))}
        </div>
        <div className="flex gap-4 mt-2">
          {[['Critical/High', '#ef4444'], ['Medium', '#f97316'], ['Low', '#3b82f6'], ['Normal', '#22c55e']].map(([label, colour]) => (
            <div key={label as string} className="flex items-center gap-1 text-[9px]" style={{ color: 'var(--text-muted)' }}>
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: colour as string }} />
              {label as string}
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Asset Table */}
      <GlassCard className="flex flex-col overflow-hidden flex-shrink-0">
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                {[
                  ['Asset ID', '80px'],
                  ['Name', 'auto'],
                  ['Asset Type', '120px'],
                  ['Status', '100px'],
                  ['CPU', '70px'],
                  ['Memory', '70px'],
                  ['Network', '100px'],
                  ['Risk Level', '110px'],
                  ['Alerts', '80px'],
                  ['Actions', '100px'],
                ].map(([col, w]) => (
                  <th key={col} style={{
                    padding: '10px 12px',
                    textAlign: 'left',
                    fontSize: 10,
                    fontWeight: 600,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: 'var(--text-muted)',
                    width: w,
                    whiteSpace: 'nowrap',
                  }}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(asset => (
                <tr key={asset.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.1s', cursor: 'pointer', background: selectedAsset?.id === asset.id ? 'rgba(0,191,255,0.04)' : '' }}
                  onClick={() => setSelectedAsset(prev => prev?.id === asset.id ? null : asset)}
                  onMouseEnter={e => { if (selectedAsset?.id !== asset.id) (e.currentTarget.style.background = 'rgba(255,255,255,0.03)') as unknown as void }}
                  onMouseLeave={e => { if (selectedAsset?.id !== asset.id) (e.currentTarget.style.background = '') as unknown as void }}>
                  {/* Asset ID */}
                  <td style={{ padding: '10px 12px' }}>
                    <span
                      onClick={e => { e.stopPropagation(); navigate(`/assets/${asset.id}`); }}
                      style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, fontWeight: 700, color: 'var(--accent)', cursor: 'pointer', textDecoration: 'underline' }}>
                      {asset.id}
                    </span>
                  </td>
                  {/* Name */}
                  <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontSize: 12 }}>{asset.name}</td>
                  {/* Asset Type Badge */}
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{
                      background: (ASSET_TYPE_STYLES[asset.type] || ASSET_TYPE_STYLES['Endpoint']).bg,
                      color: (ASSET_TYPE_STYLES[asset.type] || ASSET_TYPE_STYLES['Endpoint']).color,
                      border: `1px solid ${(ASSET_TYPE_STYLES[asset.type] || ASSET_TYPE_STYLES['Endpoint']).color}40`,
                      borderRadius: 4,
                      padding: '2px 8px',
                      fontSize: 11,
                      fontWeight: 700,
                      fontFamily: 'JetBrains Mono, monospace',
                      letterSpacing: '0.05em',
                    }}>
                      {(ASSET_TYPE_STYLES[asset.type] || ASSET_TYPE_STYLES['Endpoint']).label}
                    </span>
                  </td>
                  {/* Status */}
                  <td style={{ padding: '10px 12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: ASSET_STATUS_COLOR[asset.status], display: 'inline-block' }} />
                      <span style={{ fontSize: 11, fontWeight: 600, color: ASSET_STATUS_COLOR[asset.status] }}>{asset.status}</span>
                    </div>
                  </td>
                  {/* CPU */}
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, fontFamily: 'monospace', color: metricColour(asset.cpu) }}>{asset.cpu}%</span>
                  </td>
                  {/* Memory */}
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, fontFamily: 'monospace', color: metricColour(asset.memory) }}>{asset.memory}%</span>
                  </td>
                  {/* Network */}
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'monospace' }}>{asset.network}</span>
                  </td>
                  {/* Risk Level */}
                  <td style={{ padding: '10px 12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: RISK_STYLES[asset.riskLevel].dot,
                        boxShadow: `0 0 6px ${RISK_STYLES[asset.riskLevel].dot}`,
                      }} />
                      <span style={{ fontSize: 11, fontWeight: 600, color: RISK_STYLES[asset.riskLevel].dot }}>
                        {RISK_STYLES[asset.riskLevel].label}
                      </span>
                    </div>
                  </td>
                  {/* Alerts */}
                  <td style={{ padding: '10px 12px' }}>
                    {asset.alerts === 0 ? (
                      <span style={{ color: '#4ade80', fontSize: 12 }}>—</span>
                    ) : (
                      <span style={{
                        background: asset.alerts >= 5 ? 'rgba(239,68,68,0.2)' : 'rgba(234,179,8,0.2)',
                        color: asset.alerts >= 5 ? '#ef4444' : '#fbbf24',
                        border: `1px solid ${asset.alerts >= 5 ? 'rgba(239,68,68,0.4)' : 'rgba(234,179,8,0.4)'}`,
                        borderRadius: 12,
                        padding: '2px 10px',
                        fontSize: 12,
                        fontWeight: 700,
                        minWidth: 32,
                        textAlign: 'center' as const,
                        display: 'inline-block',
                      }}>
                        {asset.alerts}
                      </span>
                    )}
                  </td>
                  {/* Scan Now */}
                  <td style={{ padding: '10px 12px' }}>
                    <button
                      onClick={e => handleScanNow(asset, e)}
                      disabled={scanningId === asset.id}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 4,
                        padding: '3px 8px', borderRadius: 6, fontSize: 10, fontWeight: 600,
                        background: 'rgba(0,191,255,0.08)', color: 'var(--accent)',
                        border: '1px solid rgba(0,191,255,0.2)',
                        cursor: scanningId === asset.id ? 'wait' : 'pointer',
                        opacity: scanningId === asset.id ? 0.7 : 1,
                      }}>
                      <ScanLine size={10} className={scanningId === asset.id ? 'animate-pulse' : ''} />
                      {scanningId === asset.id ? 'Scanning…' : 'Scan'}
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
                    No assets match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* GRAPH 1: Host Resource Utilization (FIX-008 rename) */}
      <GlassCard className="p-5 flex flex-col gap-3 flex-shrink-0">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Host Resource Utilization — Last 24h
          </h2>
          <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>3 primary hosts · CPU %</p>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={cpuMemData} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="time" tick={{ fill: 'var(--text-muted)', fontSize: 9 }} tickLine={false} axisLine={false} interval={2} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 9 }} tickLine={false} axisLine={false} domain={[0, 100]} unit="%" />
            <Tooltip content={<ChartTooltip />} />
            <Legend iconType="circle" iconSize={7} formatter={v => <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{v}</span>} />
            <Line type="monotone" dataKey="WEB-01"  stroke="#ff2b2b" strokeWidth={2} dot={false} style={glowStyle('#ff2b2b')} />
            <Line type="monotone" dataKey="DB-01"   stroke="#ff6a00" strokeWidth={2} dot={false} style={glowStyle('#ff6a00')} />
            <Line type="monotone" dataKey="AUTH-01" stroke="#4da6ff" strokeWidth={2} dot={false} style={glowStyle('#4da6ff')} />
          </LineChart>
        </ResponsiveContainer>
      </GlassCard>

      {/* GRAPH 2: Network Behaviour — Inbound vs Outbound (FIX-008 rename) */}
      <GlassCard className="p-5 flex flex-col gap-3 flex-shrink-0">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Network Behaviour — Inbound vs Outbound
          </h2>
          <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Last 24h · Mbps · Lateral Movement Indicator</p>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={netTrafficData} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="inboundGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#ff2b2b" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#ff2b2b" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="outboundGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#4da6ff" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#4da6ff" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="time" tick={{ fill: 'var(--text-muted)', fontSize: 9 }} tickLine={false} axisLine={false} interval={2} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 9 }} tickLine={false} axisLine={false} />
            <Tooltip content={<ChartTooltip />} />
            <Legend iconType="circle" iconSize={7} formatter={v => <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{v}</span>} />
            <Area type="monotone" dataKey="Inbound"  stroke="#ff2b2b" fill="url(#inboundGrad)"  strokeWidth={2} style={glowStyle('#ff2b2b')} />
            <Area type="monotone" dataKey="Outbound" stroke="#4da6ff" fill="url(#outboundGrad)" strokeWidth={2} style={glowStyle('#4da6ff')} />
          </AreaChart>
        </ResponsiveContainer>
      </GlassCard>

      {/* GRAPH 3: Memory Pressure (FIX-008 rename) */}
      <GlassCard className="p-5 flex flex-col gap-3 flex-shrink-0">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Memory Pressure — Last 30 Days
          </h2>
          <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Uptime % per host</p>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={uptimeData} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
            <XAxis dataKey="server" tick={{ fill: 'var(--text-muted)', fontSize: 9 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 9 }} tickLine={false} axisLine={false} domain={[80, 100]} unit="%" />
            <Tooltip content={<ChartTooltip />} />
            <Bar dataKey="uptime" name="Uptime" radius={[4, 4, 0, 0]}>
              {uptimeData.map((entry, i) => (
                <Cell key={i} fill={uptimeColour(entry.uptime)} style={glowStyle(uptimeColour(entry.uptime))} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex items-center gap-4 text-[9px]" style={{ color: 'var(--text-muted)' }}>
          {[['99%+', '#4da6ff', 'Healthy'], ['95–99%', '#ff6a00', 'Degraded'], ['<95%', '#ff2b2b', 'Critical']].map(([r, c, l]) => (
            <div key={r} className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm" style={{ background: c as string }} />
              <span>{r} — {l}</span>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>

    {/* Asset Detail Drawer */}
    <AssetDrawer asset={selectedAsset} onClose={() => setSelectedAsset(null)} />

    {/* Scan Toast */}
    <AnimatePresence>
      {scanToast && (
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
          className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[11500] flex items-center gap-3 px-5 py-3 rounded-2xl glass-card"
          style={{ border: '1px solid rgba(0,191,255,0.3)', boxShadow: '0 0 20px rgba(0,191,255,0.12)' }}>
          <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{scanToast}</span>
        </motion.div>
      )}
    </AnimatePresence>
    </div>
  );
}

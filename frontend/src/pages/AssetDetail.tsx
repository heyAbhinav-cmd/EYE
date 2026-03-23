import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { auditService } from '@/services/auditService';
import { assetService } from '@/services/assetService';
import { getCurrentUser } from '@/services/authService';
import { showConfirmDialog } from '@/components/ui/ConfirmDialog';


const MOCK_INCIDENTS_AST001 = [
  { id: 'INC-001', title: 'Ransomware Activity Detected', severity: 'critical', status: 'Investigating', date: '2026-03-15' },
  { id: 'INC-004', title: 'Data Exfiltration Attempt', severity: 'critical', status: 'Investigating', date: '2026-03-16' },
];

const MOCK_ALERTS_AST001 = [
  { id: 'ALT-042', type: 'Ransomware Dropper', severity: 'critical', time: '2026-03-15T08:30:00Z' },
  { id: 'ALT-044', type: 'Data Exfiltration', severity: 'critical', time: '2026-03-16T11:15:00Z' },
];

const MOCK_CVES = [
  { cve: 'CVE-2024-1234', sev: 'critical', desc: 'Remote code execution in web server component', patch: true, status: 'Open' },
  { cve: 'CVE-2024-5678', sev: 'high', desc: 'Privilege escalation via kernel vulnerability', patch: true, status: 'Open' },
  { cve: 'CVE-2023-9012', sev: 'high', desc: 'SSL/TLS downgrade attack vulnerability', patch: false, status: 'Open' },
  { cve: 'CVE-2023-3456', sev: 'medium', desc: 'Information disclosure via HTTP headers', patch: true, status: 'Patched' },
  { cve: 'CVE-2023-7890', sev: 'low', desc: 'Missing security headers configuration', patch: true, status: 'Accepted Risk' },
];

const MOCK_ACTIVITY = [
  { ts: '2026-03-17T08:45:00Z', type: 'Network Connection', desc: 'Outbound TCP to 185.234.219.77:4444' },
  { ts: '2026-03-17T08:30:00Z', type: 'Process Execution', desc: 'cmd.exe spawned by explorer.exe' },
  { ts: '2026-03-16T23:00:00Z', type: 'Login Event', desc: 'User admin logged in via SSH from 10.0.0.5' },
  { ts: '2026-03-16T20:15:00Z', type: 'File Access', desc: 'lsass.exe memory read by unknown process' },
  { ts: '2026-03-16T18:00:00Z', type: 'Login Event', desc: 'Failed login attempt x23 from 203.0.113.45' },
  { ts: '2026-03-15T14:00:00Z', type: 'Network Connection', desc: 'Large outbound transfer 2.4GB to 185.234.219.77' },
  { ts: '2026-03-15T09:30:00Z', type: 'Process Execution', desc: 'powershell.exe -enc [base64] executed' },
  { ts: '2026-03-15T09:00:00Z', type: 'File Access', desc: 'Registry Run key modified: HKCU\\Run\\srv32' },
  { ts: '2026-03-15T08:30:00Z', type: 'Alert Raised', desc: 'Alert ALT-042 triggered — Ransomware pattern' },
  { ts: '2026-03-14T22:00:00Z', type: 'Login Event', desc: 'Scheduled maintenance login by Platform Team' },
];

const MOCK_INCIDENTS_LINK = [
  { id: 'INC-001', title: 'Ransomware Activity Detected' },
  { id: 'INC-002', title: 'Brute Force on SSH' },
  { id: 'INC-003', title: 'Suspicious PowerShell Execution' },
];

// ─── Risk Trend data (30 points) ─────────────────────────────────────────────

const RISK_TREND = Array.from({ length: 30 }, (_, i) => 60 + Math.round(Math.sin(i * 0.4) * 15 + Math.random() * 12));

// ─── Helpers ──────────────────────────────────────────────────────────────────

function riskColor(r: number): string {
  if (r > 70) return 'var(--critical)';
  if (r > 50) return 'var(--high)';
  if (r > 30) return 'var(--medium)';
  return 'var(--low)';
}

function severityColor(s: string): string {
  if (s === 'critical') return 'var(--critical)';
  if (s === 'high') return 'var(--high)';
  if (s === 'medium') return 'var(--medium)';
  return 'var(--low)';
}

function patchColor(p: string): string {
  if (p === 'Up to Date') return '#22c55e';
  if (p === 'Patches Pending') return 'var(--high)';
  return 'var(--critical)';
}

function activityDotColor(type: string): string {
  if (type === 'Network Connection') return 'var(--critical)';
  if (type === 'Process Execution') return 'var(--high)';
  if (type === 'Login Event') return '#4a9eff';
  if (type === 'File Access') return 'var(--medium)';
  if (type === 'Alert Raised') return 'var(--critical)';
  return 'var(--text-muted)';
}

const PORT_LABELS: Record<number, string> = {
  22: 'SSH', 80: 'HTTP', 443: 'HTTPS', 3306: 'MySQL', 5432: 'PostgreSQL',
  3389: 'RDP', 445: 'SMB', 135: 'MSRPC', 8080: 'HTTP-Alt', 8443: 'HTTPS-Alt',
};

function fmt(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
}

type TabType = 'Overview' | 'Risk' | 'Incidents' | 'Alerts' | 'Vulnerabilities' | 'Activity';

// ─── SVG Risk Trend Chart ─────────────────────────────────────────────────────

function RiskTrendChart({ data }: { data: number[] }) {
  const W = 400, H = 80, PAD = 4;
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = PAD + (i / (data.length - 1)) * (W - PAD * 2);
    const y = H - PAD - ((v - min) / range) * (H - PAD * 2);
    return `${x},${y}`;
  });
  const polyline = pts.join(' ');
  const fillPath = `M${pts[0]} L${pts.join(' L')} L${PAD + W - PAD * 2},${H} L${PAD},${H} Z`;

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--critical)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="var(--critical)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={fillPath} fill="url(#riskGrad)" />
      <polyline points={polyline} fill="none" stroke="var(--critical)" strokeWidth="2"
        style={{ filter: 'drop-shadow(0 0 4px var(--critical))' }} />
    </svg>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AssetDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = getCurrentUser();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [asset, setAsset] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    assetService.getById(id)
      .then((stabilised) => {
        setAsset({
          ...stabilised,
          hostname: stabilised.name,
          risk: Math.max(0, Math.min(100,
            stabilised.riskLevel === 'Critical' ? 92 :
            stabilised.riskLevel === 'High' ? 76 :
            stabilised.riskLevel === 'Medium' ? 58 :
            stabilised.riskLevel === 'Low' ? 34 : 12,
          )),
          mac: '',
          owner: '',
          department: '',
          location: '',
          zone: '',
          patches: 'Up to Date',
          software: [],
          ports: [],
        });
      })
      .catch(() => setAsset(null));
  }, [id]);

  const [activeTab, setActiveTab] = useState<TabType>('Overview');
  const [status, setStatus] = useState(asset?.status ?? '');
  const [toast, setToast] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function emitAudit(action: string, detail?: Record<string, unknown>) {
    auditService.emit({
      actorId: user?.id ?? 'unknown',
      actorRole: user?.role ?? 'C',
      action,
      targetType: 'asset',
      targetId: id ?? '',
      result: 'success',
      metadata: detail,
    });
  }

  async function handleIsolate() {
    if (!asset) return;
    const ok = await showConfirmDialog({
      title: 'Isolate Asset',
      message: `Isolate ${asset.name} from network? This will cut all network access.`,
      confirmLabel: 'Isolate',
      variant: 'destructive',
    });
    if (!ok) return;
    setStatus('Isolated');
    emitAudit('asset.isolated', { hostname: asset.name });
    showToast(`Asset isolated. Audit log updated.`);
  }

  async function handleScan() {
    if (!asset) return;
    setScanning(true);
    await new Promise(r => setTimeout(r, 2000));
    setScanning(false);
    showToast(`Scan initiated for ${asset.name}.`);
  }

  if (!asset) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Asset not found: {id}</p>
        <button onClick={() => navigate('/assets')} className="text-xs px-3 py-2 rounded-lg hover:bg-white/10" style={{ color: 'var(--accent)' }}>
          Back to Assets
        </button>
      </div>
    );
  }

  const TABS: TabType[] = ['Overview', 'Risk', 'Incidents', 'Alerts', 'Vulnerabilities', 'Activity'];

  const RISK_BARS = [
    { label: 'Vulnerability Score', value: 78 },
    { label: 'Exposure Score', value: 82 },
    { label: 'Incident History Score', value: 71 },
    { label: 'Patch Compliance Score', value: 45 },
  ];

  return (
    <div className="flex flex-col h-full overflow-y-auto gap-4">
      {/* ── Header ── */}
      <div className="flex-shrink-0 space-y-3">
        <button
          onClick={() => navigate('/assets')}
          className="flex items-center gap-1.5 text-xs hover:opacity-80 transition-opacity"
          style={{ color: 'var(--text-muted)' }}
        >
          <ArrowLeft size={13} /> Assets
        </button>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{asset.id}</span>
              <span className="text-[10px] px-2 py-0.5 rounded font-semibold"
                style={{ background: 'rgba(0,191,255,0.08)', color: '#67e8f9', border: '1px solid rgba(0,191,255,0.2)' }}>
                {asset.type}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded font-semibold"
                style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.1)' }}>
                {status}
              </span>
            </div>
            <h1 className="text-base font-semibold font-mono" style={{ color: 'var(--text-primary)' }}>{asset.name}</h1>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tabular-nums" style={{ color: riskColor(asset.risk) }}>{asset.risk}</span>
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Risk Score</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={handleIsolate}
              className="px-3 py-2 rounded-lg text-xs font-semibold hover:opacity-90"
              style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.2)' }}>
              Isolate Asset
            </button>
            <button onClick={handleScan} disabled={scanning}
              className="px-3 py-2 rounded-lg text-xs font-semibold hover:opacity-90 disabled:opacity-60"
              style={{ background: 'rgba(0,191,255,0.1)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
              {scanning ? 'Scanning...' : 'Run Scan'}
            </button>
            <select defaultValue="" onChange={e => {
              if (!e.target.value) return;
              showToast(`Asset linked to ${e.target.value}.`);
              emitAudit('asset.linked_to_incident', { incidentId: e.target.value });
              e.target.value = '';
            }}
              className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-2 text-xs outline-none"
              style={{ color: 'var(--text-secondary)' }}>
              <option value="" disabled>Link to Incident</option>
              {MOCK_INCIDENTS_LINK.map(i => (
                <option key={i.id} value={i.id} style={{ background: '#0b0f15' }}>{i.id} — {i.title}</option>
              ))}
            </select>
            <button onClick={() => { emitAudit('report.generated'); showToast('Report generated.'); }}
              className="px-3 py-2 rounded-lg text-xs font-semibold hover:opacity-90"
              style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.2)' }}>
              Generate Report
            </button>
          </div>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-1 flex-shrink-0 flex-wrap">
        {TABS.map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{
              background: activeTab === t ? 'rgba(0,191,255,0.12)' : 'transparent',
              color: activeTab === t ? 'var(--accent)' : 'var(--text-muted)',
              border: activeTab === t ? '1px solid rgba(0,191,255,0.2)' : '1px solid transparent',
            }}>
            {t}
          </button>
        ))}
      </div>

      {/* ── Tab Content ── */}
      {activeTab === 'Overview' && (
        <div className="space-y-4">
          <GlassCard className="p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Asset Details</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['IP Address', asset.ip],
                ['MAC Address', asset.mac],
                ['OS', asset.os],
                ['Owner', asset.owner],
                ['Department', asset.department],
                ['Location', asset.location],
                ['Zone', asset.zone],
                ['Last Seen', fmt(asset.lastSeen)],
              ].map(([label, value]) => (
                <div key={label} className="space-y-0.5">
                  <p className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{label}</p>
                  <p className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>{value}</p>
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <p className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Patch Status</p>
              <span className="text-[10px] px-2 py-0.5 rounded font-semibold"
                style={{ background: `${patchColor(asset.patches)}22`, color: patchColor(asset.patches), border: `1px solid ${patchColor(asset.patches)}44` }}>
                {asset.patches}
              </span>
            </div>
          </GlassCard>

          {asset.software.length > 0 && (
            <GlassCard className="p-4 space-y-2">
              <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Installed Software</p>
              <div className="flex flex-wrap gap-2">
                {asset.software.map(s => (
                  <span key={s} className="text-[10px] px-2 py-0.5 rounded font-mono"
                    style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    {s}
                  </span>
                ))}
              </div>
            </GlassCard>
          )}

          <GlassCard className="p-4 space-y-2">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Open Ports</p>
            <div className="flex flex-wrap gap-2">
              {asset.ports.map(p => (
                <span key={p} className="text-[10px] px-2 py-0.5 rounded font-mono"
                  style={{ background: 'rgba(0,191,255,0.08)', color: '#67e8f9', border: '1px solid rgba(0,191,255,0.2)' }}>
                  {p}{PORT_LABELS[p] ? `/${PORT_LABELS[p]}` : ''}
                </span>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      {activeTab === 'Risk' && (
        <div className="space-y-4">
          <GlassCard className="p-4 space-y-4">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Risk Score Breakdown</p>
            {RISK_BARS.map(b => (
              <div key={b.label} className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span style={{ color: 'var(--text-secondary)' }}>{b.label}</span>
                  <span style={{ color: riskColor(b.value), fontWeight: 700 }}>{b.value}</span>
                </div>
                <div className="w-full rounded-full h-1.5" style={{ background: 'rgba(255,255,255,0.08)' }}>
                  <div className="h-1.5 rounded-full transition-all"
                    style={{ width: `${b.value}%`, background: riskColor(b.value), boxShadow: `0 0 6px ${riskColor(b.value)}` }} />
                </div>
              </div>
            ))}
          </GlassCard>

          <GlassCard className="p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Risk Trend — Last 30 Days</p>
            <RiskTrendChart data={RISK_TREND} />
          </GlassCard>

          <GlassCard className="p-4 space-y-2">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Top Risk Factors</p>
            {[
              'Critical CVE-2024-1234 unpatched (CVSS 9.8)',
              'Active incident involving this host',
              'Unusual outbound network connections detected',
              'SSH accessible from public network',
            ].map((f, i) => (
              <div key={i} className="flex items-start gap-2 text-xs">
                <span className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: 'var(--critical)' }} />
                <span style={{ color: 'var(--text-secondary)' }}>{f}</span>
              </div>
            ))}
          </GlassCard>
        </div>
      )}

      {activeTab === 'Incidents' && (
        <GlassCard className="p-4 space-y-2">
          <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Linked Incidents</p>
          {MOCK_INCIDENTS_AST001.map(inc => (
            <div key={inc.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/[0.03]"
              style={{ border: '1px solid rgba(255,255,255,0.05)' }}>
              <button onClick={() => navigate(`/incidents/${inc.id}`)}
                className="font-mono text-[10px] font-semibold hover:opacity-80"
                style={{ color: 'var(--accent)' }}>
                {inc.id}
              </button>
              <span className="text-xs flex-1" style={{ color: 'var(--text-primary)' }}>{inc.title}</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold"
                style={{ background: `${severityColor(inc.severity)}22`, color: severityColor(inc.severity) }}>
                {inc.severity.toUpperCase()}
              </span>
              <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>{inc.status}</span>
              <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>{inc.date}</span>
            </div>
          ))}
        </GlassCard>
      )}

      {activeTab === 'Alerts' && (
        <GlassCard className="p-4 space-y-2">
          <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Linked Alerts</p>
          {MOCK_ALERTS_AST001.map(a => (
            <div key={a.id} className="flex items-center gap-3 p-2 rounded-lg"
              style={{ border: '1px solid rgba(255,255,255,0.05)' }}>
              <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>{a.id}</span>
              <span className="text-xs flex-1" style={{ color: 'var(--text-primary)' }}>{a.type}</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold"
                style={{ background: `${severityColor(a.severity)}22`, color: severityColor(a.severity) }}>
                {a.severity.toUpperCase()}
              </span>
              <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>{fmt(a.time)}</span>
            </div>
          ))}
        </GlassCard>
      )}

      {activeTab === 'Vulnerabilities' && (
        <GlassCard className="overflow-hidden">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  {['CVE ID', 'Severity', 'Description', 'Patch Available', 'Status'].map(h => (
                    <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontSize: 9, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MOCK_CVES.map(cve => (
                  <tr key={cve.cve} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-primary)' }}>{cve.cve}</span>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: `${severityColor(cve.sev)}22`, color: severityColor(cve.sev) }}>
                        {cve.sev.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontSize: 11 }}>{cve.desc}</td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ color: cve.patch ? '#22c55e' : 'var(--critical)', fontSize: 11, fontWeight: 600 }}>
                        {cve.patch ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{
                        fontSize: 9, fontWeight: 600, padding: '2px 8px', borderRadius: 4,
                        background: cve.status === 'Patched' ? 'rgba(34,197,94,0.15)' : cve.status === 'Accepted Risk' ? 'rgba(59,130,246,0.15)' : 'rgba(255,43,43,0.1)',
                        color: cve.status === 'Patched' ? '#22c55e' : cve.status === 'Accepted Risk' ? '#60a5fa' : 'var(--critical)',
                      }}>
                        {cve.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {activeTab === 'Activity' && (
        <GlassCard className="p-4 space-y-2">
          <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Activity Log</p>
          {MOCK_ACTIVITY.map((e, i) => (
            <div key={i} className="flex items-start gap-3 p-2 rounded-lg" style={{ border: '1px solid rgba(255,255,255,0.04)' }}>
              <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
                style={{ background: activityDotColor(e.type), boxShadow: `0 0 4px ${activityDotColor(e.type)}` }} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-semibold" style={{ color: activityDotColor(e.type) }}>{e.type}</span>
                  <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>{fmt(e.ts)}</span>
                </div>
                <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>{e.desc}</p>
              </div>
            </div>
          ))}
        </GlassCard>
      )}

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[11500] flex items-center gap-3 px-5 py-3 rounded-2xl glass-card"
            style={{ border: '1px solid rgba(34,197,94,0.3)', boxShadow: '0 0 20px rgba(34,197,94,0.12)' }}>
            <CheckCircle2 size={14} style={{ color: '#22c55e' }} />
            <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

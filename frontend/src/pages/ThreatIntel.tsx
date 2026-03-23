import { useState, useEffect, useCallback, Fragment } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X, ShieldOff, Tag, ExternalLink, Plus, Sparkles, RefreshCw, Download, Target, Shield, ChevronDown, ChevronRight, Radio } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import GlassCard from '@/components/GlassCard';
import DataTable, { type Column } from '@/components/DataTable';
import AddIntelModal from '@/components/modals/AddIntelModal';
import CreateAlertModal from '@/components/modals/CreateAlertModal';
import MockToggle from '@/components/ui/MockToggle';
import GenerateReportButton from '@/components/ui/GenerateReportButton';
import { threatIntelService } from '@/services/threatIntelService';
import { hasMinimumRole } from '@/services/authService';
import { llmService } from '@/services/llmService';
import { auditService } from '@/services/auditService';
import { getCurrentUser } from '@/services/authService';
import { orgConfigService } from '@/services/orgConfigService';
import { mockConfig } from '@/utils/mockConfig';
import type { DRPSignal } from '@/types/threatIntel';
import { nerdService, type NERDResult } from '@/services/nerdService';
import type { IOC, IOCFilters, IOCType } from '@/types/threatIntel';

const INTEL_TABS = ['IOCs', 'Digital Risk', 'Threat Actors', 'CVE Feed'] as const;
type IntelTab = typeof INTEL_TABS[number];

// ── DRP helpers ───────────────────────────────────────────────────────────────

const SOURCE_ICONS: Record<DRPSignal['source'], string> = {
  twitter: 'X',
  reddit: 'Reddit',
  news: 'News',
  darkweb: 'Dark Web',
  linkedin: 'LinkedIn',
  paste: 'Paste',
};

const SOURCE_COLORS: Record<DRPSignal['source'], string> = {
  twitter:  '#60a5fa',
  reddit:   '#f97316',
  news:     '#4ade80',
  darkweb:  '#ef4444',
  linkedin: '#93c5fd',
  paste:    '#facc15',
};

const SEV_BORDER: Record<DRPSignal['severity'], string> = {
  CRITICAL: '#ef4444',
  HIGH:     '#f97316',
  MEDIUM:   '#eab308',
  LOW:      '#3b82f6',
};

function drpSeverityBg(sev: DRPSignal['severity']): string {
  return sev === 'CRITICAL' ? 'rgba(239,68,68,0.12)' :
         sev === 'HIGH'     ? 'rgba(249,115,22,0.12)' :
         sev === 'MEDIUM'   ? 'rgba(234,179,8,0.10)' : 'rgba(59,130,246,0.10)';
}

function formatTimeAgo(iso: string): string {
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000);
  if (h < 1) return '< 1h ago';
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

interface DRPCardProps {
  signal: DRPSignal;
  onEscalate: () => void;
  onDismiss: () => void;
  onReview: () => void;
}

function DRPSignalCard({ signal, onEscalate, onDismiss, onReview }: DRPCardProps) {
  const borderColor = SEV_BORDER[signal.severity];
  return (
    <div
      className="p-4 mb-3 rounded-xl"
      style={{
        background: drpSeverityBg(signal.severity),
        border: `1px solid ${borderColor}33`,
        borderLeft: `4px solid ${borderColor}`,
      }}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase"
            style={{ background: `${borderColor}22`, color: borderColor }}
          >
            {signal.severity}
          </span>
          <span className="text-[11px] font-semibold" style={{ color: SOURCE_COLORS[signal.source] }}>
            {SOURCE_ICONS[signal.source]}
          </span>
          <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
            {formatTimeAgo(signal.detectedAt)}
          </span>
          {signal.status === 'new' && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase"
              style={{ background: 'rgba(239,68,68,0.2)', color: '#ef4444' }}>
              NEW
            </span>
          )}
          {signal.status === 'escalated' && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase"
              style={{ background: 'rgba(249,115,22,0.2)', color: '#f97316' }}>
              ESCALATED
            </span>
          )}
          {signal.status === 'reviewed' && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase"
              style={{ background: 'rgba(255,255,255,0.08)', color: 'var(--text-muted)' }}>
              REVIEWED
            </span>
          )}
        </div>
        <span className="text-[10px] flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
          Risk: {signal.riskScore}/100
        </span>
      </div>
      <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>{signal.title}</p>
      <p className="text-[11px] leading-relaxed mb-3" style={{ color: 'var(--text-secondary)' }}>{signal.summary}</p>
      <div className="flex gap-2 flex-wrap">
        {signal.status !== 'escalated' && (
          <button
            onClick={onEscalate}
            className="text-[11px] px-2.5 py-1 rounded-lg transition-colors hover:opacity-90"
            style={{ border: '1px solid rgba(249,115,22,0.4)', color: '#f97316', background: 'rgba(249,115,22,0.08)' }}
          >
            Escalate to Alert
          </button>
        )}
        {signal.status === 'new' && (
          <button
            onClick={onReview}
            className="text-[11px] px-2.5 py-1 rounded-lg transition-colors hover:bg-white/10"
            style={{ border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}
          >
            Mark Reviewed
          </button>
        )}
        {signal.status !== 'dismissed' && (
          <button
            onClick={onDismiss}
            className="text-[11px] px-2 py-1 rounded transition-colors hover:opacity-70"
            style={{ color: 'var(--text-muted)' }}
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}

const TYPE_COLOUR: Record<string, string> = {
  ip:       'var(--low)',
  domain:   'var(--medium)',
  hash:     'var(--high)',
  cve:      'var(--critical)',
  url:      'var(--info)',
  email:    '#a78bfa',
  registry: '#fb923c',
};

const TYPE_BG: Record<string, string> = {
  ip:       'rgba(77,166,255,0.15)',
  domain:   'rgba(255,196,0,0.15)',
  hash:     'rgba(255,106,0,0.15)',
  cve:      'rgba(255,43,43,0.15)',
  url:      'rgba(154,163,178,0.15)',
  email:    'rgba(167,139,250,0.15)',
  registry: 'rgba(251,146,60,0.15)',
};

function getExpiryState(expiresAt?: string | null): 'active' | 'expiring' | 'expired' | null {
  if (!expiresAt) return null;
  const now = Date.now();
  const exp = new Date(expiresAt).getTime();
  if (exp < now) return 'expired';
  if (exp - now < 86400000) return 'expiring';
  return 'active';
}

const TYPE_CHIPS: Array<{ value: IOCType | ''; label: string }> = [
  { value: '',       label: 'All' },
  { value: 'ip',     label: 'IP' },
  { value: 'domain', label: 'Domain' },
  { value: 'hash',   label: 'Hash' },
  { value: 'cve',    label: 'CVE' },
  { value: 'url',    label: 'URL' },
];

function confidenceColour(c: number): string {
  if (c >= 90) return 'var(--critical)';
  if (c >= 75) return 'var(--high)';
  return 'var(--medium)';
}

function relTs(iso: string): string {
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000);
  if (h < 1)  return '< 1h ago';
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const COLUMNS: Column<IOC>[] = [
  {
    key: 'indicator',
    header: 'Indicator',
    render: row => {
      const expiry = getExpiryState(row.expiresAt);
      return (
        <div className="flex items-center gap-2" style={{ opacity: expiry === 'expired' ? 0.5 : 1 }}>
          <span className="font-mono text-[10px] font-semibold" style={{ color: expiry === 'expired' ? '#475569' : 'var(--text-primary)' }}
            title={row.indicator}>
            {row.indicator.length > 42 ? row.indicator.slice(0, 42) + '…' : row.indicator}
          </span>
          {expiry === 'expiring' && (
            <span className="text-[8px] font-bold px-1.5 py-0.5 rounded uppercase flex-shrink-0"
              style={{ background: 'rgba(234,179,8,0.15)', color: '#eab308' }}>
              EXPIRING
            </span>
          )}
          {expiry === 'expired' && (
            <span className="text-[8px] font-bold px-1.5 py-0.5 rounded uppercase flex-shrink-0"
              style={{ background: 'rgba(113,113,122,0.15)', color: '#71717a' }}>
              EXPIRED
            </span>
          )}
        </div>
      );
    },
  },
  {
    key: 'type',
    header: 'Type',
    width: '80px',
    render: row => (
      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase"
        style={{ background: TYPE_BG[row.type], color: TYPE_COLOUR[row.type] }}>
        {row.type}
      </span>
    ),
  },
  {
    key: 'confidence',
    header: 'Confidence',
    width: '90px',
    render: row => (
      <span className="text-[11px] font-bold tabular-nums" style={{ color: confidenceColour(row.confidence) }}>
        {row.confidence}%
      </span>
    ),
  },
  {
    key: 'tags',
    header: 'Tags',
    width: '200px',
    render: row => (
      <div className="flex flex-wrap gap-1">
        {row.tags.slice(0, 3).map(t => (
          <span key={t} className="text-[9px] px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.07)', color: 'var(--text-secondary)' }}>
            {t}
          </span>
        ))}
        {row.tags.length > 3 && (
          <span className="text-[9px] px-1 rounded" style={{ color: 'var(--text-muted)' }}>+{row.tags.length - 3}</span>
        )}
      </div>
    ),
  },
  {
    key: 'source',
    header: 'Source',
    width: '120px',
    render: row => <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{row.source}</span>,
  },
  {
    key: 'lastSeen',
    header: 'Last Seen',
    width: '80px',
    render: row => <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{relTs(row.lastSeen)}</span>,
  },
];

// ─── Export CSV helper ─────────────────────────────────────────────────────
function exportCSV(iocs: IOC[]) {
  const header = 'id,indicator,type,confidence,source,firstSeen,lastSeen,description';
  const rows = iocs.map(i =>
    [i.id, i.indicator, i.type, i.confidence, i.source, i.firstSeen, i.lastSeen, (i.description ?? '').replace(/,/g, ';')].join(',')
  );
  const csv = [header, ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'eye-iocs.csv';
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Section A — Threat Actor Tracker ────────────────────────────────────

const THREAT_ACTORS = [
  { name: 'APT28',          origin: 'Russia',        motivation: 'Espionage',            activeSince: '2007', ttpCount: 28, lastActivity: '2026-03-10', risk: 'Critical',
    desc: 'State-sponsored group targeting government, military, and political organisations. Known for sophisticated spear-phishing and credential theft operations.',
    ttps: ['T1566', 'T1078', 'T1059', 'T1021', 'T1071'],
    malware: ['X-Agent', 'Sofacy', 'CHOPSTICK'],
    sectors: ['Government', 'Military', 'Defence', 'Media'] },
  { name: 'Lazarus Group',  origin: 'North Korea',   motivation: 'Financial/Espionage',  activeSince: '2009', ttpCount: 31, lastActivity: '2026-03-05', risk: 'Critical',
    desc: 'Highly capable threat group conducting financial theft and espionage operations globally. Responsible for several major cryptocurrency heists.',
    ttps: ['T1189', 'T1566', 'T1486', 'T1048', 'T1083'],
    malware: ['BLINDINGCAN', 'HOPLIGHT', 'MANUSCRYPT'],
    sectors: ['Financial', 'Cryptocurrency', 'Government'] },
  { name: 'FIN7',           origin: 'Unknown',       motivation: 'Financial',            activeSince: '2013', ttpCount: 22, lastActivity: '2026-02-28', risk: 'High',
    desc: 'Financially motivated group targeting retail, restaurant, and hospitality sectors for payment card data theft.',
    ttps: ['T1566', 'T1059', 'T1055', 'T1074', 'T1048'],
    malware: ['CARBANAK', 'BABYMETAL', 'PILLOWMINT'],
    sectors: ['Retail', 'Hospitality', 'Finance'] },
  { name: 'Scattered Spider',origin: 'Unknown',      motivation: 'Financial',            activeSince: '2022', ttpCount: 14, lastActivity: '2026-03-12', risk: 'High',
    desc: 'Social engineering specialist group known for SIM swapping and vishing attacks against cloud service providers.',
    ttps: ['T1598', 'T1621', 'T1539', 'T1078', 'T1110'],
    malware: ['OKTAPUS phishing kit', 'Custom loaders'],
    sectors: ['Telecommunications', 'Cloud Services', 'Finance'] },
  { name: 'BlackCat',       origin: 'Unknown',       motivation: 'Financial',            activeSince: '2021', ttpCount: 19, lastActivity: '2026-03-08', risk: 'Critical',
    desc: 'Ransomware-as-a-service operation using the ALPHV/BlackCat ransomware. Known for triple extortion tactics.',
    ttps: ['T1486', 'T1490', 'T1070', 'T1021', 'T1078'],
    malware: ['ALPHV/BlackCat', 'ExMatter'],
    sectors: ['Healthcare', 'Manufacturing', 'Legal'] },
  { name: 'LockBit',        origin: 'Unknown',       motivation: 'Financial',            activeSince: '2019', ttpCount: 24, lastActivity: '2026-03-15', risk: 'Critical',
    desc: 'Prolific ransomware group operating RaaS model. Known for fast encryption speed and targeting critical infrastructure.',
    ttps: ['T1486', 'T1569', 'T1021', 'T1047', 'T1059'],
    malware: ['LockBit 3.0', 'StealBit'],
    sectors: ['Healthcare', 'Critical Infrastructure', 'Legal', 'Education'] },
];

function HuntRecommendationRow({ rec }: { rec: string }) {
  const [status, setStatus] = useState<'idle' | 'hunting' | 'done'>('idle');
  const deploy = () => {
    if (status !== 'idle') return;
    setStatus('hunting');
    setTimeout(() => setStatus('done'), 2000);
  };
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg mb-2"
      style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
      <p className="text-[11px] flex-1" style={{ color: 'var(--text-secondary)' }}>{rec}</p>
      {status === 'done' ? (
        <span className="text-[9px] font-semibold px-2 py-1 rounded flex-shrink-0" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.2)' }}>
          3 events found
        </span>
      ) : (
        <button
          onClick={deploy}
          disabled={status === 'hunting'}
          className="text-[9px] font-semibold px-2 py-1 rounded flex-shrink-0"
          style={{ background: 'rgba(0,191,255,0.1)', color: status === 'hunting' ? 'var(--text-muted)' : 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)', cursor: status === 'hunting' ? 'not-allowed' : 'pointer' }}
        >
          {status === 'hunting' ? 'Hunting...' : 'Deploy Hunt'}
        </button>
      )}
    </div>
  );
}

function ThreatActorTracker() {
  const [expanded, setExpanded] = useState<string | null>(null);

  const thStyle: React.CSSProperties = { textAlign: 'left', padding: '5px 10px', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.06)' };

  return (
    <GlassCard className="p-5">
      <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14 }}>
        Threat Actor Tracker
      </p>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
        <thead>
          <tr>
            {['Actor Name', 'Origin', 'Motivation', 'Active Since', 'TTPs', 'Last Activity', 'Risk to Org'].map(h => (
              <th key={h} style={thStyle}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {THREAT_ACTORS.map(actor => (
            <>
              <tr
                key={actor.name}
                onClick={() => setExpanded(expanded === actor.name ? null : actor.name)}
                style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <td style={{ padding: '8px 10px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    {expanded === actor.name ? <ChevronDown size={12} style={{ color: 'var(--text-muted)' }} /> : <ChevronRight size={12} style={{ color: 'var(--text-muted)' }} />}
                    {actor.name}
                  </div>
                </td>
                <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>{actor.origin}</td>
                <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>{actor.motivation}</td>
                <td style={{ padding: '8px 10px', color: 'var(--text-muted)' }}>{actor.activeSince}</td>
                <td style={{ padding: '8px 10px' }}>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: 'rgba(77,166,255,0.1)', color: 'var(--low)' }}>{actor.ttpCount}</span>
                </td>
                <td style={{ padding: '8px 10px', color: 'var(--text-muted)' }}>{actor.lastActivity}</td>
                <td style={{ padding: '8px 10px' }}>
                  <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 4, textTransform: 'uppercase', background: actor.risk === 'Critical' ? 'rgba(239,68,68,0.15)' : 'rgba(249,115,22,0.15)', color: actor.risk === 'Critical' ? 'var(--critical)' : 'var(--high)' }}>
                    {actor.risk}
                  </span>
                </td>
              </tr>
              {expanded === actor.name && (
                <tr key={`${actor.name}-exp`} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <td colSpan={7} style={{ padding: '10px 16px 14px', background: 'rgba(255,255,255,0.02)' }}>
                    <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 10, lineHeight: 1.6 }}>{actor.desc}</p>
                    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                      <div>
                        <p style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 5 }}>TTPs</p>
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          {actor.ttps.map(t => <span key={t} style={{ fontSize: 9, fontFamily: 'monospace', padding: '2px 6px', borderRadius: 4, background: 'rgba(77,166,255,0.1)', color: 'var(--low)', border: '1px solid rgba(77,166,255,0.2)' }}>{t}</span>)}
                        </div>
                      </div>
                      <div>
                        <p style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 5 }}>Malware Used</p>
                        <p style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{actor.malware.join(', ')}</p>
                      </div>
                      <div>
                        <p style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 5 }}>Targeted Sectors</p>
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          {actor.sectors.map(s => <span key={s} style={{ fontSize: 9, padding: '2px 8px', borderRadius: 12, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}>{s}</span>)}
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </>
          ))}
        </tbody>
      </table>
    </GlassCard>
  );
}

// ─── Section B — CVE Feed ─────────────────────────────────────────────────

interface CVEEntry {
  id: string; desc: string; cvss: number; sev: string;
  published: string; software: string; patch: boolean;
}

const BASE_CVES: CVEEntry[] = [
  { id: 'CVE-2024-1234', desc: 'Remote code execution in widely used web server component via crafted HTTP request', cvss: 9.8, sev: 'critical', published: '2026-03-14', software: 'Generic Web Server 2.x', patch: true },
  { id: 'CVE-2024-5678', desc: 'Privilege escalation via kernel race condition in Linux kernel 6.x', cvss: 8.8, sev: 'high', published: '2026-03-13', software: 'Linux Kernel 6.x', patch: true },
  { id: 'CVE-2024-9012', desc: 'SSL/TLS downgrade attack allowing decryption of encrypted sessions', cvss: 8.1, sev: 'high', published: '2026-03-12', software: 'OpenSSL 3.x', patch: false },
  { id: 'CVE-2024-3456', desc: 'SQL injection in authentication module allowing unauthenticated access', cvss: 9.1, sev: 'critical', published: '2026-03-11', software: 'Generic CMS 5.x', patch: true },
  { id: 'CVE-2024-7890', desc: 'Stored XSS via user-supplied input in admin dashboard', cvss: 6.5, sev: 'medium', published: '2026-03-10', software: 'Generic Admin Panel', patch: true },
  { id: 'CVE-2024-2345', desc: 'Denial of service via malformed packet in network protocol handler', cvss: 7.5, sev: 'high', published: '2026-03-09', software: 'Network Stack 4.x', patch: false },
  { id: 'CVE-2024-6789', desc: 'Path traversal allowing read of arbitrary files by authenticated users', cvss: 6.8, sev: 'medium', published: '2026-03-08', software: 'File Manager 1.x', patch: true },
  { id: 'CVE-2024-0123', desc: 'Deserialization vulnerability leading to remote code execution', cvss: 9.0, sev: 'critical', published: '2026-03-07', software: 'Java Framework 8.x', patch: true },
  { id: 'CVE-2024-4567', desc: 'Information disclosure via verbose error messages in API responses', cvss: 5.3, sev: 'medium', published: '2026-03-06', software: 'REST API 2.x', patch: false },
  { id: 'CVE-2024-8901', desc: 'Buffer overflow in parsing library allowing arbitrary code execution', cvss: 8.5, sev: 'high', published: '2026-03-05', software: 'Media Parser 3.x', patch: true },
];

function cvvColor(sev: string): string {
  if (sev === 'critical') return 'var(--critical)';
  if (sev === 'high')     return 'var(--high)';
  if (sev === 'medium')   return 'var(--medium)';
  return 'var(--low)';
}

function CVEFeed() {
  const [cves, setCves] = useState<CVEEntry[]>(BASE_CVES);
  const [sevFilter, setSevFilter] = useState('All');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [affectedBanner, setAffectedBanner] = useState<string | null>(null);

  // Random CVSS bump every 30s
  useEffect(() => {
    const timer = setInterval(() => {
      setCves(prev => {
        const idx = Math.floor(Math.random() * prev.length);
        const bump = (Math.random() > 0.5 ? 0.1 : -0.1);
        return prev.map((c, i) => i === idx ? { ...c, cvss: Math.min(10, Math.max(0, parseFloat((c.cvss + bump).toFixed(1)))) } : c);
      });
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const filtered = cves.filter(c => sevFilter === 'All' || c.sev === sevFilter.toLowerCase());
  const thStyle: React.CSSProperties = { textAlign: 'left', padding: '5px 10px', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.06)' };

  return (
    <GlassCard className="p-5">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>CVE Feed</p>
        <div style={{ display: 'flex', gap: 5 }}>
          {['All', 'Critical', 'High', 'Medium', 'Low'].map(f => (
            <button key={f} onClick={() => setSevFilter(f)}
              style={{ fontSize: 9, fontWeight: 600, padding: '2px 8px', borderRadius: 5, cursor: 'pointer', border: `1px solid ${sevFilter === f ? 'rgba(0,191,255,0.4)' : 'rgba(255,255,255,0.1)'}`, background: sevFilter === f ? 'rgba(0,191,255,0.12)' : 'transparent', color: sevFilter === f ? 'var(--accent)' : 'var(--text-muted)' }}>
              {f}
            </button>
          ))}
        </div>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
        <thead>
          <tr>
            {['CVE ID', 'Description', 'CVSS', 'Severity', 'Published', 'Software', 'Patch'].map(h => (
              <th key={h} style={thStyle}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filtered.map(cve => (
            <Fragment key={cve.id}>
              <tr
                onClick={() => setExpanded(expanded === cve.id ? null : cve.id)}
                style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                <td style={{ padding: '7px 10px', fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>{cve.id}</td>
                <td style={{ padding: '7px 10px', color: 'var(--text-secondary)', maxWidth: 260 }}>{cve.desc.length > 60 ? cve.desc.slice(0, 60) + '…' : cve.desc}</td>
                <td style={{ padding: '7px 10px', fontWeight: 700, color: cvvColor(cve.sev) }}>{cve.cvss}</td>
                <td style={{ padding: '7px 10px' }}>
                  <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 4, textTransform: 'uppercase', background: `${cvvColor(cve.sev)}22`, color: cvvColor(cve.sev) }}>{cve.sev}</span>
                </td>
                <td style={{ padding: '7px 10px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{cve.published}</td>
                <td style={{ padding: '7px 10px', color: 'var(--text-secondary)' }}>{cve.software}</td>
                <td style={{ padding: '7px 10px' }}>
                  <span style={{ fontSize: 9, fontWeight: 700, color: cve.patch ? '#22c55e' : 'var(--critical)' }}>{cve.patch ? 'Available' : 'Pending'}</span>
                </td>
              </tr>
              {expanded === cve.id && (
                <tr key={`${cve.id}-exp`} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <td colSpan={7} style={{ padding: '10px 16px 14px', background: 'rgba(255,255,255,0.02)' }}>
                    <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 8, lineHeight: 1.6 }}>{cve.desc}</p>
                    <p style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 6 }}>Affected versions: Prior to latest patch release. Check vendor advisories for exact version ranges.</p>
                    <p style={{ fontSize: 10, color: 'var(--text-secondary)', marginBottom: 10 }}>Remediation: Apply vendor-supplied security patches immediately. Enable monitoring for exploitation indicators until patched.</p>
                    {affectedBanner && affectedBanner.startsWith(cve.id) && (
                      <div style={{ padding: '8px 12px', borderRadius: 6, background: 'rgba(249,115,22,0.08)', border: '1px solid rgba(249,115,22,0.2)', fontSize: 10, color: 'var(--high)', marginBottom: 8 }}>
                        {affectedBanner.slice(cve.id.length + 1)}
                      </div>
                    )}
                    <button onClick={() => setAffectedBanner(`${cve.id} 3 assets potentially affected: srv-web-01, ws-finance-04, cloud-api-prod`)}
                      style={{ fontSize: 10, fontWeight: 600, padding: '4px 12px', borderRadius: 6, cursor: 'pointer', border: '1px solid rgba(77,166,255,0.3)', background: 'rgba(77,166,255,0.08)', color: 'var(--low)' }}>
                      Check Affected Assets
                    </button>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </GlassCard>
  );
}

// ─── Section C — IOC Search + Watchlist ──────────────────────────────────

const MOCK_IOC_RESULT = {
  type: 'IP Address',
  value: '185.234.219.77',
  reputation: 94,
  firstSeen: '2026-01-15',
  lastSeen: '2026-03-16',
  malware: ['Ryuk', 'Emotet loader'],
  campaigns: ['Operation FrostBite', 'Campaign-447'],
  info: 'Known C2 server associated with ransomware operations. Listed on multiple threat intelligence feeds.',
};

interface WatchlistEntry { value: string; type: string; addedBy: string; date: string; status: string }

const INITIAL_WATCHLIST: WatchlistEntry[] = [
  { value: '203.0.113.45',            type: 'IP',     addedBy: 'Alice Morgan', date: '2026-03-15', status: 'Active' },
  { value: 'c2.malicious-domain.ru',  type: 'Domain', addedBy: 'James Wright', date: '2026-03-14', status: 'Active' },
  { value: 'a1b2c3d4e5f6a1b2c3d4...', type: 'Hash',   addedBy: 'Sarah Chen',   date: '2026-03-13', status: 'Resolved' },
];

function IOCSearchSection() {
  const mockEnabled = mockConfig.isEnabled('threat-intel');
  const [iocInput, setIocInput] = useState('');
  const [iocSearching, setIocSearching] = useState(false);
  const [iocResult, setIocResult] = useState<typeof MOCK_IOC_RESULT | null>(null);
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>(mockEnabled ? INITIAL_WATCHLIST : []);

  function handleIOCSearch() {
    if (!iocInput.trim()) return;
    if (!mockEnabled) {
      setIocResult(null);
      return;
    }
    setIocSearching(true);
    setIocResult(null);
    setTimeout(() => {
      setIocResult(MOCK_IOC_RESULT);
      setIocSearching(false);
    }, 800);
  }

  function addToWatchlist() {
    if (!iocResult) return;
    const entry: WatchlistEntry = { value: iocInput.trim() || iocResult.value, type: iocResult.type, addedBy: 'Analyst', date: new Date().toISOString().slice(0, 10), status: 'Active' };
    setWatchlist(prev => [entry, ...prev]);
    setIocResult(null);
    setIocInput('');
  }

  const thStyle: React.CSSProperties = { textAlign: 'left', padding: '5px 10px', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.06)' };

  return (
    <GlassCard className="p-5">
      <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14 }}>IOC Search</p>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input
          value={iocInput}
          onChange={e => setIocInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleIOCSearch()}
          placeholder="Paste IP, domain, hash, or URL..."
          style={{ flex: 1, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 12px', fontSize: 11, color: 'var(--text-primary)', outline: 'none' }}
          onFocus={e => (e.currentTarget.style.borderColor = 'rgba(0,191,255,0.3)')}
          onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)')}
        />
        <button onClick={handleIOCSearch} disabled={iocSearching || !iocInput.trim()}
          style={{ padding: '8px 16px', borderRadius: 8, fontWeight: 600, fontSize: 11, cursor: 'pointer', border: '1px solid rgba(0,191,255,0.3)', background: 'rgba(0,191,255,0.1)', color: 'var(--accent)', opacity: iocSearching || !iocInput.trim() ? 0.5 : 1 }}>
          {iocSearching ? 'Searching...' : 'Search'}
        </button>
      </div>

      {iocResult && (
        <div style={{ padding: '14px 16px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', marginBottom: 14 }}>
          <p style={{ fontSize: 9, color: 'var(--text-muted)', marginBottom: 8 }}>Results from local threat intelligence database</p>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 10 }}>
            <div><p style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 2 }}>Type</p><p style={{ fontSize: 11, color: 'var(--text-primary)', fontWeight: 600 }}>{iocResult.type}</p></div>
            <div><p style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 2 }}>Reputation Score</p><p style={{ fontSize: 11, fontWeight: 700, color: 'var(--critical)' }}>{iocResult.reputation}/100</p></div>
            <div><p style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 2 }}>First Seen</p><p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{iocResult.firstSeen}</p></div>
            <div><p style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 2 }}>Last Seen</p><p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{iocResult.lastSeen}</p></div>
          </div>
          <p style={{ fontSize: 10, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 8 }}>{iocResult.info}</p>
          <div style={{ display: 'flex', gap: 12, marginBottom: 10 }}>
            <div><p style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 3 }}>Malware</p><p style={{ fontSize: 10, color: 'var(--high)' }}>{iocResult.malware.join(', ')}</p></div>
            <div><p style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 3 }}>Campaigns</p><p style={{ fontSize: 10, color: 'var(--medium)' }}>{iocResult.campaigns.join(', ')}</p></div>
          </div>
          <button onClick={addToWatchlist}
            style={{ fontSize: 10, fontWeight: 600, padding: '5px 14px', borderRadius: 6, cursor: 'pointer', border: '1px solid rgba(34,197,94,0.3)', background: 'rgba(34,197,94,0.1)', color: '#22c55e' }}>
            Add to Watchlist
          </button>
        </div>
      )}

      <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10, marginTop: 6 }}>Watchlist</p>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
        <thead>
          <tr>
            {['IOC Value', 'Type', 'Added By', 'Date Added', 'Status', ''].map(h => (
              <th key={h} style={thStyle}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {watchlist.map((entry, i) => (
            <tr key={`wl-${i}`} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
              <td style={{ padding: '7px 10px', fontFamily: 'monospace', fontSize: 10, color: 'var(--text-primary)' }}>{entry.value}</td>
              <td style={{ padding: '7px 10px', color: 'var(--text-secondary)' }}>{entry.type}</td>
              <td style={{ padding: '7px 10px', color: 'var(--text-secondary)' }}>{entry.addedBy}</td>
              <td style={{ padding: '7px 10px', color: 'var(--text-muted)' }}>{entry.date}</td>
              <td style={{ padding: '7px 10px' }}>
                <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 4, textTransform: 'uppercase', background: entry.status === 'Active' ? 'rgba(239,68,68,0.12)' : 'rgba(113,113,122,0.12)', color: entry.status === 'Active' ? 'var(--critical)' : 'var(--text-muted)' }}>{entry.status}</span>
              </td>
              <td style={{ padding: '7px 10px' }}>
                <button onClick={() => setWatchlist(prev => prev.filter((_, j) => j !== i))}
                  style={{ fontSize: 9, padding: '2px 7px', borderRadius: 4, cursor: 'pointer', border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'var(--text-muted)' }}>
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </GlassCard>
  );
}

// ─── MalwareLab Section ────────────────────────────────────────────────────

const MALWARE_SAMPLES = [
  { name: 'Ryuk.B',         type: 'Ransomware', behaviour: 'File Encryption, C2 Beaconing, Shadow Copy Deletion', risk: 95, date: '2026-03-16' },
  { name: 'Emotet.Variant7',type: 'Trojan',     behaviour: 'Email Harvesting, Network Propagation, Module Download', risk: 82, date: '2026-03-15' },
  { name: 'AgentTesla',     type: 'Keylogger',  behaviour: 'Keylogging, Screenshot Capture, Credential Theft', risk: 74, date: '2026-03-14' },
  { name: 'Cobalt.Loader',  type: 'Loader',     behaviour: 'Process Injection, Registry Modification, Network Beacon', risk: 68, date: '2026-03-13' },
  { name: 'LockBit.3',      type: 'Ransomware', behaviour: 'File Encryption, Self-Propagation, Anti-Analysis', risk: 91, date: '2026-03-12' },
];

function riskColor(risk: number): string {
  if (risk > 80) return 'var(--critical)';
  if (risk > 60) return 'var(--high)';
  return 'var(--medium)';
}

function MalwareLabSection() {
  const mockEnabled = mockConfig.isEnabled('threat-intel');
  const [expanded, setExpanded] = useState<string | null>(null);
  const navigate = useNavigate();
  const samples = mockEnabled ? MALWARE_SAMPLES : [];
  const cards = mockEnabled ? [
    { label: 'Samples Analysed', value: '1,247' },
    { label: 'Active Threats',   value: '23' },
    { label: 'IOCs Extracted',   value: '89' },
  ] : [
    { label: 'Samples Analysed', value: '0' },
    { label: 'Active Threats',   value: '0' },
    { label: 'IOCs Extracted',   value: '0' },
  ];

  return (
    <GlassCard className="p-5">
      <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14 }}>
        MalwareLab
      </p>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 16 }}>
        {cards.map(card => (
          <div key={card.label} style={{
            padding: '12px 16px', borderRadius: 8,
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}>
            <p style={{ fontSize: 9, color: 'var(--text-muted)', marginBottom: 3 }}>{card.label}</p>
            <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Sample table */}
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
        <thead>
          <tr>
            {['Name', 'Type', 'Risk Score', 'Date', '', ''].map((h, i) => (
              <th key={i} style={{ textAlign: 'left', padding: '5px 10px', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {samples.map((sample) => (
            <Fragment key={sample.name}>
              <tr
                onClick={() => setExpanded(expanded === sample.name ? null : sample.name)}
                style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <td style={{ padding: '8px 10px', color: 'var(--text-primary)', fontWeight: 600 }}>{sample.name}</td>
                <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>{sample.type}</td>
                <td style={{ padding: '8px 10px', fontWeight: 700, color: riskColor(sample.risk) }}>{sample.risk}</td>
                <td style={{ padding: '8px 10px', color: 'var(--text-muted)' }}>{sample.date}</td>
                <td style={{ padding: '8px 10px', color: 'var(--text-muted)', width: 24 }}>
                  {expanded === sample.name
                    ? <ChevronDown size={12} />
                    : <ChevronRight size={12} />
                  }
                </td>
                <td style={{ padding: '8px 10px' }} onClick={e => e.stopPropagation()}>
                  <button
                    onClick={() => navigate(`/malwarelab?sample=${encodeURIComponent(sample.name)}`)}
                    style={{
                      fontSize: 10, padding: '2px 8px', border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 5, color: 'var(--text-muted)', background: 'transparent', cursor: 'pointer',
                      whiteSpace: 'nowrap', transition: 'color 0.15s, border-color 0.15s',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--accent)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(0,191,255,0.35)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.12)'; }}
                  >
                    Open in MalwareLab
                  </button>
                </td>
              </tr>
              {expanded === sample.name && (
                <tr key={`${sample.name}-exp`} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <td colSpan={6} style={{ padding: '8px 10px 12px', background: 'rgba(255,255,255,0.02)' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {sample.behaviour.split(', ').map(tag => (
                        <span key={tag} style={{
                          padding: '3px 10px', borderRadius: 12, fontSize: 10,
                          background: 'rgba(255,255,255,0.07)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          color: 'var(--text-secondary)',
                        }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
          {samples.length === 0 && (
            <tr>
              <td colSpan={6} style={{ padding: '16px 10px', color: 'var(--text-muted)', textAlign: 'center' }}>
                No live malware analysis data available.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </GlassCard>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────

export default function ThreatIntel() {
  if (!hasMinimumRole('C')) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <ShieldOff size={36} style={{ color: 'var(--critical)' }} />
        <div className="text-center">
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Access Denied</p>
          <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>Threat Intelligence is restricted to Level C+ (Analyst) and above.</p>
        </div>
      </div>
    );
  }

  const navigate = useNavigate();
  const canTag = hasMinimumRole('B');
  const canHunt = hasMinimumRole('C');
  const mockEnabled = mockConfig.isEnabled('threat-intel');

  // ── Tab state ─────────────────────────────────────────────────────────────
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') === 'digital-risk' ? 'Digital Risk' : 'IOCs') as IntelTab;
  const [activeTab, setActiveTab] = useState<IntelTab>(initialTab);

  // ── IOC state ─────────────────────────────────────────────────────────────
  const [typeFilter, setTypeFilter] = useState<IOCType | ''>('');
  const [q,          setQ]          = useState('');
  const [page,       setPage]       = useState(1);
  const [selected,   setSelected]   = useState<IOC | null>(null);
  const [tagInput,   setTagInput]   = useState('');
  const [tagError,   setTagError]   = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [localIOCs, setLocalIOCs]   = useState<IOC[]>([]);
  const [serviceRows, setServiceRows] = useState<IOC[]>([]);
  const [pagination, setPagination]   = useState({ total: 0, page: 1, pageSize: 15, totalPages: 1 });

  // ── DRP state ─────────────────────────────────────────────────────────────
  const [orgConfig, setOrgConfig] = useState(orgConfigService.get());
  const [drpSignals, setDrpSignals] = useState<DRPSignal[]>([]);
  const [activeSource, setActiveSource] = useState<string>('All');
  const [drpEscalateSignal, setDrpEscalateSignal] = useState<DRPSignal | null>(null);

  // ── NERD state ────────────────────────────────────────────────────────────
  const [nerdResults, setNerdResults] = useState<NERDResult[]>([]);
  const [nerdScanning, setNerdScanning] = useState(false);
  const [nerdCreateAlertResult, setNerdCreateAlertResult] = useState<NERDResult | null>(null);
  const nerdApiKeyConfigured = !!localStorage.getItem('eye_nerd_api_key');

  useEffect(() => {
    const handler = () => setOrgConfig(orgConfigService.get());
    window.addEventListener('eye_org_config_changed', handler);
    return () => window.removeEventListener('eye_org_config_changed', handler);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadDRP() {
      try {
        const res = await threatIntelService.listDRP();
        if (!cancelled) setDrpSignals(res);
      } catch {
        if (!cancelled) setDrpSignals([]);
      }
    }
    loadDRP();
    const handler = () => loadDRP();
    window.addEventListener('eye_mock_config_changed', handler);
    return () => { cancelled = true; window.removeEventListener('eye_mock_config_changed', handler); };
  }, []);

  const DRP_SOURCES = ['All', 'Twitter/X', 'Reddit', 'News', 'Dark Web', 'LinkedIn', 'Paste Sites'];
  const SOURCE_KEY_MAP: Record<string, DRPSignal['source'] | null> = {
    'All': null,
    'Twitter/X': 'twitter',
    'Reddit': 'reddit',
    'News': 'news',
    'Dark Web': 'darkweb',
    'LinkedIn': 'linkedin',
    'Paste Sites': 'paste',
  };

  const filteredDRPSignals = drpSignals.filter(s => {
    if (s.status === 'dismissed') return false;
    const sourceKey = SOURCE_KEY_MAP[activeSource];
    return !sourceKey || s.source === sourceKey;
  });

  function escalateSignal(signal: DRPSignal) {
    setDrpSignals(prev => prev.map(s => s.id === signal.id ? { ...s, status: 'escalated' } : s));
    setDrpEscalateSignal(signal);
    const user = getCurrentUser();
    auditService.emit({
      actorId: user?.id ?? 'unknown',
      actorRole: user?.role ?? 'C',
      action: 'drp.signal_escalated',
      targetType: 'drp_signal',
      targetId: signal.id,
      result: 'success',
    });
  }

  function dismissSignal(id: string) {
    setDrpSignals(prev => prev.map(s => s.id === id ? { ...s, status: 'dismissed' } : s));
  }

  function markReviewed(id: string) {
    setDrpSignals(prev => prev.map(s => s.id === id ? { ...s, status: 'reviewed' } : s));
  }

  async function refreshDRPFeed() {
    try {
      const res = await threatIntelService.listDRP();
      setDrpSignals(res);
    } catch {
      setDrpSignals([]);
    }
  }

  async function runNERDScan() {
    setNerdScanning(true);
    try {
      const results = await nerdService.scanOrganisationIPs();
      setNerdResults(results);
    } finally {
      setNerdScanning(false);
    }
  }

  // AI enrichment
  const [enrichment, setEnrichment] = useState<string | null>(null);
  const [enrichLoading, setEnrichLoading] = useState(false);
  // Hunt results
  const [huntResults, setHuntResults] = useState(false);
  // AI Hunt Panel
  const [huntRecs, setHuntRecs] = useState<string[]>([]);
  const [huntRecsLoading, setHuntRecsLoading] = useState(false);

  const PAGE_SIZE = 15;
  const filters: IOCFilters = { type: typeFilter || undefined, q: q || undefined, page, pageSize: PAGE_SIZE };

  const loadIOCs = useCallback(async () => {
    const result = await threatIntelService.list(filters);
    setServiceRows(result.data);
    setPagination(result.pagination);
  }, [typeFilter, q, page]);

  useEffect(() => { loadIOCs(); }, [loadIOCs]);

  const allLocalMatch = localIOCs.filter(ioc => {
    if (typeFilter && ioc.type !== typeFilter) return false;
    if (q) {
      const lq = q.toLowerCase();
      return ioc.indicator.toLowerCase().includes(lq) || ioc.tags.some(t => t.toLowerCase().includes(lq)) || ioc.source.toLowerCase().includes(lq);
    }
    return true;
  });

  const rows = [...allLocalMatch, ...serviceRows];
  const hasFilters = !!(typeFilter || q);
  function clearFilters() { setTypeFilter(''); setQ(''); setPage(1); }

  function handleRowClick(ioc: IOC) {
    setSelected(ioc);
    setTagInput('');
    setTagError('');
    setEnrichment(null);
    setHuntResults(false);
  }

  async function handleAddTag() {
    if (!selected || !tagInput.trim()) return;
    const isLocal = localIOCs.some(i => i.id === selected.id);
    if (isLocal) {
      setLocalIOCs(prev => prev.map(i => i.id === selected.id ? { ...i, tags: [...i.tags, tagInput.trim().toLowerCase()] } : i));
      setSelected(prev => prev ? { ...prev, tags: [...prev.tags, tagInput.trim().toLowerCase()] } : prev);
      setTagInput('');
      return;
    }
    const res = await threatIntelService.addTag(selected.id, tagInput.trim());
    if (res.ok) {
      setSelected(prev => prev ? { ...prev, tags: [...prev.tags, tagInput.trim().toLowerCase()] } : prev);
      setTagInput('');
      setTagError('');
    } else {
      setTagError(res.error ?? 'Failed to add tag.');
    }
  }

  async function handleAddIntel(iocId: string) {
    setAddModalOpen(false);
    const updated = await threatIntelService.list({ page: 1, pageSize: 9999 });
    const freshIOC = updated.data.find(i => i.id === iocId);
    if (freshIOC) {
      setLocalIOCs(prev => [freshIOC, ...prev.filter(i => i.id !== iocId)]);
    }
  }

  async function handleEnrich() {
    if (!selected) return;
    if (!mockEnabled && !llmService.canGenerateLive()) {
      setEnrichment('No live AI enrichment available.');
      return;
    }
    setEnrichLoading(true);
    try {
      const result = await llmService.generate(
        `IOC: ${selected.indicator} (type: ${selected.type})\nEnrich with: threat actor, campaign, malware family, first seen.`,
        'You are a threat intelligence AI. Provide enrichment data concisely.',
        'threat-intel'
      );
      setEnrichment(result);
    } catch {
      setEnrichment('No live AI enrichment available.');
    } finally {
      setEnrichLoading(false);
    }
  }

  async function generateHuntRecs() {
    if (!mockEnabled && !llmService.canGenerateLive()) {
      setHuntRecs([]);
      return;
    }
    setHuntRecsLoading(true);
    try {
      const result = await llmService.generate(
        'Generate 3 threat hunt recommendations for a SOC team based on current IOC intelligence. Format as numbered list.',
        'You are a threat hunt AI advisor.',
        'threat-intel'
      );
      // Parse into 3 items (mock mode returns a single string)
      const lines = result.split('\n').filter(l => l.trim()).slice(0, 3);
      setHuntRecs(lines.length >= 3 ? lines : mockEnabled ? [
        '1. Hunt for lateral movement via PowerShell remoting across the network.',
        '2. Correlate authentication failures with known attacker IPs in SIEM.',
        '3. Scan for unusual outbound connections on ports 4444, 8080, and 1337.',
      ] : []);
    } catch {
      setHuntRecs([]);
    } finally {
      setHuntRecsLoading(false);
    }
  }

  return (
    <div className="flex h-full gap-4" style={{ minHeight: 0 }}>
      {/* Main */}
      <div className="flex-1 flex flex-col gap-4 min-w-0 overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Threat Intelligence</h1>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {pagination.total + allLocalMatch.length} IOC{pagination.total + allLocalMatch.length !== 1 ? 's' : ''}{hasFilters && ' (filtered)'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <GenerateReportButton pageTitle="Threat Intelligence" />
            <MockToggle page="threat-intel" />
            {activeTab === 'IOCs' && (
              <>
                <button
                  onClick={() => exportCSV(rows)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold hover:opacity-90"
                  style={{ background: 'rgba(77,166,255,0.1)', color: 'var(--low)', border: '1px solid rgba(77,166,255,0.2)' }}
                >
                  <Download size={13} /> Export CSV
                </button>
                <button
                  onClick={() => setAddModalOpen(true)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold hover:opacity-90 transition-all"
                  style={{ background: 'rgba(255,43,43,0.15)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.25)' }}
                >
                  <Plus size={13} />
                  Add Intel
                </button>
              </>
            )}
          </div>
        </div>

        {/* Tab strip */}
        <div className="flex gap-1 border-b border-white/[0.06] flex-shrink-0 -mb-2">
          {INTEL_TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="px-4 py-2.5 text-xs font-medium transition-all"
              style={{
                color: activeTab === tab ? 'var(--accent)' : 'var(--text-muted)',
                borderBottom: activeTab === tab ? '2px solid var(--accent)' : '2px solid transparent',
                background: 'transparent',
                marginBottom: -1,
              }}
            >
              {tab}
              {tab === 'Digital Risk' && drpSignals.filter(s => s.status === 'new').length > 0 && (
                <span
                  className="ml-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                  style={{ background: 'rgba(239,68,68,0.2)', color: '#ef4444' }}
                >
                  {drpSignals.filter(s => s.status === 'new').length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── IOCs tab ─────────────────────────────────────────────────────── */}
        {activeTab === 'IOCs' && <>

        {/* Filters */}
        <GlassCard className="p-3 flex flex-wrap items-center gap-2 flex-shrink-0">
          <div className="flex gap-1">
            {TYPE_CHIPS.map(chip => (
              <button
                key={chip.value}
                onClick={() => { setTypeFilter(chip.value); setPage(1); }}
                className="px-2.5 py-1 rounded-full text-[10px] font-semibold transition-all"
                style={{
                  background: typeFilter === chip.value
                    ? (chip.value ? TYPE_COLOUR[chip.value as IOCType] : 'var(--accent)')
                    : 'rgba(255,255,255,0.07)',
                  color: typeFilter === chip.value ? '#fff' : 'var(--text-secondary)',
                }}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-40">
            <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search indicator, tag, source…"
              value={q}
              onChange={e => { setQ(e.target.value); setPage(1); }}
              className="w-full bg-white/5 border border-white/[0.06] rounded-lg pl-7 pr-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]/40"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          {hasFilters && (
            <button onClick={clearFilters} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
              <X size={10} /> Clear
            </button>
          )}
        </GlassCard>

        {/* Table */}
        <GlassCard className="flex-1 flex flex-col overflow-hidden">
          <DataTable
            columns={COLUMNS}
            rows={rows}
            getRowKey={i => i.id}
            onRowClick={handleRowClick}
            emptyMessage="No IOCs match the current filters."
            selectedKey={selected?.id}
          />
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-2.5 border-t flex-shrink-0" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
              </span>
              <div className="flex gap-1">
                <button disabled={pagination.page <= 1} onClick={() => setPage(p => p - 1)}
                  className="px-2 py-1 rounded text-[10px] hover:bg-white/10 disabled:opacity-30" style={{ color: 'var(--text-secondary)' }}>
                  Prev
                </button>
                <button disabled={pagination.page >= pagination.totalPages} onClick={() => setPage(p => p + 1)}
                  className="px-2 py-1 rounded text-[10px] hover:bg-white/10 disabled:opacity-30" style={{ color: 'var(--text-secondary)' }}>
                  Next
                </button>
              </div>
            </div>
          )}
        </GlassCard>

        {/* MalwareLab Section */}
        <MalwareLabSection />

        {/* NERD IP Reputation section */}
        <GlassCard className="p-4 flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Radio size={13} style={{ color: 'var(--accent)' }} />
              <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                NERD — IP Reputation Scan
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {nerdApiKeyConfigured ? 'NERD API Connected' : 'Mock Mode'}
              </span>
              <button
                onClick={runNERDScan}
                disabled={nerdScanning}
                className="px-3 py-1.5 rounded-lg text-[10px] font-semibold disabled:opacity-50 hover:opacity-90"
                style={{ background: 'rgba(0,229,255,0.1)', color: 'var(--accent)', border: '1px solid rgba(0,229,255,0.2)' }}
              >
                {nerdScanning ? 'Scanning…' : 'Scan Our IPs'}
              </button>
            </div>
          </div>
          {nerdResults.length === 0 && !nerdScanning && (
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Click "Scan Our IPs" to check your configured public IPs against the NERD reputation database.
            </p>
          )}
          {nerdScanning && (
            <div className="space-y-2">
              {[0,1].map(i => <div key={i} className="h-12 rounded-lg animate-pulse" style={{ background: 'rgba(255,255,255,0.05)' }} />)}
            </div>
          )}
          {nerdResults.map(result => (
            <div
              key={result.ip}
              className="flex items-center gap-3 p-3 rounded-lg mb-2"
              style={{
                background: result.isOperationalIP ? 'rgba(239,68,68,0.08)' : 'rgba(255,255,255,0.03)',
                border: result.isOperationalIP ? '1px solid rgba(239,68,68,0.25)' : '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <span
                className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase flex-shrink-0"
                style={{
                  background: SEV_BORDER[result.severity] + '22',
                  color: SEV_BORDER[result.severity],
                }}
              >
                {result.severity}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-mono" style={{ color: 'var(--text-primary)' }}>{result.ip}</span>
                  {result.isOperationalIP && (
                    <span
                      className="text-[9px] font-bold px-1.5 py-0.5 rounded"
                      style={{ background: 'rgba(239,68,68,0.2)', color: '#ef4444' }}
                    >
                      OUR IP — EXPOSED
                    </span>
                  )}
                </div>
                <div className="flex gap-1.5 mt-1 flex-wrap">
                  {result.tags.map(tag => (
                    <span key={tag} className="text-[9px] px-1.5 py-0.5 rounded font-mono"
                      style={{ background: 'rgba(255,255,255,0.07)', color: 'var(--text-muted)' }}>
                      {tag}
                    </span>
                  ))}
                  <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>
                    · {result.sources.join(', ')} · {result.reportCount} reports
                  </span>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-sm font-bold" style={{ color: '#ef4444' }}>
                  {Math.round(result.reputationScore * 100)}
                </div>
                <div className="text-[9px]" style={{ color: 'var(--text-muted)' }}>NERD score</div>
              </div>
              {result.isOperationalIP && (
                <button
                  onClick={() => setNerdCreateAlertResult(result)}
                  className="text-[10px] px-2 py-1 rounded-lg flex-shrink-0 hover:opacity-90"
                  style={{ border: '1px solid rgba(239,68,68,0.4)', color: '#ef4444', background: 'rgba(239,68,68,0.08)' }}
                >
                  Create Alert
                </button>
              )}
            </div>
          ))}
        </GlassCard>

        {/* AI Threat Hunt Panel */}
        <GlassCard className="p-4 flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Target size={13} style={{ color: 'var(--accent)' }} />
              <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>AI Threat Hunt Recommendations</span>
            </div>
            <button onClick={generateHuntRecs} disabled={huntRecsLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold disabled:opacity-50 hover:opacity-90"
              style={{ background: 'rgba(0,191,255,0.1)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
              <RefreshCw size={11} className={huntRecsLoading ? 'animate-spin' : ''} />
              {huntRecs.length ? 'Regenerate' : 'Generate'}
            </button>
          </div>
          {huntRecsLoading && (
            <div className="space-y-2">
              {[0,1,2].map(i => <div key={i} className="h-8 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.05)' }} />)}
            </div>
          )}
          {!huntRecsLoading && huntRecs.length === 0 && (
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{mockEnabled || llmService.canGenerateLive() ? 'Click Generate to get AI-powered hunt recommendations.' : 'No live AI recommendations available.'}</p>
          )}
          {!huntRecsLoading && huntRecs.map((rec, i) => (
            <HuntRecommendationRow key={i} rec={rec} />
          ))}
        </GlassCard>

        {/* Section C — IOC Search + Watchlist */}
        <IOCSearchSection />

        </> /* end IOCs tab */}

        {/* ── Digital Risk tab ─────────────────────────────────────────────── */}
        {activeTab === 'Digital Risk' && (
          <div className="space-y-4">
            {/* Header row */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Monitoring: {orgConfig.orgName}
                </p>
                <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {orgConfig.primaryDomain} · {orgConfig.brandKeywords.join(' · ')}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={refreshDRPFeed}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold hover:opacity-90"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}
                >
                  <RefreshCw size={11} /> Refresh Feed
                </button>
                <button
                  onClick={() => navigate('/settings')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold hover:opacity-90"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}
                >
                  Configure
                </button>
              </div>
            </div>

            {/* Source filter chips */}
            <div className="flex flex-wrap gap-2">
              {DRP_SOURCES.map(source => (
                <button
                  key={source}
                  onClick={() => setActiveSource(source)}
                  className="px-3 py-1 rounded-full text-[10px] font-semibold transition-all"
                  style={{
                    background: activeSource === source ? 'rgba(0,229,255,0.15)' : 'rgba(255,255,255,0.06)',
                    border: activeSource === source ? '1px solid rgba(0,229,255,0.3)' : '1px solid rgba(255,255,255,0.08)',
                    color: activeSource === source ? 'var(--accent)' : 'var(--text-muted)',
                  }}
                >
                  {source}
                </button>
              ))}
            </div>

            {/* DRP Signal cards */}
            {filteredDRPSignals.length === 0 && (
              <p className="text-[11px] text-center py-8" style={{ color: 'var(--text-muted)' }}>
                No active signals for this source.
              </p>
            )}
            {filteredDRPSignals.map(signal => (
              <DRPSignalCard
                key={signal.id}
                signal={signal}
                onEscalate={() => escalateSignal(signal)}
                onDismiss={() => dismissSignal(signal.id)}
                onReview={() => markReviewed(signal.id)}
              />
            ))}
          </div>
        )}

        {/* ── Threat Actors tab ────────────────────────────────────────────── */}
        {activeTab === 'Threat Actors' && <ThreatActorTracker />}

        {/* ── CVE Feed tab ─────────────────────────────────────────────────── */}
        {activeTab === 'CVE Feed' && <CVEFeed />}

      </div>

      {/* Detail panel — IOCs tab only */}
      {activeTab === 'IOCs' && selected && (
        <div className="w-80 flex-shrink-0 flex flex-col gap-3" style={{ minHeight: 0 }}>
          <GlassCard className="flex flex-col gap-4 p-5 overflow-y-auto flex-1">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase"
                style={{ background: TYPE_BG[selected.type], color: TYPE_COLOUR[selected.type] }}>
                {selected.type}
              </span>
              <button
                aria-label="Close IOC detail"
                onClick={() => setSelected(null)}
                className="p-1 rounded hover:bg-white/10"
                style={{ color: 'var(--text-muted)' }}
              >
                <X size={14} />
              </button>
            </div>

            <div>
              <p className="text-[9px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>Indicator</p>
              <p className="font-mono text-xs font-semibold break-all" style={{ color: 'var(--text-primary)' }}>{selected.indicator}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Confidence', value: `${selected.confidence}%`, colour: confidenceColour(selected.confidence) },
                { label: 'Source',     value: selected.source,           colour: 'var(--text-secondary)' },
                { label: 'First Seen', value: new Date(selected.firstSeen).toLocaleDateString('en-GB'), colour: 'var(--text-secondary)' },
                { label: 'Last Seen',  value: relTs(selected.lastSeen),  colour: 'var(--text-secondary)' },
              ].map(row => (
                <div key={row.label}>
                  <p className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{row.label}</p>
                  <p className="text-[11px] font-semibold mt-0.5" style={{ color: row.colour }}>{row.value}</p>
                </div>
              ))}
            </div>

            <div>
              <p className="text-[9px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>Description</p>
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{selected.description || '—'}</p>
            </div>

            {/* AI IOC Enrichment */}
            <div className="rounded-lg p-3" style={{ background: 'rgba(0,191,255,0.04)', border: '1px solid rgba(0,191,255,0.12)' }}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles size={11} style={{ color: 'var(--accent)' }} />
                  <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>AI Enrichment</span>
                </div>
                <button onClick={handleEnrich} disabled={enrichLoading}
                  className="flex items-center gap-1 px-2 py-1 rounded text-[9px] font-semibold disabled:opacity-50 hover:bg-white/10"
                  style={{ color: 'var(--accent)' }}>
                  <RefreshCw size={9} className={enrichLoading ? 'animate-spin' : ''} />
                  Enrich
                </button>
              </div>
              {enrichLoading && (
                <div className="space-y-1.5">
                  <div className="h-2.5 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.07)', width: '85%' }} />
                  <div className="h-2.5 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.07)', width: '60%' }} />
                </div>
              )}
              {enrichment && !enrichLoading && (
                <div className="space-y-1">
                  <p className="text-[10px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>{enrichment}</p>
                </div>
              )}
              {!enrichment && !enrichLoading && (
                <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{mockEnabled || llmService.canGenerateLive() ? 'Click Enrich for AI-powered threat attribution.' : 'No live AI enrichment available.'}</p>
              )}
            </div>

            {/* CVE detail section */}
            {selected.type === 'cve' && (
              <div className="rounded-lg p-3" style={{ background: 'rgba(255,43,43,0.04)', border: '1px solid rgba(255,43,43,0.15)' }}>
                <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--critical)' }}>CVE Details</p>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>CVSS Score</span>
                    <span className="text-[10px] font-bold" style={{ color: 'var(--critical)' }}>9.8 CRITICAL</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Affected Products</span>
                    <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>OpenSSL, Apache 2.4</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Patch Status</span>
                    <span className="text-[10px] font-semibold" style={{ color: 'var(--medium)' }}>Patch Available</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Exploit</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase"
                      style={{ background: 'rgba(255,43,43,0.15)', color: 'var(--critical)' }}>
                      EXPLOIT AVAILABLE
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div>
              <p className="text-[9px] uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>Tags</p>
              <div className="flex flex-wrap gap-1">
                {selected.tags.map(t => (
                  <span key={t} className="text-[9px] px-1.5 py-0.5 rounded"
                    style={{ background: 'rgba(255,255,255,0.07)', color: 'var(--text-secondary)' }}>
                    {t}
                  </span>
                ))}
                {selected.tags.length === 0 && <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>No tags</span>}
              </div>
            </div>

            {canTag ? (
              <div>
                <p className="text-[9px] uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>Add Tag</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="tag-name"
                    value={tagInput}
                    onChange={e => setTagInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAddTag()}
                    className="flex-1 bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none focus:border-[var(--accent)]/40"
                    style={{ color: 'var(--text-primary)' }}
                    aria-label="New tag input"
                  />
                  <button
                    onClick={handleAddTag}
                    disabled={!tagInput.trim()}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold disabled:opacity-40"
                    style={{ background: 'rgba(255,43,43,0.2)', color: 'var(--critical)' }}
                    aria-label="Add tag"
                  >
                    <Tag size={11} /> Add
                  </button>
                </div>
                {tagError && <p className="text-[10px] mt-1" style={{ color: 'var(--critical)' }}>{tagError}</p>}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                <ExternalLink size={11} />
                <span>Level B+ required to add tags</span>
              </div>
            )}

            {/* Hunt This Indicator */}
            {canHunt && (
              <div>
                <button
                  onClick={() => setHuntResults(true)}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-semibold hover:opacity-90"
                  style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.2)' }}
                >
                  <Shield size={11} /> Hunt This Indicator
                </button>
                {huntResults && (
                  <div className="mt-2 p-3 rounded-lg text-[10px] space-y-1"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Hunt Results:</p>
                    <p style={{ color: 'var(--high)' }}>⚑ Found 3 matching events in Wazuh</p>
                    <p style={{ color: 'var(--medium)' }}>⚑ 1 match in Suricata</p>
                    <p style={{ color: 'var(--text-muted)' }}>0 matches in Zeek</p>
                  </div>
                )}
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {/* Add Intel Modal */}
      <AnimatePresence>
        {addModalOpen && (
          <AddIntelModal onAdded={handleAddIntel} onClose={() => setAddModalOpen(false)} />
        )}
      </AnimatePresence>

      {/* DRP → Create Alert Modal */}
      {drpEscalateSignal && (
        <CreateAlertModal
          onClose={() => setDrpEscalateSignal(null)}
          onCreated={() => setDrpEscalateSignal(null)}
          initialValues={{
            title: `[DRP] ${drpEscalateSignal.title}`,
            description: drpEscalateSignal.summary,
            severity: drpEscalateSignal.severity.toLowerCase() as 'critical' | 'high' | 'medium' | 'low',
            category: drpEscalateSignal.type === 'credential_exposure' ? 'Data Exfiltration'
                    : drpEscalateSignal.type === 'domain_spoof' ? 'Phishing'
                    : 'Policy Violation',
            sourceSystem: 'DRP Monitor',
          }}
        />
      )}

      {/* NERD → Create Alert Modal */}
      {nerdCreateAlertResult && (
        <CreateAlertModal
          onClose={() => setNerdCreateAlertResult(null)}
          onCreated={() => setNerdCreateAlertResult(null)}
          initialValues={{
            title: `[NERD] Operational IP flagged: ${nerdCreateAlertResult.ip}`,
            description: `IP ${nerdCreateAlertResult.ip} appeared in public reputation database with score ${Math.round(nerdCreateAlertResult.reputationScore * 100)}/100. Tags: ${nerdCreateAlertResult.tags.join(', ')}. Sources: ${nerdCreateAlertResult.sources.join(', ')}.`,
            severity: nerdCreateAlertResult.severity.toLowerCase() as 'critical' | 'high' | 'medium' | 'low',
            category: 'Intrusion',
            sourceSystem: 'NERD',
          }}
        />
      )}
    </div>
  );
}

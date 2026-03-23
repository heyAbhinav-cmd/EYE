import { useState, useEffect, useCallback } from 'react';
import { Search, X, Plus, ShieldOff, Clock, Sparkles, RefreshCw, ShieldBan, Target } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from '@/components/GlassCard';
import DataTable, { type Column } from '@/components/DataTable';
import MockToggle from '@/components/ui/MockToggle';
import GenerateReportButton from '@/components/ui/GenerateReportButton';
import { deceptionService } from '@/services/deceptionService';
import { hasMinimumRole } from '@/services/authService';
import { auditService } from '@/services/auditService';
import { llmService } from '@/services/llmService';
import { showConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getCurrentUser, getCurrentRole } from '@/services/authService';
import { mockConfig } from '@/utils/mockConfig';
import type { DeceptionAsset, DeceptionFilters, DeceptionType, DeceptionStatus, CreateDeceptionPayload } from '@/types/deception';

const STATUS_COLOUR: Record<DeceptionStatus, string> = {
  triggered: 'var(--critical)',
  active:    'var(--low)',
  disabled:  'var(--text-muted)',
};

const TYPE_LABELS: Record<DeceptionType, string> = {
  'honeypot':      'Honeypot',
  'canary-token':  'Canary Token',
  'honey-share':   'Honey Share',
};

const TYPE_OPTIONS: Array<{ value: DeceptionType | ''; label: string }> = [
  { value: '',              label: 'All types' },
  { value: 'honeypot',     label: 'Honeypot' },
  { value: 'canary-token', label: 'Canary Token' },
  { value: 'honey-share',  label: 'Honey Share' },
];

const STATUS_OPTIONS: Array<{ value: DeceptionStatus | ''; label: string }> = [
  { value: '',          label: 'All statuses' },
  { value: 'triggered', label: 'Triggered' },
  { value: 'active',    label: 'Active' },
  { value: 'disabled',  label: 'Disabled' },
];

function relTs(iso: string): string {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
}

// ─── SVG Deception Map ─────────────────────────────────────────────────────

function DeceptionMap({ assets }: { assets: DeceptionAsset[] }) {
  const realAssets = mockConfig.isEnabled('deception') ? [
    { id: 'srv-web-01', x: 60,  y: 80,  label: 'WEB'  },
    { id: 'srv-db-01',  x: 200, y: 50,  label: 'DB'   },
    { id: 'srv-auth',   x: 300, y: 100, label: 'AUTH' },
  ] : [];
  const honeypots = assets.slice(0, 3);
  const hpPositions = [
    { x: 120, y: 140 },
    { x: 250, y: 140 },
    { x: 180, y: 30  },
  ];

  return (
    <GlassCard className="p-4 flex-shrink-0">
      <p className="text-[10px] uppercase tracking-wider mb-3 font-bold" style={{ color: 'var(--text-muted)' }}>Deception Map</p>
      <svg width="100%" height="180" viewBox="0 0 360 180" style={{ overflow: 'visible' }}>
        <defs>
          <filter id="decoy-glow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
            <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        {/* Real assets — solid grey circles */}
        {realAssets.map(a => (
          <g key={a.id}>
            <circle cx={a.x} cy={a.y} r="16" fill="rgba(100,116,139,0.15)" stroke="#64748b" strokeWidth="1.5" />
            <text x={a.x} y={a.y + 1} textAnchor="middle" dominantBaseline="middle" fontSize="8" fontFamily="monospace" fill="#64748b">{a.label}</text>
          </g>
        ))}
        {/* Honeypot circles — dashed cyan */}
        {honeypots.map((hp, i) => {
          const pos = hpPositions[i] ?? { x: 100 + i * 70, y: 150 };
          const triggered = hp.status === 'triggered';
          return (
            <g key={hp.id}>
              {triggered && (
                <circle cx={pos.x} cy={pos.y} r="20" fill="none" stroke="#ef4444" strokeWidth="1" opacity="0.5">
                  <animate attributeName="r" values="16;24;16" dur="1.5s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.5;0;0.5" dur="1.5s" repeatCount="indefinite" />
                </circle>
              )}
              <circle cx={pos.x} cy={pos.y} r="14"
                fill="rgba(0,255,209,0.06)"
                stroke={triggered ? '#ef4444' : '#00ffd1'}
                strokeWidth="1.5" strokeDasharray="4 3"
                filter="url(#decoy-glow)" />
              <text x={pos.x} y={pos.y + 1} textAnchor="middle" dominantBaseline="middle" fontSize="7" fontFamily="monospace"
                fill={triggered ? '#ef4444' : '#00ffd1'}>
                {hp.type === 'honeypot' ? 'HP' : hp.type === 'canary-token' ? 'CT' : 'HS'}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="flex gap-4 text-[9px]" style={{ color: 'var(--text-muted)' }}>
        <div className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full" style={{ background: '#64748b' }} />Real Asset</div>
        <div className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full" style={{ background: '#00ffd1' }} />Honeypot</div>
        <div className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ background: '#ef4444' }} />Triggered</div>
      </div>
    </GlassCard>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────

const EMPTY_FORM: CreateDeceptionPayload = { name: '', type: 'honeypot', location: '', description: '' };

export default function Deception() {
  if (!hasMinimumRole('C')) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <ShieldOff size={36} style={{ color: 'var(--critical)' }} />
        <div className="text-center">
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Access Denied</p>
          <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>Deception module requires Level C+ (Analyst).</p>
        </div>
      </div>
    );
  }

  const canDeploy = hasMinimumRole('B');
  const canContain = hasMinimumRole('C');

  const [filters, setFilters] = useState<DeceptionFilters>({ q: '', type: '', status: '', page: 1, pageSize: 10 });
  const [selected, setSelected] = useState<DeceptionAsset | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CreateDeceptionPayload>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [aiProfile, setAiProfile] = useState<string | null>(null);
  const [aiProfileLoading, setAiProfileLoading] = useState(false);
  const [defenseRecs, setDefenseRecs] = useState<string[]>([]);
  const [defenseLoading, setDefenseLoading] = useState(false);
  const [containedIPs, setContainedIPs] = useState<Set<string>>(new Set());
  const [disabledIds, setDisabledIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);
  const [rows, setRows] = useState<DeceptionAsset[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [allAssets, setAllAssets] = useState<DeceptionAsset[]>([]);
  const mockEnabled = mockConfig.isEnabled('deception');

  function setFilter<K extends keyof DeceptionFilters>(key: K, val: DeceptionFilters[K]) {
    setFilters(prev => ({ ...prev, [key]: val, page: key === 'page' ? (val as number) : 1 }));
  }

  const loadData = useCallback(async () => {
    try {
      const [filteredRes, allRes] = await Promise.all([
        deceptionService.list(filters),
        deceptionService.list({ pageSize: 100 }),
      ]);
      setRows(filteredRes.data || []);
      setPagination(filteredRes.pagination);
      setAllAssets(allRes.data || []);
    } catch {
      /* ignore */
    }
  }, [filters]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    const handler = () => { loadData(); };
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, [loadData]);

  const triggered = allAssets.filter(a => a.status === 'triggered').length;
  const active    = allAssets.filter(a => a.status === 'active').length;
  const totalTriggers = allAssets.reduce((n, a) => n + (a.triggers || []).length, 0);
  const hasFilters = !!(filters.type || filters.status || filters.q);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleDeploy() {
    if (!form.name.trim() || !form.location.trim()) { setFormError('Name and location are required.'); return; }
    const res = await deceptionService.deploy(form);
    if (res.ok) { setShowModal(false); setForm(EMPTY_FORM); setFormError(''); loadData(); }
    else setFormError(res.error ?? 'Failed to deploy.');
  }

  async function generateAiProfile() {
    if (!selected) return;
    if (!mockEnabled && !llmService.canGenerateLive()) {
      setAiProfile('No live AI context available.');
      return;
    }
    setAiProfileLoading(true);
    try {
      const result = await llmService.generate(
        `Deception trap "${selected.name}" (type: ${selected.type}) was triggered. Source IPs: ${selected.triggers.map(t => t.sourceIp).join(', ')}. Actions: ${selected.triggers.map(t => t.action).join(', ')}.\n\nProfile the attacker: IP reputation, TTPs, attribution, likely goal.`,
        'You are a threat intelligence AI. Profile the attacker concisely.',
        'deception'
      );
      setAiProfile(result);
    } catch {
      setAiProfile('No live AI context available.');
    } finally {
      setAiProfileLoading(false);
    }
  }

  async function handleContainAttacker() {
    if (!selected) return;
    const confirmed = await showConfirmDialog({
      title: 'Contain Attacker',
      message: `Block all IPs that triggered "${selected.name}" and isolate the affected segment?`,
      confirmLabel: 'Contain',
      variant: 'destructive',
    });
    if (!confirmed) return;
    const ips = selected.triggers.map(t => t.sourceIp);
    setContainedIPs(prev => new Set([...prev, ...ips]));
    const user = getCurrentUser();
    const role = getCurrentRole();
    auditService.emit({
      actorId: user?.id ?? 'unknown', actorRole: role ?? 'E',
      action: 'deception.attacker_contained', targetType: 'deception', targetId: selected.id,
      result: 'success', metadata: { ips: ips.join(','), trap: selected.name },
    });
    showToast(`Attacker contained. ${ips.length} IP(s) blocked.`);
  }

  function toggleTrap(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setDisabledIds(prev => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }

  async function generateDefenseRecs() {
    if (!mockEnabled && !llmService.canGenerateLive()) {
      setDefenseRecs([]);
      return;
    }
    setDefenseLoading(true);
    try {
      const result = await llmService.generate(
        'Generate 3 deception-based defence recommendations for a SOC team to protect against advanced threats.',
        'You are a deception security AI.',
        'deception'
      );
      const lines = result.split('\n').filter(l => l.trim()).slice(0, 3);
      setDefenseRecs(lines.length >= 3 ? lines : mockEnabled ? [
        '1. Deploy canary tokens in finance and HR file shares to detect insider threats.',
        '2. Place honeypot DNS entries for critical internal servers to detect lateral movement.',
        '3. Create decoy admin accounts to detect credential stuffing attacks.',
      ] : []);
    } catch {
      setDefenseRecs([]);
    } finally {
      setDefenseLoading(false);
    }
  }

  const COLUMNS: Column<DeceptionAsset>[] = [
    {
      key: 'name', header: 'Name',
      render: row => <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>{row.name}</span>,
    },
    {
      key: 'type', header: 'Type', width: '110px',
      render: row => (
        <span className="text-[10px] font-semibold" style={{ color: 'var(--text-secondary)' }}>{TYPE_LABELS[row.type]}</span>
      ),
    },
    {
      key: 'status', header: 'Status', width: '95px',
      render: row => (
        <div className="flex items-center gap-1.5">
          <span
            className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${row.status === 'triggered' ? 'animate-pulse' : ''}`}
            style={{ background: STATUS_COLOUR[row.status] }}
          />
          <span className="text-[10px] font-semibold" style={{ color: STATUS_COLOUR[row.status] }}>
            {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
          </span>
        </div>
      ),
    },
    {
      key: 'location', header: 'Location', width: '110px',
      render: row => <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>{row.location}</span>,
    },
    {
      key: 'triggers', header: 'Triggers', width: '70px',
      render: row => row.triggers.length > 0
        ? <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,43,43,0.15)', color: 'var(--critical)' }}>{row.triggers.length}</span>
        : <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>—</span>,
    },
    {
      key: 'deployedAt', header: 'Deployed', width: '80px',
      render: row => <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{relTs(row.deployedAt)}</span>,
    },
    {
      key: 'id', header: 'Toggle', width: '80px',
      render: row => (
        <button
          onClick={e => toggleTrap(row.id, e)}
          className="relative w-9 h-5 rounded-full transition-colors flex-shrink-0"
          style={{ background: disabledIds.has(row.id) ? 'rgba(255,255,255,0.1)' : 'var(--low)' }}>
          <span className="absolute top-0.5 w-4 h-4 rounded-full transition-all"
            style={{ background: '#fff', left: disabledIds.has(row.id) ? '2px' : 'calc(100% - 18px)', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }} />
        </button>
      ),
    },
  ];

  return (
    <div className="flex h-full gap-4" style={{ minHeight: 0 }}>
      <div className="flex-1 flex flex-col gap-4 min-w-0 overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Deception</h1>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {pagination.total} trap{pagination.total !== 1 ? 's' : ''}{hasFilters && ' (filtered)'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <GenerateReportButton pageTitle="Deception" />
            <MockToggle page="deception" />
            <div className="flex gap-3">
              {([ ['Triggered', triggered, 'var(--critical)'], ['Active', active, 'var(--low)'], ['Total Triggers', totalTriggers, 'var(--high)'] ] as [string, number, string][]).map(([label, n, colour]) => (
                <div key={label} className="text-center">
                  <p className="text-lg font-bold tabular-nums" style={{ color: colour }}>{n}</p>
                  <p className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{label}</p>
                </div>
              ))}
            </div>
            {canDeploy && (
              <button onClick={() => setShowModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold"
                style={{ background: 'linear-gradient(135deg, var(--accent), #a00)', color: '#fff', boxShadow: '0 0 16px var(--accent-glow)' }}>
                <Plus size={13} /> Deploy
              </button>
            )}
          </div>
        </div>

        {/* SVG Deception Map */}
        <DeceptionMap assets={allAssets} />

        {/* Filters */}
        <GlassCard className="p-3 flex flex-wrap items-center gap-2 flex-shrink-0">
          <div className="relative flex-1 min-w-40">
            <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
            <input type="text" placeholder="Search name, location…" value={filters.q ?? ''}
              onChange={e => setFilter('q', e.target.value)}
              className="w-full bg-white/5 border border-white/[0.06] rounded-lg pl-7 pr-3 py-1.5 text-xs outline-none"
              style={{ color: 'var(--text-primary)' }} />
          </div>
          <select value={filters.type ?? ''} onChange={e => setFilter('type', e.target.value as DeceptionType | '')}
            className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none" style={{ color: 'var(--text-secondary)' }}>
            {TYPE_OPTIONS.map(o => <option key={o.value} value={o.value} style={{ background: '#0b0f15' }}>{o.label}</option>)}
          </select>
          <select value={filters.status ?? ''} onChange={e => setFilter('status', e.target.value as DeceptionStatus | '')}
            className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none" style={{ color: 'var(--text-secondary)' }}>
            {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value} style={{ background: '#0b0f15' }}>{o.label}</option>)}
          </select>
          {hasFilters && (
            <button onClick={() => setFilters(prev => ({ ...prev, q: '', type: '', status: '', page: 1 }))}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
              <X size={10} /> Clear
            </button>
          )}
        </GlassCard>

        {/* Table */}
        <GlassCard className="flex-1 flex flex-col overflow-hidden">
          <DataTable columns={COLUMNS} rows={rows} getRowKey={a => a.id}
            onRowClick={a => setSelected(prev => prev?.id === a.id ? null : a)} selectedKey={selected?.id}
            emptyMessage="No deception assets match the current filters." />
        </GlassCard>

        {/* AI Defence Recommendations */}
        <GlassCard className="p-4 flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Target size={13} style={{ color: 'var(--accent)' }} />
              <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>AI Defence Recommendations</span>
            </div>
            <button onClick={generateDefenseRecs} disabled={defenseLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold disabled:opacity-50 hover:opacity-90"
              style={{ background: 'rgba(0,191,255,0.1)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
              <RefreshCw size={11} className={defenseLoading ? 'animate-spin' : ''} />
              {defenseRecs.length ? 'Regenerate' : 'Generate'}
            </button>
          </div>
          {defenseLoading && (
            <div className="space-y-2">{[0,1,2].map(i => <div key={i} className="h-8 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.05)' }} />)}</div>
          )}
          {!defenseLoading && defenseRecs.length === 0 && (
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{mockEnabled || llmService.canGenerateLive() ? 'Click Generate for AI defence recommendations.' : 'No live AI context available.'}</p>
          )}
          {!defenseLoading && defenseRecs.map((rec, i) => (
            <div key={i} className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg mb-2"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
              <p className="text-[11px] flex-1" style={{ color: 'var(--text-secondary)' }}>{rec}</p>
              <button className="text-[9px] font-semibold px-2 py-1 rounded flex-shrink-0"
                style={{ background: 'rgba(0,191,255,0.1)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
                Deploy
              </button>
            </div>
          ))}
        </GlassCard>
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="w-80 flex-shrink-0">
          <GlassCard className="p-5 h-full overflow-y-auto flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{selected.name}</p>
              <button aria-label="Close deception detail" onClick={() => setSelected(null)}
                className="p-1 rounded hover:bg-white/10 flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
                <X size={14} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Type',     value: TYPE_LABELS[selected.type] },
                { label: 'Status',   value: selected.status.charAt(0).toUpperCase() + selected.status.slice(1), colour: STATUS_COLOUR[selected.status] },
                { label: 'Location', value: selected.location },
                { label: 'Deployed', value: relTs(selected.deployedAt) },
              ].map(r => (
                <div key={r.label}>
                  <p className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{r.label}</p>
                  <p className="text-[11px] font-semibold mt-0.5" style={{ color: r.colour ?? 'var(--text-secondary)' }}>{r.value}</p>
                </div>
              ))}
            </div>

            <div>
              <p className="text-[9px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>Description</p>
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{selected.description}</p>
            </div>

            <div>
              <p className="text-[9px] uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
                Trigger History ({selected.triggers.length})
              </p>
              {selected.triggers.length === 0
                ? <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>No triggers recorded.</p>
                : (
                  <div className="space-y-2">
                    {[...selected.triggers].reverse().map(t => (
                      <div key={t.id} className="p-2.5 rounded-lg" style={{ background: 'rgba(255,43,43,0.06)', border: '1px solid rgba(255,43,43,0.15)' }}>
                        <div className="flex items-center gap-1.5 mb-1">
                          <Clock size={9} style={{ color: 'var(--text-muted)' }} />
                          <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>{relTs(t.timestamp)}</span>
                          <span className="font-mono text-[9px] ml-auto" style={{ color: 'var(--critical)' }}>{t.sourceIp}</span>
                        </div>
                        <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{t.action}</p>
                        {containedIPs.has(t.sourceIp) && (
                          <span className="text-[9px] font-bold" style={{ color: '#22c55e' }}>✓ IP BLOCKED</span>
                        )}
                      </div>
                    ))}
                  </div>
                )
              }
            </div>

            {/* AI Attacker Profiling */}
            <div className="rounded-lg p-3" style={{ background: 'rgba(0,191,255,0.04)', border: '1px solid rgba(0,191,255,0.12)' }}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles size={11} style={{ color: 'var(--accent)' }} />
                  <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>AI Attacker Profile</span>
                </div>
                <button onClick={generateAiProfile} disabled={aiProfileLoading}
                  className="flex items-center gap-1 px-2 py-1 rounded text-[9px] disabled:opacity-50 hover:bg-white/10"
                  style={{ color: 'var(--accent)' }}>
                  <RefreshCw size={9} className={aiProfileLoading ? 'animate-spin' : ''} />
                  Profile
                </button>
              </div>
              {aiProfileLoading && <div className="h-8 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.05)' }} />}
              {aiProfile && !aiProfileLoading && (
                <div className="space-y-1">
                  <p className="text-[10px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>{aiProfile}</p>
                </div>
              )}
              {!aiProfile && !aiProfileLoading && (
                <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{mockEnabled || llmService.canGenerateLive() ? 'Click Profile for AI attacker analysis.' : 'No live AI context available.'}</p>
              )}
            </div>

            {/* Contain Attacker button */}
            {canContain && selected.status === 'triggered' && (
              <button onClick={handleContainAttacker}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold hover:opacity-90"
                style={{ background: 'rgba(239,68,68,0.12)', color: 'var(--critical)', border: '1px solid rgba(239,68,68,0.25)' }}>
                <ShieldBan size={13} /> Contain Attacker
              </button>
            )}
          </GlassCard>
        </div>
      )}

      {/* Deploy modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
          <GlassCard className="w-96 p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Deploy Deception Asset</h2>
              <button onClick={() => { setShowModal(false); setForm(EMPTY_FORM); setFormError(''); }}
                className="p-1 rounded hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
                <X size={14} />
              </button>
            </div>

            {[
              { label: 'Name *', key: 'name' as const, placeholder: 'Canary — SSH Keys' },
              { label: 'Location *', key: 'location' as const, placeholder: 'srv-db-01 or 10.0.x.x' },
              { label: 'Description', key: 'description' as const, placeholder: 'What this trap detects…' },
            ].map(field => (
              <div key={field.key}>
                <label className="text-[10px] uppercase tracking-wider block mb-1" style={{ color: 'var(--text-muted)' }}>{field.label}</label>
                <input value={form[field.key]} onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                  placeholder={field.placeholder}
                  className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--accent)]/40"
                  style={{ color: 'var(--text-primary)' }} />
              </div>
            ))}

            <div>
              <label className="text-[10px] uppercase tracking-wider block mb-1" style={{ color: 'var(--text-muted)' }}>Type</label>
              <select value={form.type} onChange={e => setForm(prev => ({ ...prev, type: e.target.value as DeceptionType }))}
                className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs outline-none" style={{ color: 'var(--text-secondary)' }}>
                {(['honeypot', 'canary-token', 'honey-share'] as DeceptionType[]).map(t => (
                  <option key={t} value={t} style={{ background: '#0b0f15' }}>{TYPE_LABELS[t]}</option>
                ))}
              </select>
            </div>

            {formError && <p className="text-[11px]" style={{ color: 'var(--critical)' }}>{formError}</p>}

            <div className="flex gap-2 pt-1">
              <button onClick={() => { setShowModal(false); setForm(EMPTY_FORM); setFormError(''); }}
                className="flex-1 px-3 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)' }}>
                Cancel
              </button>
              <button onClick={handleDeploy} aria-label="Confirm deploy"
                className="flex-1 px-3 py-2 rounded-lg text-xs font-semibold"
                style={{ background: 'linear-gradient(135deg, var(--accent), #a00)', color: '#fff' }}>
                Deploy
              </button>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[11500] flex items-center gap-3 px-5 py-3 rounded-2xl glass-card"
            style={{ border: '1px solid rgba(239,68,68,0.3)', boxShadow: '0 0 20px rgba(239,68,68,0.12)' }}>
            <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

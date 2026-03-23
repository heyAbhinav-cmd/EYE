import { useState, useEffect, useCallback } from 'react';
import { Search, X } from 'lucide-react';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid,
} from 'recharts';
import GlassCard from '@/components/GlassCard';
import DataTable, { type Column } from '@/components/DataTable';
import MockToggle from '@/components/ui/MockToggle';
import { serverService } from '@/services/serverService';
import type { Server, ServerFilters, ServerStatus, ServerRole } from '@/types/server';

const STATUS_COLOUR: Record<ServerStatus, string> = {
  online:   'var(--low)',
  degraded: 'var(--medium)',
  offline:  'var(--critical)',
};

const ROLE_LABELS: Record<ServerRole, string> = {
  web: 'Web', database: 'Database', auth: 'Auth',
  monitoring: 'Monitoring', backup: 'Backup', workstation: 'Workstation',
};

const STATUS_OPTIONS: Array<{ value: ServerStatus | ''; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'online',   label: 'Online' },
  { value: 'degraded', label: 'Degraded' },
  { value: 'offline',  label: 'Offline' },
];

const ROLE_OPTIONS: Array<{ value: ServerRole | ''; label: string }> = [
  { value: '', label: 'All roles' },
  { value: 'web', label: 'Web' }, { value: 'database', label: 'Database' },
  { value: 'auth', label: 'Auth' }, { value: 'monitoring', label: 'Monitoring' },
  { value: 'backup', label: 'Backup' }, { value: 'workstation', label: 'Workstation' },
];

function metricColour(v: number): string {
  if (v >= 90) return 'var(--critical)';
  if (v >= 75) return 'var(--high)';
  if (v >= 60) return 'var(--medium)';
  return 'var(--low)';
}

function MetricBar({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="flex justify-between text-[9px] mb-1" style={{ color: 'var(--text-muted)' }}>
        <span>{label}</span>
        <span style={{ color: metricColour(value) }}>{value}%</span>
      </div>
      <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: metricColour(value) }} />
      </div>
    </div>
  );
}

function relTs(iso: string): string {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

// ─── Mock chart data ───────────────────────────────────────────────────────

function mkHour(h: number) {
  const d = new Date();
  d.setHours(d.getHours() - h);
  return `${d.getHours().toString().padStart(2, '0')}:00`;
}

const CPU_MEM_DATA = Array.from({ length: 13 }, (_, i) => {
  const h = 24 - i * 2;
  return {
    time: mkHour(h),
    'WEB-01': 45 + Math.round(Math.sin(i * 0.6) * 20 + Math.random() * 15),
    'DB-01':  70 + Math.round(Math.sin(i * 0.4 + 1) * 15 + Math.random() * 10),
    'AUTH-01': 30 + Math.round(Math.sin(i * 0.8 + 2) * 10 + Math.random() * 12),
  };
});

const NET_TRAFFIC_DATA = Array.from({ length: 13 }, (_, i) => {
  const h = 24 - i * 2;
  return {
    time: mkHour(h),
    Inbound:  Math.round(120 + Math.sin(i * 0.5) * 80 + Math.random() * 50),
    Outbound: Math.round(80 + Math.sin(i * 0.5 + 1) * 50 + Math.random() * 30),
  };
});

const UPTIME_DATA = [
  { server: 'WEB-01',   uptime: 99.97 },
  { server: 'WEB-02',   uptime: 98.12 },
  { server: 'DB-01',    uptime: 99.99 },
  { server: 'DB-02',    uptime: 95.40 },
  { server: 'AUTH-01',  uptime: 99.85 },
  { server: 'MON-01',   uptime: 87.30 },
];

function uptimeColour(v: number): string {
  if (v >= 99) return '#4da6ff';
  if (v >= 95) return '#ff6a00';
  return '#ff2b2b';
}

// Custom tooltip
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg px-3 py-2 text-xs space-y-1" style={{ background: 'rgba(11,15,21,0.96)', border: '1px solid rgba(255,255,255,0.08)' }}>
      <p className="text-[10px] mb-1" style={{ color: 'var(--text-muted)' }}>{label}</p>
      {payload.map((p: { name: string; value: number; color: string }) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
          <span style={{ color: 'var(--text-secondary)' }}>{p.name}:</span>
          <span className="font-bold" style={{ color: p.color }}>{p.value}{p.name === 'Uptime' ? '%' : p.name.includes('bound') ? ' Mbps' : '%'}</span>
        </div>
      ))}
    </div>
  );
}

const COLUMNS: Column<Server>[] = [
  {
    key: 'hostname', header: 'Hostname', sortable: true,
    render: row => <span className="font-mono text-[10px] font-semibold" style={{ color: 'var(--text-primary)' }}>{row.hostname}</span>,
  },
  {
    key: 'ip', header: 'IP', width: '110px',
    render: row => <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>{row.ip}</span>,
  },
  {
    key: 'role', header: 'Role', width: '100px',
    render: row => <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{ROLE_LABELS[row.role]}</span>,
  },
  {
    key: 'cpu', header: 'CPU', width: '60px', sortable: true,
    render: row => <span className="text-[10px] tabular-nums font-semibold" style={{ color: metricColour(row.cpu) }}>{row.cpu}%</span>,
  },
  {
    key: 'memory', header: 'Mem', width: '60px', sortable: true,
    render: row => <span className="text-[10px] tabular-nums font-semibold" style={{ color: metricColour(row.memory) }}>{row.memory}%</span>,
  },
  {
    key: 'disk', header: 'Disk', width: '60px', sortable: true,
    render: row => <span className="text-[10px] tabular-nums font-semibold" style={{ color: metricColour(row.disk) }}>{row.disk}%</span>,
  },
  {
    key: 'openAlerts', header: 'Alerts', width: '65px', sortable: true,
    render: row => row.openAlerts > 0
      ? <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,43,43,0.15)', color: 'var(--critical)' }}>{row.openAlerts}</span>
      : <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>—</span>,
  },
  {
    key: 'status', header: 'Status', width: '85px', sortable: true,
    render: row => (
      <div className="flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: STATUS_COLOUR[row.status] }} />
        <span className="text-[10px] font-semibold" style={{ color: STATUS_COLOUR[row.status] }}>
          {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
        </span>
      </div>
    ),
  },
  {
    key: 'lastSeen', header: 'Last Seen', width: '75px', sortable: true,
    render: row => <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{relTs(row.lastSeen)}</span>,
  },
];

export default function Servers() {
  const [filters, setFilters] = useState<ServerFilters>({ q: '', status: '', role: '', page: 1, pageSize: 12, sortBy: 'hostname', sortOrder: 'asc' });
  const [selected, setSelected] = useState<Server | null>(null);
  const [rows, setRows] = useState<Server[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pageSize: 12, totalPages: 1 });
  const [stats, setStats] = useState({ online: 0, degraded: 0, offline: 0 });

  function setFilter<K extends keyof ServerFilters>(key: K, val: ServerFilters[K]) {
    setFilters(prev => ({ ...prev, [key]: val, page: key === 'page' ? (val as number) : 1 }));
  }

  function handleSort(key: string) {
    setFilters(prev => ({
      ...prev, sortBy: key as ServerFilters['sortBy'],
      sortOrder: prev.sortBy === key && prev.sortOrder === 'desc' ? 'asc' : 'desc', page: 1,
    }));
  }

  const loadServers = useCallback(async () => {
    const [filtered, all] = await Promise.all([
      serverService.list(filters),
      serverService.list({ pageSize: 100 }),
    ]);
    setRows(filtered.data || []);
    setPagination(filtered.pagination);
    const allData = all.data || [];
    setStats({
      online:   allData.filter(s => s.status === 'online').length,
      degraded: allData.filter(s => s.status === 'degraded').length,
      offline:  allData.filter(s => s.status === 'offline').length,
    });
  }, [filters]);

  useEffect(() => { loadServers(); }, [loadServers]);

  useEffect(() => {
    const handler = () => { loadServers(); };
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, [loadServers]);

  const hasFilters = !!(filters.status || filters.role || filters.q);

  const glowStyle = (colour: string) => ({ filter: `drop-shadow(0 0 4px ${colour})` });

  return (
    <div className="flex h-full gap-4" style={{ minHeight: 0 }}>
      <div className="flex-1 flex flex-col gap-4 min-w-0 overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Servers</h1>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {pagination.total} asset{pagination.total !== 1 ? 's' : ''}{hasFilters && ' (filtered)'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <MockToggle page="servers" />
            {([['online', stats.online], ['degraded', stats.degraded], ['offline', stats.offline]] as const).map(([s, n]) => (
              <div key={s} className="text-center">
                <p className="text-lg font-bold tabular-nums" style={{ color: STATUS_COLOUR[s] }}>{n}</p>
                <p className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{s}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Filters */}
        <GlassCard className="p-3 flex flex-wrap items-center gap-2 flex-shrink-0">
          <div className="relative flex-1 min-w-40">
            <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text" placeholder="Search hostname, IP, tag…" value={filters.q ?? ''}
              onChange={e => setFilter('q', e.target.value)}
              className="w-full bg-white/5 border border-white/[0.06] rounded-lg pl-7 pr-3 py-1.5 text-xs outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
          <select value={filters.status ?? ''} onChange={e => setFilter('status', e.target.value as ServerStatus | '')}
            className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none" style={{ color: 'var(--text-secondary)' }}>
            {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value} style={{ background: '#0b0f15' }}>{o.label}</option>)}
          </select>
          <select value={filters.role ?? ''} onChange={e => setFilter('role', e.target.value as ServerRole | '')}
            className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none" style={{ color: 'var(--text-secondary)' }}>
            {ROLE_OPTIONS.map(o => <option key={o.value} value={o.value} style={{ background: '#0b0f15' }}>{o.label}</option>)}
          </select>
          {hasFilters && (
            <button onClick={() => setFilters(prev => ({ ...prev, q: '', status: '', role: '', page: 1 }))}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
              <X size={10} /> Clear
            </button>
          )}
        </GlassCard>

        {/* Table */}
        <GlassCard className="flex flex-col overflow-hidden">
          <DataTable columns={COLUMNS} rows={rows} getRowKey={s => s.id}
            onRowClick={setSelected} selectedKey={selected?.id}
            sortBy={filters.sortBy} sortOrder={filters.sortOrder} onSort={handleSort}
            emptyMessage="No servers match the current filters." />
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-2.5 border-t flex-shrink-0" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Page {pagination.page} of {pagination.totalPages}</span>
              <div className="flex gap-1">
                <button disabled={pagination.page <= 1} onClick={() => setFilter('page', pagination.page - 1)}
                  className="px-2 py-1 rounded text-[10px] hover:bg-white/10 disabled:opacity-30" style={{ color: 'var(--text-secondary)' }}>Prev</button>
                <button disabled={pagination.page >= pagination.totalPages} onClick={() => setFilter('page', pagination.page + 1)}
                  className="px-2 py-1 rounded text-[10px] hover:bg-white/10 disabled:opacity-30" style={{ color: 'var(--text-secondary)' }}>Next</button>
              </div>
            </div>
          )}
        </GlassCard>

        {/* ── GRAPH 1: CPU & Memory Usage ─────────────── */}
        <GlassCard className="p-5 flex flex-col gap-3 flex-shrink-0">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Server CPU &amp; Memory Usage — Last 24h
            </h2>
            <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>3 primary servers</p>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={CPU_MEM_DATA} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="time" tick={{ fill: 'var(--text-muted)', fontSize: 9 }} tickLine={false} axisLine={false} interval={2} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 9 }} tickLine={false} axisLine={false} domain={[0, 100]} unit="%" />
              <Tooltip content={<ChartTooltip />} />
              <Legend iconType="circle" iconSize={7} formatter={v => <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{v}</span>} />
              <Line type="monotone" dataKey="WEB-01" stroke="#ff2b2b" strokeWidth={2} dot={false} style={glowStyle('#ff2b2b')} />
              <Line type="monotone" dataKey="DB-01"  stroke="#ff6a00" strokeWidth={2} dot={false} style={glowStyle('#ff6a00')} />
              <Line type="monotone" dataKey="AUTH-01" stroke="#4da6ff" strokeWidth={2} dot={false} style={glowStyle('#4da6ff')} />
            </LineChart>
          </ResponsiveContainer>
        </GlassCard>

        {/* ── GRAPH 2: Network Traffic ─────────────────── */}
        <GlassCard className="p-5 flex flex-col gap-3 flex-shrink-0">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Network Traffic — Inbound vs Outbound
            </h2>
            <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Last 24h · Mbps</p>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={NET_TRAFFIC_DATA} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="inboundGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff2b2b" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#ff2b2b" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="outboundGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4da6ff" stopOpacity={0.2} />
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

        {/* ── GRAPH 3: Server Uptime ───────────────────── */}
        <GlassCard className="p-5 flex flex-col gap-3 flex-shrink-0">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Server Uptime — Last 30 Days
            </h2>
            <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Uptime % per server</p>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={UPTIME_DATA} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="server" tick={{ fill: 'var(--text-muted)', fontSize: 9 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 9 }} tickLine={false} axisLine={false} domain={[80, 100]} unit="%" />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="uptime" name="Uptime" radius={[4, 4, 0, 0]}>
                {UPTIME_DATA.map((entry, i) => (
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

      {/* Detail panel */}
      {selected && (
        <div className="w-72 flex-shrink-0">
          <GlassCard className="p-5 h-full overflow-y-auto flex flex-col gap-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{selected.hostname}</p>
                <p className="font-mono text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{selected.ip}</p>
              </div>
              <button aria-label="Close server detail" onClick={() => setSelected(null)} className="p-1 rounded hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
                <X size={14} />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ background: STATUS_COLOUR[selected.status] }} />
              <span className="text-xs font-semibold" style={{ color: STATUS_COLOUR[selected.status] }}>
                {selected.status.charAt(0).toUpperCase() + selected.status.slice(1)}
              </span>
              {selected.openAlerts > 0 && (
                <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,43,43,0.15)', color: 'var(--critical)' }}>
                  {selected.openAlerts} alert{selected.openAlerts !== 1 ? 's' : ''}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              {[
                { label: 'OS',         value: selected.os },
                { label: 'Role',       value: ROLE_LABELS[selected.role] },
                { label: 'Last Seen',  value: relTs(selected.lastSeen) },
              ].map(r => (
                <div key={r.label} className="flex justify-between">
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{r.label}</span>
                  <span className="text-[10px] font-semibold" style={{ color: 'var(--text-secondary)' }}>{r.value}</span>
                </div>
              ))}
            </div>

            <div className="space-y-3 pt-1">
              <MetricBar value={selected.cpu}    label="CPU" />
              <MetricBar value={selected.memory} label="Memory" />
              <MetricBar value={selected.disk}   label="Disk" />
            </div>

            {selected.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {selected.tags.map(t => (
                  <span key={t} className="text-[9px] px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.07)', color: 'var(--text-secondary)' }}>{t}</span>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      )}
    </div>
  );
}

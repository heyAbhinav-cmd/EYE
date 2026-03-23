import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X, Plus } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import DataTable, { type Column } from '@/components/DataTable';
import SeverityBadge from '@/components/SeverityBadge';
import IncidentDetail from '@/components/IncidentDetail';
import MockToggle from '@/components/ui/MockToggle';
import GenerateReportButton from '@/components/ui/GenerateReportButton';
import { incidentService } from '@/services/incidentService';
import { apiFetch } from '@/utils/mockConfig';
import { hasMinimumRole } from '@/services/authService';
import type { Incident, IncidentFilters, IncidentSeverity, IncidentStatus } from '@/types/incident';

// ─── Create Incident Modal ─────────────────────────────────────────────────

interface CreateIncidentModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (inc: Incident) => void;
  prefillAlertId?: string;
}

function CreateIncidentModal({ open, onClose, onCreated, prefillAlertId }: CreateIncidentModalProps) {
  const [title, setTitle]       = useState('');
  const [desc, setDesc]         = useState(prefillAlertId ? `Escalated from alert ${prefillAlertId}` : '');
  const [severity, setSeverity] = useState<IncidentSeverity>('medium');
  const [assignedTo, setAssignedTo] = useState('unassigned');
  const [priority, setPriority] = useState(false);
  const [error, setError]       = useState('');

  const users = incidentService.getUsers();

  async function handleSubmit() {
    if (!title.trim()) { setError('Title is required.'); return; }
    try {
      const newInc = await apiFetch<Incident>('incidents', '/api/v1/incidents', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          severity,
          description: desc.trim() || 'No description provided.',
          alertIds: prefillAlertId ? [prefillAlertId] : [],
          assignedTo: assignedTo === 'unassigned' ? null : assignedTo,
        }),
      });
      onCreated(newInc);
      setTitle(''); setDesc(''); setSeverity('medium'); setAssignedTo('unassigned'); setPriority(false); setError('');
      onClose();
    } catch {
      setError('Failed to create incident. Please try again.');
    }
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[8000] flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)' }}>
      <div className="glass-card rounded-xl p-6 w-[420px] space-y-4" style={{ border: '1px solid rgba(255,255,255,0.1)' }} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Create Incident</h2>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-white/10" style={{ color: 'var(--text-muted)' }}><X size={14} /></button>
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>Title *</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Incident title…"
            className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--accent)]/40"
            style={{ color: 'var(--text-primary)' }} />
        </div>
        <div>
          <label className="block text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>Description</label>
          <textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="Describe the incident…" rows={3}
            className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs outline-none resize-none focus:border-[var(--accent)]/40"
            style={{ color: 'var(--text-primary)' }} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>Severity</label>
            <select value={severity} onChange={e => setSeverity(e.target.value as IncidentSeverity)}
              className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs outline-none"
              style={{ color: 'var(--text-secondary)' }}>
              {(['critical','high','medium','low'] as IncidentSeverity[]).map(s => (
                <option key={s} value={s} style={{ background: '#0b0f15' }}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>Assigned To</label>
            <select value={assignedTo} onChange={e => setAssignedTo(e.target.value)}
              className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs outline-none"
              style={{ color: 'var(--text-secondary)' }}>
              {users.map(u => <option key={u.id} value={u.id} style={{ background: '#0b0f15' }}>{u.name}</option>)}
            </select>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>High Priority</span>
          <button onClick={() => setPriority(p => !p)}
            className="relative w-9 h-5 rounded-full transition-colors flex-shrink-0"
            style={{ background: priority ? 'var(--accent)' : 'rgba(255,255,255,0.15)' }}>
            <span className="absolute top-0.5 w-4 h-4 rounded-full transition-all"
              style={{ background: '#fff', left: priority ? 'calc(100% - 18px)' : '2px', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }} />
          </button>
        </div>
        {error && <p className="text-[11px]" style={{ color: 'var(--critical)' }}>{error}</p>}
        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="flex-1 px-3 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)' }}>Cancel</button>
          <button onClick={handleSubmit} className="flex-1 px-3 py-2 rounded-lg text-xs font-semibold"
            style={{ background: 'linear-gradient(135deg, var(--accent), #a00)', color: '#fff' }}>Create</button>
        </div>
      </div>
    </div>
  );
}

const SEVERITY_CHIPS: Array<{ label: string; value: IncidentSeverity | '' }> = [
  { label: 'All',      value: '' },
  { label: 'Critical', value: 'critical' },
  { label: 'High',     value: 'high' },
  { label: 'Medium',   value: 'medium' },
  { label: 'Low',      value: 'low' },
];

const SEVERITY_CHIP_COLOUR: Record<IncidentSeverity, string> = {
  critical: 'var(--critical)',
  high:     'var(--high)',
  medium:   'var(--medium)',
  low:      'var(--low)',
};

const STATUS_OPTIONS: Array<{ value: IncidentStatus | ''; label: string }> = [
  { value: '',             label: 'All statuses' },
  { value: 'open',         label: 'Open' },
  { value: 'investigating', label: 'Investigating' },
  { value: 'contained',    label: 'Contained' },
  { value: 'resolved',     label: 'Resolved' },
  { value: 'closed',       label: 'Closed' },
];

const STATUS_LABEL: Record<IncidentStatus, string> = {
  open:          'Open',
  investigating: 'Investigating',
  contained:     'Contained',
  resolved:      'Resolved',
  closed:        'Closed',
};

const STATUS_COLOUR: Record<IncidentStatus, string> = {
  open:          'var(--critical)',
  investigating: 'var(--high)',
  contained:     'var(--medium)',
  resolved:      'var(--low)',
  closed:        'var(--text-muted)',
};

function relTs(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

function buildColumns(navigate: (path: string) => void): Column<Incident>[] {
  return [
    {
      key: 'severity',
      header: 'Sev',
      width: '90px',
      render: row => <SeverityBadge severity={row.severity} />,
    },
    {
      key: 'id',
      header: 'ID',
      width: '80px',
      sortable: true,
      render: row => (
        <span
          className="font-mono text-[10px] cursor-pointer hover:underline"
          style={{ color: 'var(--accent)' }}
          onClick={e => { e.stopPropagation(); navigate(`/incidents/${row.id}`); }}
        >{row.id}</span>
      ),
    },
    {
      key: 'title',
      header: 'Title',
      render: row => (
        <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>{row.title}</span>
      ),
    },
    {
      key: 'alertCount',
      header: 'Alerts',
      width: '70px',
      sortable: true,
      render: row => (
        <span
          className="text-[10px] font-bold px-1.5 py-0.5 rounded"
          style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)' }}
        >
          {row.alertCount}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: '115px',
      sortable: true,
      render: row => (
        <span className="text-[10px] font-semibold" style={{ color: STATUS_COLOUR[row.status] }}>
          {STATUS_LABEL[row.status]}
        </span>
      ),
    },
    {
      key: 'assignedTo',
      header: 'Assigned To',
      width: '130px',
      render: row => (
        <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
          {incidentService.userName(row.assignedTo)}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      width: '90px',
      sortable: true,
      render: row => (
        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{relTs(row.createdAt)}</span>
      ),
    },
  ];
}

export default function Incidents() {
  const canCreate = hasMinimumRole('B');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(() => searchParams.get('create') === 'true');
  const [prefillAlertId] = useState(() => searchParams.get('alertId') ?? '');
  const [filters, setFilters] = useState<IncidentFilters>({
    severity:  '',
    status:    '',
    q:         '',
    page:      1,
    pageSize:  10,
    sortBy:    'createdAt',
    sortOrder: 'desc',
  });

  const [rows, setRows]             = useState<Incident[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState<string | null>(null);
  const [selected, setSelected]     = useState<Incident | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await incidentService.list(filters);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch {
      setError('Failed to load incidents.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const handler = () => { load(); };
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, [load]);

  function setFilter<K extends keyof IncidentFilters>(key: K, value: IncidentFilters[K]) {
    setFilters(prev => ({ ...prev, [key]: value, page: key === 'page' ? (value as number) : 1 }));
  }

  function handleSort(key: string) {
    setFilters(prev => ({
      ...prev,
      sortBy: key as IncidentFilters['sortBy'],
      sortOrder: prev.sortBy === key && prev.sortOrder === 'desc' ? 'asc' : 'desc',
      page: 1,
    }));
  }

  function handleRowClick(inc: Incident) {
    setSelected(inc);
    setDetailOpen(true);
  }

  function handleStatusChange(id: string, newStatus: IncidentStatus) {
    setRows(prev => prev.map(i => i.id === id ? { ...i, status: newStatus } : i));
    setSelected(prev => prev?.id === id ? { ...prev, status: newStatus } : prev);
  }

  function handleAssign(id: string, userId: string) {
    const assignedTo = userId === 'unassigned' ? undefined : userId;
    setRows(prev => prev.map(i => i.id === id ? { ...i, assignedTo } : i));
    setSelected(prev => prev?.id === id ? { ...prev, assignedTo } : prev);
  }

  function handleCreated(inc: Incident) {
    setRows(prev => [inc, ...prev]);
    setPagination(prev => ({ ...prev, total: prev.total + 1 }));
    setSelected(inc);
    setDetailOpen(true);
  }

  const hasFilters = !!(filters.severity || filters.status || filters.q);

  return (
    <>
    <div className="flex h-full gap-0" style={{ minHeight: 0 }}>
      {/* Main panel */}
      <div className="flex-1 flex flex-col gap-4 min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Incidents</h1>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {loading ? '—' : `${pagination.total} incident${pagination.total !== 1 ? 's' : ''}`}
              {hasFilters && ' (filtered)'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <GenerateReportButton pageTitle="Incidents" />
            <MockToggle page="incidents" />
            {canCreate && (
              <button
                onClick={() => setCreateOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all"
                style={{ background: 'linear-gradient(135deg, var(--accent), #a00)', color: '#fff', boxShadow: '0 0 16px var(--accent-glow)' }}
              >
                <Plus size={13} /> New Incident
              </button>
            )}
          </div>
        </div>

        {/* Filter bar */}
        <GlassCard className="p-3 flex flex-wrap items-center gap-2 flex-shrink-0">
          {/* Search */}
          <div className="relative flex-1 min-w-48">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search title or description…"
              value={filters.q}
              onChange={e => setFilter('q', e.target.value)}
              className="w-full bg-white/5 border border-white/[0.06] rounded-lg pl-7 pr-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]/40 transition-colors"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          {/* Severity chips */}
          <div className="flex items-center gap-1">
            {SEVERITY_CHIPS.map(chip => {
              const active = filters.severity === chip.value;
              const colour = chip.value ? SEVERITY_CHIP_COLOUR[chip.value] : 'var(--text-secondary)';
              return (
                <button
                  key={chip.value}
                  onClick={() => setFilter('severity', chip.value)}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-all"
                  style={{
                    background: active ? (chip.value ? `${colour}22` : 'rgba(255,255,255,0.1)') : 'rgba(255,255,255,0.04)',
                    color: active ? colour : 'var(--text-muted)',
                    border: `1px solid ${active ? colour + '44' : 'transparent'}`,
                  }}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Status filter */}
          <select
            value={filters.status ?? ''}
            onChange={e => setFilter('status', e.target.value as IncidentStatus | '')}
            className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
            style={{ color: 'var(--text-secondary)' }}
          >
            {STATUS_OPTIONS.map(o => (
              <option key={o.value} value={o.value} style={{ background: '#0b0f15' }}>{o.label}</option>
            ))}
          </select>

          {/* Clear */}
          {hasFilters && (
            <button
              onClick={() => setFilters(prev => ({ ...prev, severity: '', status: '', q: '', page: 1 }))}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] transition-colors hover:bg-white/10"
              style={{ color: 'var(--text-muted)' }}
            >
              <X size={10} /> Clear
            </button>
          )}
        </GlassCard>

        {/* Table */}
        <GlassCard className="flex-1 flex flex-col overflow-hidden">
          <DataTable
            columns={buildColumns(navigate)}
            rows={rows}
            getRowKey={i => i.id}
            onRowClick={handleRowClick}
            loading={loading}
            error={error}
            emptyMessage="No incidents match the current filters."
            sortBy={filters.sortBy as string}
            sortOrder={filters.sortOrder}
            onSort={handleSort}
            selectedKey={selected?.id}
          />

          {/* Pagination */}
          {!loading && !error && pagination.totalPages > 1 && (
            <div
              className="flex items-center justify-between px-4 py-2.5 border-t flex-shrink-0"
              style={{ borderColor: 'rgba(255,255,255,0.06)' }}
            >
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
              </span>
              <div className="flex items-center gap-1">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => setFilter('page', pagination.page - 1)}
                  className="px-2 py-1 rounded text-[10px] hover:bg-white/10 transition-colors disabled:opacity-30"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Prev
                </button>
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setFilter('page', pagination.page + 1)}
                  className="px-2 py-1 rounded text-[10px] hover:bg-white/10 transition-colors disabled:opacity-30"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Incident detail drawer */}
      <IncidentDetail
        incident={selected}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        onStatusChange={handleStatusChange}
        onAssign={handleAssign}
      />
    </div>


    <CreateIncidentModal
      open={createOpen}
      onClose={() => setCreateOpen(false)}
      onCreated={handleCreated}
      prefillAlertId={prefillAlertId}
    />
    </>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, X } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import DataTable, { type Column } from '@/components/DataTable';
import CaseDetail from '@/components/CaseDetail';
import CreateCaseModal from '@/components/CreateCaseModal';
import MockToggle from '@/components/ui/MockToggle';
import GenerateReportButton from '@/components/ui/GenerateReportButton';
import { caseService } from '@/services/caseService';
import { hasMinimumRole } from '@/services/authService';
import { apiFetch } from '@/utils/mockConfig';
import type { Case, CaseFilters, CaseStatus, CaseUpdate } from '@/types/case';
import type { Incident } from '@/types/incident';

const STATUS_OPTIONS: Array<{ value: CaseStatus | ''; label: string }> = [
  { value: '',              label: 'All statuses' },
  { value: 'open',          label: 'Open' },
  { value: 'in_progress',   label: 'In Progress' },
  { value: 'pending_review', label: 'Pending Review' },
  { value: 'closed',         label: 'Closed' },
];

const STATUS_COLOUR: Record<CaseStatus, string> = {
  open:           'var(--critical)',
  in_progress:    'var(--high)',
  pending_review: 'var(--medium)',
  closed:         'var(--text-muted)',
};

const STATUS_LABELS: Record<CaseStatus, string> = {
  open:           'Open',
  in_progress:    'In Progress',
  pending_review: 'Pending Review',
  closed:         'Closed',
};

const ANALYST_DISPLAY_NAMES: Record<string, string> = {
  'user-001': 'Abhinav Kadam',
  'user-002': 'Sarah Chen',
  'user-003': 'Marcus Rowe',
};

function relTs(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function buildCaseColumns(navigate: (path: string) => void): Column<Case>[] {
  return [
  {
    key: 'id',
    header: 'ID',
    width: '90px',
    sortable: true,
    render: row => (
      <span
        className="font-mono text-[10px] cursor-pointer hover:underline"
        style={{ color: 'var(--accent)' }}
        onClick={e => { e.stopPropagation(); navigate(`/cases/${row.id}`); }}
      >{row.id}</span>
    ),
  },
  {
    key: 'name',
    header: 'Name',
    render: row => <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>{row.name}</span>,
  },
  {
    key: 'status',
    header: 'Status',
    width: '120px',
    sortable: true,
    render: row => (
      <span className="text-[10px] font-semibold" style={{ color: STATUS_COLOUR[row.status] }}>
        {STATUS_LABELS[row.status]}
      </span>
    ),
  },
  {
    key: 'assignee',
    header: 'Assignee',
    width: '140px',
    render: row => <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{ANALYST_DISPLAY_NAMES[row.assignee] ?? row.assignee}</span>,
  },
  {
    key: 'incidentIds',
    header: 'Incidents',
    width: '80px',
    render: row => (
      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)' }}>
        {row.incidentIds.length}
      </span>
    ),
  },
  {
    key: 'updatedAt',
    header: 'Updated',
    width: '90px',
    sortable: true,
    render: row => <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{relTs(row.updatedAt)}</span>,
  },
  ];
}

export default function Cases() {
  const canCreate = hasMinimumRole('B');
  const navigate = useNavigate();

  const [filters, setFilters] = useState<CaseFilters>({
    status: '', q: '', page: 1, pageSize: 10, sortBy: 'updatedAt', sortOrder: 'desc',
  });
  const [rows, setRows]             = useState<Case[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState<string | null>(null);
  const [selected, setSelected]       = useState<Case | null>(null);
  const [detailOpen, setDetailOpen]   = useState(false);
  const [modalOpen, setModalOpen]     = useState(false);
  const [incidents, setIncidents]     = useState<Incident[]>([]);

  useEffect(() => {
    apiFetch<{ data: Incident[] }>('cases', '/api/v1/incidents?pageSize=200')
      .then(res => setIncidents(res.data || []))
      .catch(() => setIncidents([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await caseService.list(filters);
      setRows(res.data);
      setPagination(res.pagination);
    } catch {
      setRows([]);
      setError('Failed to load cases.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const handler = () => load();
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, [load]);

  function setFilter<K extends keyof CaseFilters>(key: K, value: CaseFilters[K]) {
    setFilters(prev => ({ ...prev, [key]: value, page: key === 'page' ? (value as number) : 1 }));
  }

  function handleSort(key: string) {
    setFilters(prev => ({
      ...prev,
      sortBy: key as CaseFilters['sortBy'],
      sortOrder: prev.sortBy === key && prev.sortOrder === 'desc' ? 'asc' : 'desc',
      page: 1,
    }));
  }

  function handleRowClick(c: Case) { setSelected(c); setDetailOpen(true); }

  function handleCreated(c: Case) {
    setRows(prev => [c, ...prev]);
    setPagination(prev => ({ ...prev, total: prev.total + 1 }));
    setSelected(c);
    setDetailOpen(true);
  }

  function handleStatusChange(id: string, status: CaseStatus) {
    setRows(prev => prev.map(c => c.id === id ? { ...c, status } : c));
    setSelected(prev => prev?.id === id ? { ...prev, status } : prev);
  }

  function handleUpdateAdded(id: string, update: CaseUpdate) {
    setRows(prev => prev.map(c => c.id === id
      ? { ...c, updates: [...c.updates, update], updatedAt: update.timestamp }
      : c
    ));
    setSelected(prev => prev?.id === id
      ? { ...prev, updates: [...prev.updates, update], updatedAt: update.timestamp }
      : prev
    );
  }

  const hasFilters = !!(filters.status || filters.q);

  return (
    <>
      <div className="flex h-full gap-0" style={{ minHeight: 0 }}>
        {/* Main */}
        <div className="flex-1 flex flex-col gap-4 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between flex-shrink-0">
            <div>
              <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Cases</h1>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {loading ? '—' : `${pagination.total} case${pagination.total !== 1 ? 's' : ''}`}
                {hasFilters && ' (filtered)'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <GenerateReportButton pageTitle="Cases" />
              <MockToggle page="cases" />
              {canCreate && (
                <button
                  onClick={() => setModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all"
                  style={{ background: 'linear-gradient(135deg, var(--accent), #a00)', color: '#fff', boxShadow: '0 0 16px var(--accent-glow)' }}
                >
                  <Plus size={13} /> New Case
                </button>
              )}
            </div>
          </div>

          {/* Filters */}
          <GlassCard className="p-3 flex flex-wrap items-center gap-2 flex-shrink-0">
            <div className="relative flex-1 min-w-48">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Search cases…"
                value={filters.q}
                onChange={e => setFilter('q', e.target.value)}
                className="w-full bg-white/5 border border-white/[0.06] rounded-lg pl-7 pr-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]/40 transition-colors"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
            <select
              value={filters.status ?? ''}
              onChange={e => setFilter('status', e.target.value as CaseStatus | '')}
              className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
              style={{ color: 'var(--text-secondary)' }}
            >
              {STATUS_OPTIONS.map(o => (
                <option key={o.value} value={o.value} style={{ background: '#0b0f15' }}>{o.label}</option>
              ))}
            </select>
            {hasFilters && (
              <button
                onClick={() => setFilters(prev => ({ ...prev, status: '', q: '', page: 1 }))}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] hover:bg-white/10"
                style={{ color: 'var(--text-muted)' }}
              >
                <X size={10} /> Clear
              </button>
            )}
          </GlassCard>

          {/* Table */}
          <GlassCard className="flex-1 flex flex-col overflow-hidden">
            <DataTable
              columns={buildCaseColumns(navigate)}
              rows={rows}
              getRowKey={c => c.id}
              onRowClick={handleRowClick}
              loading={loading}
              error={error}
              emptyMessage="No cases match the current filters."
              sortBy={filters.sortBy as string}
              sortOrder={filters.sortOrder}
              onSort={handleSort}
              selectedKey={selected?.id}
            />
            {!loading && !error && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-2.5 border-t flex-shrink-0" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
                </span>
                <div className="flex gap-1">
                  <button disabled={pagination.page <= 1} onClick={() => setFilter('page', pagination.page - 1)}
                    className="px-2 py-1 rounded text-[10px] hover:bg-white/10 disabled:opacity-30" style={{ color: 'var(--text-secondary)' }}>
                    Prev
                  </button>
                  <button disabled={pagination.page >= pagination.totalPages} onClick={() => setFilter('page', pagination.page + 1)}
                    className="px-2 py-1 rounded text-[10px] hover:bg-white/10 disabled:opacity-30" style={{ color: 'var(--text-secondary)' }}>
                    Next
                  </button>
                </div>
              </div>
            )}
          </GlassCard>
        </div>

        {/* Detail drawer */}
        <CaseDetail
          case_={selected}
          open={detailOpen}
          onClose={() => setDetailOpen(false)}
          onStatusChange={handleStatusChange}
          onUpdateAdded={handleUpdateAdded}
        />
      </div>

      {/* Create modal */}
      <CreateCaseModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={handleCreated}
        availableIncidents={incidents.map(i => ({ id: i.id, title: i.title }))}
      />
    </>
  );
}

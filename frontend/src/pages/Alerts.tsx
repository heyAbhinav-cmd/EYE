import { useState, useEffect, useCallback } from 'react';
import { Search, ChevronLeft, ChevronRight, X, Plus, CheckCircle2, Square, CheckSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from '@/components/GlassCard';
import DataTable, { type Column } from '@/components/DataTable';
import SeverityBadge from '@/components/SeverityBadge';
import AlertDetail from '@/components/AlertDetail';
import CreateAlertModal from '@/components/modals/CreateAlertModal';
import MockToggle from '@/components/ui/MockToggle';
import GenerateReportButton from '@/components/ui/GenerateReportButton';
import { alertService } from '@/services/alertService';
import { auditService } from '@/services/auditService';
import { getCurrentUser, getCurrentRole, hasMinimumRole } from '@/services/authService';
import { orgConfigService } from '@/services/orgConfigService';
import { apiFetch, mockConfig } from '@/utils/mockConfig';
import type { Alert, AlertFilters, AlertSeverity, AlertStatus } from '@/types/alert';

const SEVERITY_CHIPS: Array<{ label: string; value: AlertSeverity | '' }> = [
  { label: 'All',      value: '' },
  { label: 'Critical', value: 'critical' },
  { label: 'High',     value: 'high' },
  { label: 'Medium',   value: 'medium' },
  { label: 'Low',      value: 'low' },
  { label: 'Info',     value: 'info' },
];

const SEVERITY_CHIP_COLOUR: Record<AlertSeverity, string> = {
  critical: 'var(--critical)',
  high:     'var(--high)',
  medium:   'var(--medium)',
  low:      'var(--low)',
  info:     'var(--info)',
};

const STATUS_LABELS: Record<AlertStatus, string> = {
  new:           'New',
  triaged:       'Triaged',
  escalated:     'Escalated',
  resolved:      'Resolved',
  false_positive: 'False Positive',
};

function relTs(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

// ─── Deception Section ─────────────────────────────────────────────────────

interface DeceptionSummary {
  activeTraps: number;
  triggeredToday: number;
  attackerSessions: number;
  recentTraps: Array<{ trap: string; type: string; ip: string; time: string }>;
}

function DeceptionSection() {
  const [summary, setSummary] = useState<DeceptionSummary | null>(null);

  useEffect(() => {
    function load() {
      apiFetch<DeceptionSummary>('alerts', '/api/v1/deception/summary')
        .then(setSummary)
        .catch(() => setSummary(null));
    }
    load();
    const handler = () => load();
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, []);

  const isLive = !mockConfig.isEnabled('alerts');
  const traps = summary?.recentTraps ?? [];

  return (
    <GlassCard className="p-4 flex-shrink-0">
      <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>
        Deception Activity
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 14 }}>
        {[
          { label: 'Active Traps',      value: summary?.activeTraps      ?? '—' },
          { label: 'Triggered Today',   value: summary?.triggeredToday   ?? '—' },
          { label: 'Attacker Sessions', value: summary?.attackerSessions ?? '—' },
        ].map(card => (
          <div key={card.label} style={{
            padding: '10px 14px', borderRadius: 8,
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}>
            <p style={{ fontSize: 9, color: 'var(--text-muted)', marginBottom: 2 }}>{card.label}</p>
            <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{card.value}</p>
          </div>
        ))}
      </div>
      {traps.length === 0 && isLive ? (
        <p style={{ fontSize: 11, color: 'var(--text-muted)', padding: '8px 0' }}>No live deception data. Enable Mock mode for demo data.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
          <thead>
            <tr>
              {['Trap Name', 'Type', 'Triggered By', 'Time'].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '4px 8px', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {traps.length === 0 && (
              <tr><td colSpan={4} style={{ padding: '8px', color: 'var(--text-muted)', fontSize: 11 }}>No recent trap triggers.</td></tr>
            )}
            {traps.map((row, i) => (
              <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <td style={{ padding: '6px 8px', color: 'var(--text-primary)', fontWeight: 600 }}>{row.trap}</td>
                <td style={{ padding: '6px 8px', color: 'var(--text-secondary)' }}>{row.type}</td>
                <td style={{ padding: '6px 8px', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{row.ip}</td>
                <td style={{ padding: '6px 8px', color: 'var(--text-muted)' }}>{row.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </GlassCard>
  );
}

const BULK_BTN: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, padding: '5px 12px', borderRadius: 6,
  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
  color: 'var(--text-secondary)', cursor: 'pointer',
};

// ─── Main Component ────────────────────────────────────────────────────────

export default function Alerts() {
  const [orgConfig] = useState(orgConfigService.get());
  const [filters, setFilters] = useState<AlertFilters>({
    severity: '',
    status: '',
    source: '',
    q: '',
    page: 1,
    pageSize: 10,
    sortBy: 'timestamp',
    sortOrder: 'desc',
  });

  const [rows, setRows]             = useState<Alert[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState<string | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [sources, setSources]       = useState<string[]>([]);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [localAlerts, setLocalAlerts] = useState<Alert[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { alertService.getSources().then(setSources).catch(() => {}); }, []);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await alertService.list(filters);
      setRows(result.data);
      setPagination(result.pagination);
    } catch {
      setError('Failed to load alerts.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetch(); }, [fetch]);

  useEffect(() => {
    const handler = () => { fetch(); };
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, [fetch]);

  function setFilter<K extends keyof AlertFilters>(key: K, value: AlertFilters[K]) {
    setFilters(prev => ({ ...prev, [key]: value, page: key === 'page' ? (value as number) : 1 }));
  }

  function handleSort(key: string) {
    setFilters(prev => ({
      ...prev,
      sortBy: key as keyof Alert,
      sortOrder: prev.sortBy === key && prev.sortOrder === 'desc' ? 'asc' : 'desc',
      page: 1,
    }));
  }

  function handleRowClick(alert: Alert) {
    setSelectedAlert(alert);
    setDetailOpen(true);
  }

  function toggleSelectAlert(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function handleBulkAction(action: string) {
    const actor = getCurrentUser();
    const role  = getCurrentRole();
    selectedIds.forEach(id => {
      if (action === 'resolve') {
        alertService.updateStatus(id, 'resolved').then(res => {
          if (res.ok) setRows(prev => prev.map(a => a.id === id ? { ...a, status: 'resolved' } : a));
        }).catch(() => {});
      }
      auditService.emit({
        action: `alert.bulk_${action}`,
        targetId: id,
        targetType: 'alert',
        actorId: actor?.id ?? 'unknown',
        actorRole: role ?? 'E',
        result: 'success',
        metadata: { bulkCount: selectedIds.size },
      });
    });
    setToast(`${action} applied to ${selectedIds.size} alert${selectedIds.size !== 1 ? 's' : ''}.`);
    setTimeout(() => setToast(null), 3000);
    setSelectedIds(new Set());
  }

  function handleStatusChange(id: string, newStatus: AlertStatus) {
    setRows(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
    setLocalAlerts(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
    if (selectedAlert?.id === id) {
      setSelectedAlert(prev => prev ? { ...prev, status: newStatus } : prev);
    }
  }

  function handleCreateAlert(alertId: string) {
    // alertService.createAlert() already called inside CreateAlertModal
    // Re-fetch from service to pick it up in the list
    alertService.list({ page: 1, pageSize: 9999 }).then(result => {
      const freshAlert = result.data.find(a => a.id === alertId);
      if (freshAlert) {
        setLocalAlerts(prev => [freshAlert, ...prev.filter(a => a.id !== alertId)]);
      }
    }).catch(() => {});
    setCreateModalOpen(false);
    setToast(`Alert ${alertId} created.`);
    setTimeout(() => setToast(null), 4000);
  }

  const hasFilters = !!(filters.severity || filters.status || filters.source || filters.q);

  // Merge local alerts at top
  const allLocalMatch = localAlerts.filter(a => {
    if (filters.severity && a.severity !== filters.severity) return false;
    if (filters.status && a.status !== filters.status) return false;
    if (filters.source && a.source !== filters.source) return false;
    if (filters.q) {
      const lq = filters.q.toLowerCase();
      return a.title.toLowerCase().includes(lq) || a.asset.toLowerCase().includes(lq);
    }
    return true;
  });

  const displayRows = [...allLocalMatch, ...rows];

  const COLUMNS: Column<Alert>[] = [
    {
      key: 'id' as keyof Alert,
      header: '',
      width: '36px',
      render: row => (
        <span onClick={e => toggleSelectAlert(row.id, e)} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
          {selectedIds.has(row.id)
            ? <CheckSquare size={13} style={{ color: 'var(--accent)' }} />
            : <Square size={13} style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
          }
        </span>
      ),
    },
    {
      key: 'severity',
      header: 'Sev',
      width: '90px',
      render: row => (
        <div className="flex items-center gap-1.5">
          <SeverityBadge severity={row.severity} />
          {localAlerts.some(a => a.id === row.id) && (
            <span className="text-[8px] font-bold px-1 rounded" style={{ background: 'rgba(34,197,94,0.2)', color: '#22C55E' }}>NEW</span>
          )}
        </div>
      ),
    },
    {
      key: 'id',
      header: 'ID',
      width: '80px',
      sortable: true,
      render: row => (
        <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>{row.id}</span>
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
      key: 'source',
      header: 'Source',
      width: '90px',
      sortable: true,
      render: row => (
        <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{row.source}</span>
      ),
    },
    {
      key: 'asset',
      header: 'Asset',
      width: '160px',
      sortable: true,
      render: row => (
        <span className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>{row.asset}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: '110px',
      sortable: true,
      render: row => (
        <span
          className="text-[10px] font-medium px-1.5 py-0.5 rounded"
          style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
        >
          {STATUS_LABELS[row.status]}
        </span>
      ),
    },
    {
      key: 'confidence',
      header: 'Conf',
      width: '60px',
      sortable: true,
      render: row => (
        <span
          className="text-[10px] font-mono"
          style={{
            color: row.confidence >= 85
              ? 'var(--critical)'
              : row.confidence >= 65 ? 'var(--medium)' : 'var(--low)',
          }}
        >
          {row.confidence}%
        </span>
      ),
    },
    {
      key: 'timestamp',
      header: 'Time',
      width: '80px',
      sortable: true,
      render: row => (
        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{relTs(row.timestamp)}</span>
      ),
    },
  ];

  return (
    <div className="flex h-full gap-0" style={{ minHeight: 0 }}>
      {/* Main panel */}
      <div className="flex-1 flex flex-col gap-4 min-w-0">
        {/* Page header */}
        <div className="flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Alerts</h1>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {loading ? '—' : `${pagination.total + allLocalMatch.length} alert${pagination.total + allLocalMatch.length !== 1 ? 's' : ''}`}
              {hasFilters && ' (filtered)'}
              {' · '}Monitoring: {orgConfig.primaryDomain}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <GenerateReportButton pageTitle="Alerts" />
            <MockToggle page="alerts" />
            <button
              onClick={() => setCreateModalOpen(true)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold hover:opacity-90 transition-all"
              style={{ background: 'rgba(255,43,43,0.15)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.25)' }}
            >
              <Plus size={13} />
              Create Alert
            </button>
          </div>
        </div>

        {/* Deception Section */}
        <DeceptionSection />

        {/* Filter bar */}
        <GlassCard className="p-3 flex flex-wrap items-center gap-2 flex-shrink-0">
          <div className="relative flex-1 min-w-48">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search title, description, asset…"
              value={filters.q}
              onChange={e => setFilter('q', e.target.value)}
              className="w-full bg-white/5 border border-white/[0.06] rounded-lg pl-7 pr-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]/40 transition-colors"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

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

          <select
            value={filters.status ?? ''}
            onChange={e => setFilter('status', e.target.value as AlertStatus | '')}
            className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
            style={{ color: 'var(--text-secondary)' }}
          >
            <option value="" style={{ background: '#0b0f15' }}>All statuses</option>
            {Object.entries(STATUS_LABELS).map(([v, l]) => (
              <option key={v} value={v} style={{ background: '#0b0f15' }}>{l}</option>
            ))}
          </select>

          <select
            value={filters.source ?? ''}
            onChange={e => setFilter('source', e.target.value)}
            className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
            style={{ color: 'var(--text-secondary)' }}
          >
            <option value="" style={{ background: '#0b0f15' }}>All sources</option>
            {sources.map(s => (
              <option key={s} value={s} style={{ background: '#0b0f15' }}>{s}</option>
            ))}
          </select>

          {hasFilters && (
            <button
              onClick={() => setFilters(prev => ({ ...prev, severity: '', status: '', source: '', q: '', page: 1 }))}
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
            columns={COLUMNS}
            rows={displayRows}
            getRowKey={a => a.id}
            onRowClick={handleRowClick}
            loading={loading}
            error={error}
            emptyMessage="No alerts match the current filters."
            sortBy={filters.sortBy as string}
            sortOrder={filters.sortOrder}
            onSort={handleSort}
            selectedKey={selectedAlert?.id}
          />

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
                  className="p-1.5 rounded hover:bg-white/10 transition-colors disabled:opacity-30"
                >
                  <ChevronLeft size={13} style={{ color: 'var(--text-secondary)' }} />
                </button>
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setFilter('page', pagination.page + 1)}
                  className="p-1.5 rounded hover:bg-white/10 transition-colors disabled:opacity-30"
                >
                  <ChevronRight size={13} style={{ color: 'var(--text-secondary)' }} />
                </button>
              </div>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Bulk Action Bar */}
      <AnimatePresence>
        {selectedIds.size >= 2 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            style={{
              position: 'fixed', bottom: 80, left: '50%', transform: 'translateX(-50%)',
              zIndex: 100, display: 'flex', alignItems: 'center', gap: 8,
              background: 'rgba(10,14,20,0.96)', border: '1px solid rgba(0,191,255,0.3)',
              borderRadius: 12, padding: '10px 18px', boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
              backdropFilter: 'blur(16px)',
            }}
          >
            <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 700, marginRight: 8 }}>
              {selectedIds.size} selected
            </span>
            {hasMinimumRole('D') && (
              <button onClick={() => handleBulkAction('resolve')} style={BULK_BTN}>Mark Resolved</button>
            )}
            {hasMinimumRole('C') && (
              <button onClick={() => handleBulkAction('escalate')} style={{ ...BULK_BTN, color: 'var(--high)', borderColor: 'rgba(249,115,22,0.4)' }}>Escalate All</button>
            )}
            <button onClick={() => handleBulkAction('assign')} style={BULK_BTN}>Assign to Me</button>
            <button onClick={() => handleBulkAction('export')} style={BULK_BTN}>Export</button>
            <button onClick={() => setSelectedIds(new Set())} style={{ ...BULK_BTN, color: 'var(--text-muted)' }}>✕ Cancel</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Alert detail drawer */}
      <AlertDetail
        alert={selectedAlert}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        onStatusChange={handleStatusChange}
      />

      {/* Create Alert Modal */}
      <AnimatePresence>
        {createModalOpen && (
          <CreateAlertModal onCreated={handleCreateAlert} onClose={() => setCreateModalOpen(false)} />
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl glass-card"
            style={{ border: '1px solid rgba(34,197,94,0.3)', boxShadow: '0 0 20px rgba(34,197,94,0.12)' }}
          >
            <CheckCircle2 size={16} style={{ color: '#22C55E', flexShrink: 0 }} />
            <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{toast}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

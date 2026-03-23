import { useState, useEffect, useCallback } from 'react';
import { Search, X, ShieldOff, Download, List, Clock, Brain, AlertTriangle, Flag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from '@/components/GlassCard';
import MockToggle from '@/components/ui/MockToggle';
import GenerateReportButton from '@/components/ui/GenerateReportButton';
import DataTable, { type Column } from '@/components/DataTable';
import AuditDetailPanel from '@/components/AuditDetailPanel';
import { auditService, type AuditLog, type AuditFilters } from '@/services/auditService';
import { hasMinimumRole } from '@/services/authService';
import { llmService } from '@/services/llmService';
import { mockConfig } from '@/utils/mockConfig';

const RESULT_COLOUR: Record<string, string> = {
  success: 'var(--low)',
  denied:  'var(--critical)',
  error:   'var(--high)',
};

const ACTION_OPTIONS = [
  '', 'auth.login', 'auth.logout',
  'alert.status_change', 'alert.bulk_resolve', 'alert.bulk_escalate',
  'incident.created', 'incident.status_changed', 'incident.status_change', 'incident.assign',
  'incident.assigned', 'incident.closed', 'incident.note_added', 'incident.updated',
  'case.create', 'case.update', 'case.status_change',
  'case.opened', 'case.evidence_added', 'case.closed', 'case.note_added',
  'asset.added', 'asset.isolated', 'asset.risk_changed', 'asset.linked_to_incident',
  'warroom.started', 'warroom.ended',
  'report.generated', 'report.sent',
  'malwarelab.escalate_to_incident', 'malwarelab.confirm_threat', 'malwarelab.mark_false_positive',
] as const;

const ACTOR_OPTIONS = [
  { value: '',         label: 'All actors' },
  { value: 'user-001', label: 'user-001 (Abhinav Kadam)' },
  { value: 'user-002', label: 'user-002 (Sarah Chen)' },
  { value: 'user-003', label: 'user-003 (Marcus Rowe)' },
];

const RESULT_OPTIONS = [
  { value: '',        label: 'All results' },
  { value: 'success', label: 'Success' },
  { value: 'denied',  label: 'Denied' },
  { value: 'error',   label: 'Error' },
];

// ─── Main Component ────────────────────────────────────────────────────────

type ResultFilter = '' | 'success' | 'denied' | 'error';

function buildColumns(flaggedIds: Set<string>): Column<AuditLog>[] {
  return [
    {
      key: 'timestamp',
      header: 'Timestamp',
      width: '160px',
      render: row => (
        <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
          {new Date(row.timestamp).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'medium' })}
        </span>
      ),
    },
    {
      key: 'actorId',
      header: 'Actor',
      width: '90px',
      render: row => <span className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>{row.actorId}</span>,
    },
    {
      key: 'actorRole',
      header: 'Role',
      width: '52px',
      render: row => (
        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)' }}>
          {row.actorRole}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      width: '200px',
      render: row => <span className="font-mono text-[10px]" style={{ color: 'var(--text-primary)' }}>{row.action}</span>,
    },
    {
      key: 'targetType',
      header: 'Target',
      width: '130px',
      render: row => (
        <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
          {row.targetType} / <span className="font-mono">{row.targetId}</span>
        </span>
      ),
    },
    {
      key: 'result',
      header: 'Result',
      width: '70px',
      render: row => (
        <span className="text-[10px] font-semibold" style={{ color: RESULT_COLOUR[row.result] }}>
          {row.result}
        </span>
      ),
    },
    {
      key: 'flag',
      header: '',
      width: '32px',
      render: row => flaggedIds.has(row.id) ? (
        <Flag size={11} style={{ color: '#fbbf24' }} />
      ) : null,
    },
  ];
}

export default function AuditLogs() {
  if (!hasMinimumRole('A')) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <ShieldOff size={36} style={{ color: 'var(--critical)' }} />
        <div className="text-center">
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Access Denied</p>
          <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>Audit Logs are restricted to Level A (SOC Lead) only.</p>
        </div>
      </div>
    );
  }

  const [actorId, setActorId]   = useState('');
  const [action,  setAction]    = useState('');
  const [result,  setResult]    = useState<ResultFilter>('');
  const [page,    setPage]      = useState(1);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'timeline'>('table');
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
  const [aiAnomaly, setAiAnomaly] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [rows, setRows] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [tableLoading, setTableLoading] = useState(true);
  const PAGE_SIZE = 20;

  const filters: AuditFilters = {
    page, pageSize: PAGE_SIZE,
    actorId: actorId || undefined,
    action:  action  || undefined,
    result:  (result as AuditFilters['result']) || undefined,
  };

  const loadAuditLogs = useCallback(async () => {
    setTableLoading(true);
    try {
      const res = await auditService.list(filters);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch {
      setRows([]);
    } finally {
      setTableLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, actorId, action, result]);

  useEffect(() => { loadAuditLogs(); }, [loadAuditLogs]);

  useEffect(() => {
    const handler = () => { loadAuditLogs(); };
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, [loadAuditLogs]);

  const hasFilters = !!(actorId || action || result);

  const COLUMNS = buildColumns(flaggedIds);

  function clearFilters() {
    setActorId('');
    setAction('');
    setResult('');
    setPage(1);
  }

  async function exportAllCSV() {
    try {
      const res = await auditService.list({ pageSize: 9999 });
      const allRows = res.data;
      const header = 'id,timestamp,actorId,actorRole,action,targetType,targetId,result';
      const csvRows = allRows.map(r =>
        [r.id, r.timestamp, r.actorId, r.actorRole, r.action, r.targetType, r.targetId, r.result].join(',')
      );
      const csv = [header, ...csvRows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'eye-audit-logs.csv'; a.click();
      URL.revokeObjectURL(url);
    } catch {
      /* ignore export errors */
    }
  }

  async function runAiAnomalyDetection() {
    if (!mockConfig.isEnabled('audit') && !llmService.canGenerateLive()) {
      setAiAnomaly('No live AI context available.');
      return;
    }
    setAiLoading(true);
    try {
      const deniedCount = rows.filter(r => r.result === 'denied').length;
      const errorCount = rows.filter(r => r.result === 'error').length;
      const prompt = `Analyse audit log anomalies: ${rows.length} entries, ${deniedCount} denied, ${errorCount} errors. Actions: ${[...new Set(rows.map(r => r.action))].join(', ')}. Identify: suspicious patterns, anomalous actors, privilege escalation attempts, time-based anomalies.`;
      const result2 = await llmService.generate(prompt, 'You are a SOC anomaly detection AI. Provide a concise anomaly analysis with specific findings and risk indicators.', 'audit');
      setAiAnomaly(result2);
    } catch {
      setAiAnomaly('No live AI context available.');
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="flex h-full gap-4" style={{ minHeight: 0 }}>
      {/* Main content */}
      <div className="flex-1 flex flex-col gap-4 min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Audit Logs</h1>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {pagination.total} entr{pagination.total !== 1 ? 'ies' : 'y'}{hasFilters && ' (filtered)'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <GenerateReportButton pageTitle="Audit Logs" />
            <MockToggle page="audit" />
            <button
              onClick={exportAllCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold hover:opacity-90 transition-opacity"
              style={{ background: 'rgba(77,166,255,0.12)', color: 'var(--low)', border: '1px solid rgba(77,166,255,0.25)' }}
            >
              <Download size={11} /> Export All CSV
            </button>
            <span
              className="text-[10px] font-semibold px-2 py-1 rounded"
              style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)' }}
            >
              READ-ONLY · LEVEL A
            </span>
          </div>
        </div>

        {/* AI Anomaly Banner */}
        <GlassCard className="p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain size={13} style={{ color: '#a855f7' }} />
              <span className="text-xs font-semibold" style={{ color: '#a855f7' }}>AI Anomaly Detection</span>
            </div>
            <button
              onClick={runAiAnomalyDetection}
              disabled={aiLoading}
              className="flex items-center gap-1.5 text-[9px] px-2 py-0.5 rounded font-semibold disabled:opacity-50"
              style={{ background: 'rgba(168,85,247,0.15)', color: '#a855f7' }}
            >
              <Brain size={9} /> {aiLoading ? 'Analysing…' : 'Run Analysis'}
            </button>
          </div>
          {aiLoading && (
            <div className="mt-3 space-y-1.5">
              {[80, 60, 90].map((w, i) => (
                <div key={i} className="h-2 rounded animate-pulse" style={{ width: `${w}%`, background: 'rgba(168,85,247,0.2)' }} />
              ))}
            </div>
          )}
          {!aiLoading && aiAnomaly && (
            <div className="mt-3 flex items-start gap-2 p-3 rounded-lg" style={{ background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.15)' }}>
              <AlertTriangle size={12} style={{ color: '#a855f7', flexShrink: 0, marginTop: 2 }} />
              <p className="text-[10px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{aiAnomaly}</p>
            </div>
          )}
          {!aiLoading && !aiAnomaly && (
            <p className="mt-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>Click Run Analysis to detect anomalous patterns in current log view.</p>
          )}
        </GlassCard>

        {/* View Mode Toggle */}
        <div className="flex gap-1 p-0.5 rounded-lg w-fit flex-shrink-0" style={{ background: 'rgba(255,255,255,0.06)' }}>
          <button
            onClick={() => setViewMode('table')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all"
            style={{ background: viewMode === 'table' ? 'rgba(255,255,255,0.1)' : 'transparent', color: viewMode === 'table' ? 'var(--text-primary)' : 'var(--text-muted)' }}
          >
            <List size={11} /> Table
          </button>
          <button
            onClick={() => setViewMode('timeline')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all"
            style={{ background: viewMode === 'timeline' ? 'rgba(255,255,255,0.1)' : 'transparent', color: viewMode === 'timeline' ? 'var(--text-primary)' : 'var(--text-muted)' }}
          >
            <Clock size={11} /> Timeline
          </button>
        </div>

        {/* Filters */}
        <GlassCard className="p-3 flex flex-wrap items-center gap-2 flex-shrink-0">
          <select
            value={actorId}
            onChange={e => { setActorId(e.target.value); setPage(1); }}
            className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
            style={{ color: 'var(--text-secondary)' }}
          >
            {ACTOR_OPTIONS.map(o => (
              <option key={o.value} value={o.value} style={{ background: '#0b0f15' }}>{o.label}</option>
            ))}
          </select>

          <div className="relative">
            <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
            <select
              value={action}
              onChange={e => { setAction(e.target.value); setPage(1); }}
              className="bg-white/5 border border-white/[0.06] rounded-lg pl-7 pr-2.5 py-1.5 text-[10px] outline-none appearance-none"
              style={{ color: 'var(--text-secondary)', minWidth: 160 }}
            >
              <option value="" style={{ background: '#0b0f15' }}>All actions</option>
              {ACTION_OPTIONS.filter(Boolean).map(a => (
                <option key={a} value={a} style={{ background: '#0b0f15' }}>{a}</option>
              ))}
            </select>
          </div>

          <select
            value={result}
            onChange={e => { setResult(e.target.value as ResultFilter); setPage(1); }}
            className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
            style={{ color: 'var(--text-secondary)' }}
          >
            {RESULT_OPTIONS.map(o => (
              <option key={o.value} value={o.value} style={{ background: '#0b0f15' }}>{o.label}</option>
            ))}
          </select>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] hover:bg-white/10"
              style={{ color: 'var(--text-muted)' }}
            >
              <X size={10} /> Clear
            </button>
          )}
        </GlassCard>

        {/* Table / Timeline */}
        <GlassCard className="flex-1 flex flex-col overflow-hidden">
          {viewMode === 'timeline' ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {rows.map((row, i) => (
                <motion.div
                  key={row.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.02 }}
                  className="flex gap-3 cursor-pointer hover:bg-white/[0.03] p-2 rounded-lg transition-colors"
                  style={{ borderLeft: `2px solid ${RESULT_COLOUR[row.result] ?? 'rgba(255,255,255,0.1)'}` }}
                  onClick={() => setSelectedLog(prev => prev?.id === row.id ? null : row)}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold" style={{ color: 'var(--text-primary)' }}>{row.action}</span>
                      {flaggedIds.has(row.id) && <Flag size={9} style={{ color: '#fbbf24' }} />}
                    </div>
                    <p className="text-[9px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {row.actorId} · {row.targetType}/{row.targetId} · {new Date(row.timestamp).toLocaleTimeString('en-GB')}
                    </p>
                  </div>
                  <span className="text-[9px] font-semibold flex-shrink-0" style={{ color: RESULT_COLOUR[row.result] }}>{row.result}</span>
                </motion.div>
              ))}
            </div>
          ) : (
          <DataTable
            columns={COLUMNS}
            rows={rows}
            getRowKey={r => r.id}
            onRowClick={r => setSelectedLog(prev => prev?.id === r.id ? null : r)}
            selectedKey={selectedLog?.id}
            emptyMessage="No audit entries match the current filters."
          />
          )}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-2.5 border-t flex-shrink-0" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
              </span>
              <div className="flex gap-1">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => setPage(p => p - 1)}
                  className="px-2 py-1 rounded text-[10px] hover:bg-white/10 disabled:opacity-30"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Prev
                </button>
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage(p => p + 1)}
                  className="px-2 py-1 rounded text-[10px] hover:bg-white/10 disabled:opacity-30"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Detail Panel */}
      <AnimatePresence>
        {selectedLog && (
          <AuditDetailPanel
            key={selectedLog.id}
            log={selectedLog}
            onClose={() => setSelectedLog(null)}
            onFlagForReview={id => setFlaggedIds(prev => { const s = new Set(prev); s.add(id); return s; })}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

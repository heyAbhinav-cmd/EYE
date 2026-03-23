import { motion } from 'framer-motion';
import { X, Download, Flag } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { hasMinimumRole } from '@/services/authService';
import type { AuditLog } from '@/services/auditService';

interface AuditDetailPanelProps {
  log: AuditLog;
  onClose: () => void;
  onFlagForReview?: (id: string) => void;
}

const RESULT_COLOUR: Record<string, string> = {
  success: '#22c55e',
  denied:  '#ef4444',
  error:   '#f97316',
};

const CLEARANCE_STYLES: Record<string, { bg: string; color: string }> = {
  A: { bg: 'rgba(239,68,68,0.15)',   color: '#ef4444' },
  B: { bg: 'rgba(249,115,22,0.15)',  color: '#f97316' },
  C: { bg: 'rgba(234,179,8,0.15)',   color: '#eab308' },
  D: { bg: 'rgba(59,130,246,0.15)',  color: '#3b82f6' },
  E: { bg: 'rgba(113,113,122,0.15)', color: '#71717a' },
};

const ACTOR_NAME: Record<string, string> = {
  'user-001': 'Abhinav Kadam',
  'user-002': 'Sarah Chen',
  'user-003': 'Marcus Rowe',
  'user-004': 'Guest D',
  'user-005': 'Guest E',
};

const MOCK_IPS: Record<string, string> = {
  'user-001': '10.0.1.5',
  'user-002': '10.0.1.12',
  'user-003': '10.0.1.27',
};

const MOCK_GEO: Record<string, string> = {
  'user-001': 'London, UK',
  'user-002': 'Singapore, SG',
  'user-003': 'Frankfurt, DE',
};

function getMockTimeline(log: AuditLog): Array<{ time: string; event: string }> {
  const base = new Date(log.timestamp);
  const m5before = new Date(base.getTime() - 5 * 60000).toLocaleTimeString('en-GB', { timeStyle: 'medium' });
  const m2before = new Date(base.getTime() - 2 * 60000).toLocaleTimeString('en-GB', { timeStyle: 'medium' });
  const logTime  = base.toLocaleTimeString('en-GB', { timeStyle: 'medium' });
  const m1after  = new Date(base.getTime() + 60000).toLocaleTimeString('en-GB', { timeStyle: 'medium' });
  const m3after  = new Date(base.getTime() + 3 * 60000).toLocaleTimeString('en-GB', { timeStyle: 'medium' });
  const actor = ACTOR_NAME[log.actorId] ?? log.actorId;
  return [
    { time: m5before, event: `User session started — ${actor}` },
    { time: m2before, event: `Auth token validated (Level ${log.actorRole})` },
    { time: logTime,  event: `${log.action} — ${log.result}` },
    { time: m1after,  event: `Audit record committed` },
    { time: m3after,  event: `Session heartbeat` },
  ];
}

function exportAuditJSON(entry: AuditLog) {
  const blob = new Blob([JSON.stringify(entry, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `audit-entry-${entry.id}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function flagForReview(id: string) {
  // Mock: in real app this would POST to /api/v1/audit/:id/flag
  console.info(`Flagged ${id} for review`);
}

const SECTION_LABEL: React.CSSProperties = {
  fontSize: 9,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  color: '#475569',
  marginBottom: 8,
};

const ROW_LABEL: React.CSSProperties = {
  fontSize: 9,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: '#475569',
  marginBottom: 2,
};

const ROW_VALUE: React.CSSProperties = {
  fontSize: 11,
  fontFamily: 'JetBrains Mono, monospace',
  color: '#94a3b8',
};

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <p style={ROW_LABEL}>{label}</p>
      <p style={ROW_VALUE}>{value}</p>
    </div>
  );
}

export default function AuditDetailPanel({ log, onClose, onFlagForReview }: AuditDetailPanelProps) {
  const actorName = ACTOR_NAME[log.actorId] ?? log.actorId;
  const initials = actorName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const ip = MOCK_IPS[log.actorId] ?? '10.0.0.1';
  const geo = MOCK_GEO[log.actorId] ?? 'Unknown';
  const sessionId = `sess-${log.actorId.slice(-3)}-${log.id.slice(-6)}`;
  const requestId = `req-${log.id.slice(-8)}`;
  const timeline = getMockTimeline(log);
  const clearanceStyle = CLEARANCE_STYLES[log.actorRole] ?? CLEARANCE_STYLES['E'];
  const resultColor = RESULT_COLOUR[log.result] ?? '#94a3b8';

  return (
    <motion.div
      initial={{ x: 40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 40, opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex-shrink-0 flex flex-col"
      style={{ width: 400 }}
    >
      <GlassCard className="flex flex-col h-full overflow-hidden">
        {/* Panel header */}
        <div className="flex items-start justify-between px-5 py-4 border-b border-white/[0.06] flex-shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span
                className="text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-widest"
                style={{ background: `${resultColor}1a`, color: resultColor }}
              >
                {log.action}
              </span>
            </div>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              {new Date(log.timestamp).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'medium' })}
            </p>
            <p className="text-[9px] font-mono mt-0.5" style={{ color: '#475569' }}>#{log.id}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-white/10 transition-colors"
            aria-label="Close"
            style={{ color: 'var(--text-muted)' }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Panel body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">

          {/* Result badge */}
          <span
            className="inline-flex text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider"
            style={{ background: `${resultColor}1a`, color: resultColor }}
          >
            {log.result === 'success' ? 'SUCCESS' : log.result.toUpperCase()}
          </span>

          {/* Section 1 — Actor */}
          <div>
            <p style={SECTION_LABEL}>Actor</p>
            <div className="flex items-center gap-3 mb-3">
              <div
                style={{
                  width: 36, height: 36, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #1b3cff, #00bfff)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, fontWeight: 700, color: '#fff', flexShrink: 0,
                }}
              >
                {initials}
              </div>
              <div>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9', marginBottom: 4 }}>{actorName}</p>
                <div className="flex items-center gap-2">
                  <span
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded"
                    style={clearanceStyle}
                  >
                    Level {log.actorRole}
                  </span>
                  <span style={{ fontSize: 10, color: '#475569', fontFamily: 'monospace' }}>{log.actorId}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2 — Event Details */}
          <div>
            <p style={SECTION_LABEL}>Event Details</p>
            <InfoRow label="Action Key"   value={log.action} />
            <InfoRow label="Target Type"  value={log.targetType} />
            <InfoRow label="Target ID"    value={log.targetId} />
            <InfoRow label="Result"       value={log.result.toUpperCase()} />
            <InfoRow label="Duration"     value={`${12 + (log.id.charCodeAt(log.id.length - 1) % 80)}ms`} />
          </div>

          {/* Section 3 — Technical Metadata */}
          <div>
            <p style={SECTION_LABEL}>Technical Metadata</p>
            <InfoRow label="IP Address"   value={ip} />
            <InfoRow label="Geo-location" value={geo} />
            <InfoRow label="User Agent"   value="Mozilla/5.0 (EYE CLI v2.1)" />
            <InfoRow label="Session ID"   value={sessionId} />
            <InfoRow label="Request ID"   value={requestId} />
          </div>

          {/* Section 4 — Session Timeline */}
          <div>
            <p style={SECTION_LABEL}>Session Timeline</p>
            <div className="space-y-2">
              {timeline.map((t, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span
                    style={{
                      fontSize: 9, fontFamily: 'monospace', color: '#475569',
                      paddingTop: 1, flexShrink: 0, width: 56,
                    }}
                  >
                    {t.time}
                  </span>
                  <div
                    style={{
                      width: 1, minHeight: '100%', background: 'rgba(255,255,255,0.06)',
                      flexShrink: 0, marginTop: 4,
                    }}
                  />
                  <span style={{ fontSize: 10, color: '#64748b', lineHeight: 1.4 }}>{t.event}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 5 — Context */}
          <div>
            <p style={SECTION_LABEL}>Context</p>
            {log.metadata && typeof log.metadata === 'object' && (
              <div className="space-y-1.5 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                {Object.entries(log.metadata).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <span style={{ fontSize: 10, color: '#475569' }}>{k}</span>
                    <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#64748b', textAlign: 'right', maxWidth: '60%', wordBreak: 'break-all' }}>
                      {String(v)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between px-5 py-3 border-t border-white/[0.06] flex-shrink-0"
          style={{ background: 'rgba(255,255,255,0.01)' }}
        >
          <button
            onClick={() => exportAuditJSON(log)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold hover:bg-white/[0.06] transition-colors"
            style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.07)' }}
          >
            <Download size={11} />
            Export JSON
          </button>
          {hasMinimumRole('B') && (
            <button
              onClick={() => { flagForReview(log.id); onFlagForReview?.(log.id); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold hover:opacity-90 transition-opacity"
              style={{ background: 'rgba(234,179,8,0.12)', color: '#eab308', border: '1px solid rgba(234,179,8,0.2)' }}
            >
              <Flag size={11} />
              Flag for Review
            </button>
          )}
        </div>
      </GlassCard>
    </motion.div>
  );
}

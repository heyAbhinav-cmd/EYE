import { useState, useEffect } from 'react';
import { X, Send, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { reportService, type ReportStatus } from '@/services/reportService';
import { auditService } from '@/services/auditService';
import { getCurrentUser, getCurrentRole, hasMinimumRole } from '@/services/authService';

const FORMAT_OPTIONS = ['PDF', 'CSV', 'JSON', 'HTML'] as const;
type ReportFormat = typeof FORMAT_OPTIONS[number];

const INCLUDE_OPTIONS = [
  'Alert Summary',
  'Incident Timeline',
  'IOC List',
  'Audit Trail',
  'Executive Summary',
  'Appendix',
];

const MOCK_COUNTS = {
  alerts:      47,
  incidents:   12,
  iocs:        38,
  auditEvents: 215,
};

interface SendReportForm {
  title: string;
  recipients: string[];
  recipientInput: string;
  cc: string[];
  ccInput: string;
  format: ReportFormat;
  dateFrom: string;
  dateTo: string;
  sections: string[];
  notes: string;
  priority: boolean;
}

interface SendReportModalProps {
  onClose: () => void;
  onQueued: (reportId: string) => void;
}

function EmailChipInput({
  chips,
  input,
  placeholder,
  onChipsChange,
  onInputChange,
}: {
  chips: string[];
  input: string;
  placeholder: string;
  onChipsChange: (chips: string[]) => void;
  onInputChange: (v: string) => void;
}) {
  function addChip(value: string) {
    const t = value.trim();
    if (t && !chips.includes(t)) {
      onChipsChange([...chips, t]);
    }
    onInputChange('');
  }

  return (
    <div
      className="flex flex-wrap gap-1.5 p-2 rounded-lg cursor-text"
      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.06)', minHeight: 38 }}
      onClick={e => {
        const inp = (e.currentTarget as HTMLElement).querySelector('input');
        inp?.focus();
      }}
    >
      {chips.map(chip => (
        <span
          key={chip}
          className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium"
          style={{ background: 'rgba(77,166,255,0.12)', color: '#4da6ff', border: '1px solid rgba(77,166,255,0.2)' }}
        >
          {chip}
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onChipsChange(chips.filter(c => c !== chip)); }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#4da6ff', display: 'flex' }}
          >
            <X size={9} />
          </button>
        </span>
      ))}
      <input
        value={input}
        onChange={e => onInputChange(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addChip(input); }
          else if (e.key === 'Backspace' && !input && chips.length > 0) {
            onChipsChange(chips.slice(0, -1));
          }
        }}
        onBlur={() => { if (input.trim()) addChip(input); }}
        placeholder={chips.length === 0 ? placeholder : ''}
        style={{
          background: 'none', border: 'none', outline: 'none',
          fontSize: 11, color: 'var(--text-primary)', flexGrow: 1, minWidth: 100,
        }}
      />
    </div>
  );
}

const STATUS_DISPLAY: Record<ReportStatus, { label: string; colour: string; icon: React.ReactNode }> = {
  QUEUED:     { label: 'Queued',     colour: '#eab308', icon: <Clock size={14} />        },
  PROCESSING: { label: 'Processing', colour: '#f97316', icon: <Loader2 size={14} className="animate-spin" /> },
  DELIVERED:  { label: 'Delivered',  colour: '#22c55e', icon: <CheckCircle2 size={14} /> },
  FAILED:     { label: 'Failed',     colour: '#ef4444', icon: <X size={14} />             },
};

export default function SendReportModal({ onClose, onQueued }: SendReportModalProps) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const lastWeek = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

  const [form, setForm] = useState<SendReportForm>({
    title: 'Threat Posture Report',
    recipients: [],
    recipientInput: '',
    cc: [],
    ccInput: '',
    format: 'PDF',
    dateFrom: lastWeek,
    dateTo: todayStr,
    sections: ['Alert Summary', 'Incident Timeline'],
    notes: '',
    priority: false,
  });

  const [errors, setErrors] = useState<{ title?: string; recipients?: string; dateFrom?: string; dateTo?: string }>({});
  const [jobStatus, setJobStatus] = useState<ReportStatus | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape' && !jobStatus) onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose, jobStatus]);

  function toggleSection(section: string) {
    setForm(f => ({
      ...f,
      sections: f.sections.includes(section)
        ? f.sections.filter(s => s !== section)
        : [...f.sections, section],
    }));
  }

  function validate(): boolean {
    const errs: typeof errors = {};
    if (!form.title.trim()) errs.title = 'Report title is required';
    if (form.recipients.length === 0) errs.recipients = 'At least one recipient is required';
    if (!form.dateFrom) errs.dateFrom = 'Start date required';
    if (!form.dateTo) errs.dateTo = 'End date required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;

    const user = getCurrentUser();
    const role = getCurrentRole();

    const job = reportService.queueReport(
      {
        title: form.title.trim(),
        recipients: form.recipients,
        cc: form.cc,
        format: form.format as 'PDF' | 'CSV' | 'JSON' | 'HTML',
        dateRange: { from: form.dateFrom, to: form.dateTo },
        sections: form.sections,
        notes: form.notes.trim(),
        priority: form.priority,
        requestedBy: user?.id ?? 'unknown',
        requestedAt: new Date(),
      },
      (_id, status) => setJobStatus(status),
    );

    setJobId(job.id);
    setJobStatus('QUEUED');

    auditService.emit({
      action: 'report.queued',
      targetId: job.id,
      targetType: 'report',
      actorId: user?.id ?? 'unknown',
      actorRole: role ?? 'D',
      result: 'success',
      metadata: { title: form.title, format: form.format, recipients: form.recipients.length },
    });

    onQueued(job.id);
  }

  const fieldClass = 'w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs outline-none focus:border-cyan-500/40 transition-colors';
  const labelClass: React.CSSProperties = {
    display: 'block',
    fontSize: 10,
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: 'var(--text-muted)',
    marginBottom: 6,
  };

  const submitted = jobStatus !== null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(4px)' }}
      onClick={!submitted ? onClose : undefined}
    >
      <div
        className="glass-card rounded-2xl flex flex-col"
        style={{ width: 560, maxHeight: '92vh', overflow: 'hidden', border: '1px solid rgba(77,166,255,0.15)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06] flex-shrink-0">
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Send Report</p>
            <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Queue a report for delivery to recipients</p>
          </div>
          {!submitted && (
            <button onClick={onClose} className="ml-auto p-1.5 rounded hover:bg-white/10" aria-label="Close">
              <X size={14} style={{ color: 'var(--text-muted)' }} />
            </button>
          )}
        </div>

        {/* Status view after submit */}
        {submitted && jobId && jobStatus && (
          <div className="flex-1 flex flex-col items-center justify-center gap-5 px-5 py-10">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: `${STATUS_DISPLAY[jobStatus].colour}18`, color: STATUS_DISPLAY[jobStatus].colour }}
            >
              {STATUS_DISPLAY[jobStatus].icon}
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold" style={{ color: STATUS_DISPLAY[jobStatus].colour }}>
                {STATUS_DISPLAY[jobStatus].label}
              </p>
              <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                {jobStatus === 'QUEUED' && 'Your report is queued for generation…'}
                {jobStatus === 'PROCESSING' && 'Generating report…'}
                {jobStatus === 'DELIVERED' && 'Report delivered successfully to all recipients.'}
              </p>
              <p className="text-[10px] font-mono mt-2" style={{ color: '#475569' }}>{jobId}</p>
            </div>
            {jobStatus === 'DELIVERED' && (
              <button
                onClick={onClose}
                className="px-5 py-2 rounded-lg text-xs font-semibold"
                style={{ background: 'rgba(34,197,94,0.15)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.3)' }}
              >
                Done
              </button>
            )}
          </div>
        )}

        {/* Form body */}
        {!submitted && (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">

              {/* Title */}
              <div>
                <label style={labelClass}>Report Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => { setForm(f => ({ ...f, title: e.target.value })); setErrors(e => ({ ...e, title: undefined })); }}
                  className={fieldClass}
                  style={{ color: 'var(--text-primary)', borderColor: errors.title ? 'rgba(239,68,68,0.5)' : undefined }}
                />
                {errors.title && <p style={{ fontSize: 10, color: '#ef4444', marginTop: 4 }}>{errors.title}</p>}
              </div>

              {/* Recipients */}
              <div>
                <label style={labelClass}>Recipients *</label>
                <EmailChipInput
                  chips={form.recipients}
                  input={form.recipientInput}
                  placeholder="Add email — press Enter or comma"
                  onChipsChange={chips => { setForm(f => ({ ...f, recipients: chips })); setErrors(e => ({ ...e, recipients: undefined })); }}
                  onInputChange={v => setForm(f => ({ ...f, recipientInput: v }))}
                />
                {errors.recipients && <p style={{ fontSize: 10, color: '#ef4444', marginTop: 4 }}>{errors.recipients}</p>}
              </div>

              {/* CC */}
              <div>
                <label style={labelClass}>CC</label>
                <EmailChipInput
                  chips={form.cc}
                  input={form.ccInput}
                  placeholder="Add CC email — press Enter or comma"
                  onChipsChange={chips => setForm(f => ({ ...f, cc: chips }))}
                  onInputChange={v => setForm(f => ({ ...f, ccInput: v }))}
                />
              </div>

              {/* Format */}
              <div>
                <label style={labelClass}>Format *</label>
                <div className="flex gap-1.5">
                  {FORMAT_OPTIONS.map(fmt => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, format: fmt }))}
                      className="flex-1 py-1.5 rounded-lg text-[9px] font-bold transition-all"
                      style={{
                        background: form.format === fmt ? 'rgba(77,166,255,0.15)' : 'rgba(255,255,255,0.05)',
                        color: form.format === fmt ? '#4da6ff' : 'var(--text-muted)',
                        border: form.format === fmt ? '1px solid rgba(77,166,255,0.35)' : '1px solid transparent',
                      }}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date Range */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label style={labelClass}>From *</label>
                  <input
                    type="date"
                    value={form.dateFrom}
                    onChange={e => { setForm(f => ({ ...f, dateFrom: e.target.value })); setErrors(e => ({ ...e, dateFrom: undefined })); }}
                    className={fieldClass}
                    style={{ color: 'var(--text-primary)', borderColor: errors.dateFrom ? 'rgba(239,68,68,0.5)' : undefined }}
                  />
                </div>
                <div>
                  <label style={labelClass}>To *</label>
                  <input
                    type="date"
                    value={form.dateTo}
                    onChange={e => { setForm(f => ({ ...f, dateTo: e.target.value })); setErrors(e => ({ ...e, dateTo: undefined })); }}
                    className={fieldClass}
                    style={{ color: 'var(--text-primary)', borderColor: errors.dateTo ? 'rgba(239,68,68,0.5)' : undefined }}
                  />
                </div>
              </div>

              {/* Include */}
              <div>
                <label style={labelClass}>Include</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {INCLUDE_OPTIONS.map(section => (
                    <label
                      key={section}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-white/[0.04] transition-colors"
                      style={{ border: '1px solid rgba(255,255,255,0.06)' }}
                    >
                      <input
                        type="checkbox"
                        checked={form.sections.includes(section)}
                        onChange={() => toggleSection(section)}
                        className="accent-cyan-500"
                        style={{ width: 12, height: 12 }}
                      />
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{section}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label style={labelClass}>Notes</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Additional context for recipients…"
                  rows={2}
                  className={`${fieldClass} resize-none`}
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>

              {/* Priority toggle — A+ only */}
              {hasMinimumRole('A') && (
                <div className="flex items-center justify-between px-3 py-2.5 rounded-lg" style={{ background: 'rgba(234,179,8,0.06)', border: '1px solid rgba(234,179,8,0.15)' }}>
                  <div>
                    <p style={{ fontSize: 11, fontWeight: 600, color: '#eab308' }}>Priority Delivery</p>
                    <p style={{ fontSize: 10, color: '#475569', marginTop: 2 }}>Marks report as urgent, bypasses queue</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm(f => ({ ...f, priority: !f.priority }))}
                    className="relative rounded-full transition-all"
                    style={{
                      width: 36, height: 20,
                      background: form.priority ? 'rgba(234,179,8,0.6)' : 'rgba(255,255,255,0.12)',
                    }}
                    aria-label="Toggle priority"
                  >
                    <span
                      className="absolute top-1 rounded-full transition-all"
                      style={{
                        width: 12, height: 12,
                        background: form.priority ? '#eab308' : '#94a3b8',
                        left: form.priority ? 20 : 4,
                      }}
                    />
                  </button>
                </div>
              )}

              {/* Report Preview Card */}
              <div
                className="rounded-xl p-4 space-y-2"
                style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)' }}
              >
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#475569', marginBottom: 8 }}>
                  Report Preview
                </p>
                {[
                  { label: 'Title',        value: form.title || '—' },
                  { label: 'Alerts',       value: String(MOCK_COUNTS.alerts) },
                  { label: 'Incidents',    value: String(MOCK_COUNTS.incidents) },
                  { label: 'IOCs',         value: String(MOCK_COUNTS.iocs) },
                  { label: 'Audit Events', value: String(MOCK_COUNTS.auditEvents) },
                  { label: 'Format',       value: form.format },
                  { label: 'Recipients',   value: form.recipients.length > 0 ? form.recipients.join(', ') : '—' },
                  { label: 'Date Range',   value: form.dateFrom && form.dateTo ? `${form.dateFrom} → ${form.dateTo}` : '—' },
                ].map(row => (
                  <div key={row.label} className="flex justify-between gap-3">
                    <span style={{ fontSize: 10, color: '#475569' }}>{row.label}</span>
                    <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#64748b', textAlign: 'right', maxWidth: '65%', wordBreak: 'break-all' }}>
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-5 py-4 border-t border-white/[0.06] flex-shrink-0">
              <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>Estimated delivery: 2–3 minutes</p>
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs hover:bg-white/[0.06] transition-colors"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!form.title.trim() || form.recipients.length === 0}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40 transition-all"
                  style={{ background: 'linear-gradient(135deg, #0077ff, #4da6ff)' }}
                >
                  <Send size={12} />
                  Queue Report
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

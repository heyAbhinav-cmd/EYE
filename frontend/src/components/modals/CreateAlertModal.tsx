import { useState, useEffect, useRef } from 'react';
import { X, Paperclip } from 'lucide-react';
import { alertService } from '@/services/alertService';
import { auditService } from '@/services/auditService';
import { getCurrentUser, getCurrentRole } from '@/services/authService';
import type { Alert, AlertSeverity } from '@/types/alert';

const CATEGORY_OPTIONS = [
  'Malware', 'Phishing', 'Intrusion', 'Data Exfiltration',
  'Insider Threat', 'DDoS', 'Ransomware', 'Privilege Escalation',
  'Lateral Movement', 'Policy Violation',
];

const SOURCE_SYSTEM_OPTIONS = [
  'Wazuh', 'Suricata', 'Manual', 'SIEM', 'EDR', 'Email Gateway',
];

const SEVERITY_OPTIONS: AlertSeverity[] = ['critical', 'high', 'medium', 'low', 'info'];
const SEV_COLOUR: Record<AlertSeverity, string> = {
  critical: '#ff2b2b', high: '#ff6a00', medium: '#ffc400', low: '#4da6ff', info: '#9aa3b2',
};

// Module-level sequential counter for structured alert IDs
let _alertCounter = 42;
function nextAlertId(): string {
  _alertCounter++;
  return `ALT-${new Date().getFullYear()}-${String(_alertCounter).padStart(5, '0')}`;
}

interface CreateAlertForm {
  title: string;
  description: string;
  severity: AlertSeverity;
  category: string;
  sourceSystem: string;
  assignedTo: string;
  relatedIOCs: string[];
  iocInput: string;
}

interface CreateAlertModalProps {
  onClose: () => void;
  onCreated: (alertId: string) => void;
  initialValues?: Partial<Omit<CreateAlertForm, 'iocInput' | 'relatedIOCs'>>;
}

export default function CreateAlertModal({ onClose, onCreated, initialValues }: CreateAlertModalProps) {
  const [form, setForm] = useState<CreateAlertForm>({
    title: initialValues?.title ?? '',
    description: initialValues?.description ?? '',
    severity: initialValues?.severity ?? 'medium',
    category: initialValues?.category ?? 'Intrusion',
    sourceSystem: initialValues?.sourceSystem ?? 'Manual',
    assignedTo: initialValues?.assignedTo ?? '',
    relatedIOCs: [],
    iocInput: '',
  });
  const [errors, setErrors] = useState<{ title?: string; description?: string }>({});
  const iocInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  function addIOC(value: string) {
    const t = value.trim();
    if (t && !form.relatedIOCs.includes(t)) {
      setForm(f => ({ ...f, relatedIOCs: [...f.relatedIOCs, t], iocInput: '' }));
    } else {
      setForm(f => ({ ...f, iocInput: '' }));
    }
  }

  function handleIOCKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addIOC(form.iocInput);
    } else if (e.key === 'Backspace' && !form.iocInput && form.relatedIOCs.length > 0) {
      setForm(f => ({ ...f, relatedIOCs: f.relatedIOCs.slice(0, -1) }));
    }
  }

  function removeIOC(ioc: string) {
    setForm(f => ({ ...f, relatedIOCs: f.relatedIOCs.filter(i => i !== ioc) }));
  }

  function validate(): boolean {
    const errs: { title?: string; description?: string } = {};
    if (!form.title.trim()) errs.title = 'Alert title is required';
    if (!form.description.trim()) errs.description = 'Description is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;

    const user = getCurrentUser();
    const role = getCurrentRole();
    const alertId = nextAlertId();

    const newAlert: Alert = {
      id: alertId,
      title: form.title.trim(),
      description: form.description.trim(),
      severity: form.severity,
      status: 'new',
      source: form.sourceSystem || 'Manual',
      asset: '',
      confidence: 75,
      tags: form.relatedIOCs,
      createdBy: user?.id ?? 'unknown',
      createdAt: new Date().toISOString(),
      timestamp: new Date().toISOString(),
    } as Alert & { createdBy: string; createdAt: string };

    alertService.createAlert(newAlert);

    auditService.emit({
      action: 'alert.created',
      targetId: alertId,
      targetType: 'alert',
      actorId: user?.id ?? 'unknown',
      actorRole: role ?? 'D',
      result: 'success',
      metadata: { title: newAlert.title, severity: newAlert.severity, category: form.category },
    });

    onCreated(alertId);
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="glass-card rounded-2xl flex flex-col"
        style={{ width: 540, maxHeight: '92vh', overflow: 'hidden', border: '1px solid rgba(255,43,43,0.2)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06] flex-shrink-0">
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Create Alert</p>
            <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Add a new security alert to the queue</p>
          </div>
          <button onClick={onClose} className="ml-auto p-1.5 rounded hover:bg-white/10" aria-label="Close">
            <X size={14} style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">

          {/* Alert Title */}
          <div>
            <label style={labelClass}>Alert Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={e => { setForm(f => ({ ...f, title: e.target.value })); setErrors(e => ({ ...e, title: undefined })); }}
              placeholder="e.g. Brute Force Detected on WEB-01"
              className={fieldClass}
              style={{ color: 'var(--text-primary)', borderColor: errors.title ? 'rgba(239,68,68,0.5)' : undefined }}
            />
            {errors.title && <p style={{ fontSize: 10, color: '#ef4444', marginTop: 4 }}>{errors.title}</p>}
          </div>

          {/* Description */}
          <div>
            <label style={labelClass}>Description *</label>
            <textarea
              value={form.description}
              onChange={e => { setForm(f => ({ ...f, description: e.target.value })); setErrors(e => ({ ...e, description: undefined })); }}
              placeholder="Describe what was observed, affected assets, potential impact…"
              rows={3}
              className={`${fieldClass} resize-none`}
              style={{ color: 'var(--text-primary)', borderColor: errors.description ? 'rgba(239,68,68,0.5)' : undefined }}
            />
            {errors.description && <p style={{ fontSize: 10, color: '#ef4444', marginTop: 4 }}>{errors.description}</p>}
          </div>

          {/* Severity — reuses existing SeverityBadge colours via SEV_COLOUR */}
          <div>
            <label style={labelClass}>Severity *</label>
            <div className="flex gap-1.5">
              {SEVERITY_OPTIONS.map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, severity: s }))}
                  className="flex-1 py-1.5 rounded-lg text-[9px] font-bold capitalize transition-all"
                  style={{
                    background: form.severity === s ? `${SEV_COLOUR[s]}22` : 'rgba(255,255,255,0.05)',
                    color: form.severity === s ? SEV_COLOUR[s] : 'var(--text-muted)',
                    border: form.severity === s ? `1px solid ${SEV_COLOUR[s]}44` : '1px solid transparent',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Category */}
          <div>
            <label style={labelClass}>Category *</label>
            <select
              value={form.category}
              onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
              className={fieldClass}
              style={{ color: 'var(--text-primary)', cursor: 'pointer' }}
            >
              {CATEGORY_OPTIONS.map(c => (
                <option key={c} value={c} style={{ background: '#0b0f15' }}>{c}</option>
              ))}
            </select>
          </div>

          {/* Source System */}
          <div>
            <label style={labelClass}>Source System</label>
            <select
              value={form.sourceSystem}
              onChange={e => setForm(f => ({ ...f, sourceSystem: e.target.value }))}
              className={fieldClass}
              style={{ color: 'var(--text-primary)', cursor: 'pointer' }}
            >
              {SOURCE_SYSTEM_OPTIONS.map(s => (
                <option key={s} value={s} style={{ background: '#0b0f15' }}>{s}</option>
              ))}
            </select>
          </div>

          {/* Assigned To */}
          <div>
            <label style={labelClass}>Assign To</label>
            <input
              type="text"
              value={form.assignedTo}
              onChange={e => setForm(f => ({ ...f, assignedTo: e.target.value }))}
              placeholder="Analyst name or user ID"
              className={fieldClass}
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          {/* Related IOCs — token tag input */}
          <div>
            <label style={labelClass}>Related IOCs</label>
            <div
              className="flex flex-wrap gap-1.5 p-2 rounded-lg cursor-text"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.06)', minHeight: 38 }}
              onClick={() => iocInputRef.current?.focus()}
            >
              {form.relatedIOCs.map(ioc => (
                <span
                  key={ioc}
                  className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium"
                  style={{ background: 'rgba(249,115,22,0.12)', color: '#f97316', border: '1px solid rgba(249,115,22,0.2)' }}
                >
                  {ioc}
                  <button
                    type="button"
                    onClick={e => { e.stopPropagation(); removeIOC(ioc); }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#f97316', display: 'flex' }}
                  >
                    <X size={9} />
                  </button>
                </span>
              ))}
              <input
                ref={iocInputRef}
                value={form.iocInput}
                onChange={e => setForm(f => ({ ...f, iocInput: e.target.value }))}
                onKeyDown={handleIOCKeyDown}
                onBlur={() => { if (form.iocInput.trim()) addIOC(form.iocInput); }}
                placeholder={form.relatedIOCs.length === 0 ? 'Add IOC values — press Enter or comma' : ''}
                style={{
                  background: 'none', border: 'none', outline: 'none',
                  fontSize: 11, color: 'var(--text-primary)', flexGrow: 1, minWidth: 100, fontFamily: 'monospace',
                }}
              />
            </div>
          </div>

          {/* Attach Evidence (file input — display only, no actual upload) */}
          <div>
            <label style={labelClass}>Attach Evidence</label>
            <label
              className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-white/[0.04] transition-colors"
              style={{ border: '1px dashed rgba(255,255,255,0.1)', color: 'var(--text-muted)', fontSize: 11 }}
            >
              <Paperclip size={12} />
              <span>Click to attach files (screenshots, PCAP, logs)</span>
              <input type="file" multiple className="hidden" />
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-4 border-t border-white/[0.06] flex-shrink-0">
          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
            ID will be assigned on submit
          </div>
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
              disabled={!form.title.trim() || !form.description.trim()}
              className="px-5 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40 transition-all"
              style={{ background: 'rgba(239,68,68,0.8)' }}
            >
              Create Alert
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

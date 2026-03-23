import { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { threatIntelService } from '@/services/threatIntelService';
import { auditService } from '@/services/auditService';
import { getCurrentUser, getCurrentRole } from '@/services/authService';
import type { IOC, IOCType, IOCSeverity, IOCTLP } from '@/types/threatIntel';

const CVE_PATTERN = /^CVE-\d{4}-\d{4,}$/;

const IOC_TYPE_OPTIONS: Array<{ label: string; value: IOCType }> = [
  { label: 'IP Address',           value: 'ip' },
  { label: 'Domain',               value: 'domain' },
  { label: 'URL',                  value: 'url' },
  { label: 'File Hash (MD5)',      value: 'hash' },
  { label: 'File Hash (SHA256)',   value: 'hash' },
  { label: 'CVE ID',               value: 'cve' },
  { label: 'Email',                value: 'email' },
  { label: 'Registry Key',         value: 'registry' },
];

const IOC_TYPE_LABELS: Record<string, IOCType> = {
  'IP Address':         'ip',
  'Domain':             'domain',
  'URL':                'url',
  'File Hash (MD5)':    'hash',
  'File Hash (SHA256)': 'hash',
  'CVE ID':             'cve',
  'Email':              'email',
  'Registry Key':       'registry',
};

const SEVERITY_OPTIONS: IOCSeverity[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'];
const SEVERITY_COLOURS: Record<IOCSeverity, string> = {
  CRITICAL: '#ef4444',
  HIGH:     '#f97316',
  MEDIUM:   '#eab308',
  LOW:      '#3b82f6',
  INFO:     '#6b7280',
};

const TLP_OPTIONS: IOCTLP[] = ['TLP:RED', 'TLP:AMBER', 'TLP:GREEN', 'TLP:CLEAR'];
const TLP_COLOURS: Record<IOCTLP, string> = {
  'TLP:RED':   '#ef4444',
  'TLP:AMBER': '#f59e0b',
  'TLP:GREEN': '#22c55e',
  'TLP:CLEAR': '#94a3b8',
};

interface AddIntelForm {
  iocTypeLabel: string;
  iocValue: string;
  severity: IOCSeverity;
  tlp: IOCTLP;
  source: string;
  tags: string[];
  tagInput: string;
  description: string;
  expiryDate: string;
}

function generateId(): string {
  return `ioc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

interface AddIntelModalProps {
  onClose: () => void;
  onAdded: (iocId: string) => void;
}

export default function AddIntelModal({ onClose, onAdded }: AddIntelModalProps) {
  const [form, setForm] = useState<AddIntelForm>({
    iocTypeLabel: 'IP Address',
    iocValue: '',
    severity: 'MEDIUM',
    tlp: 'TLP:AMBER',
    source: '',
    tags: [],
    tagInput: '',
    description: '',
    expiryDate: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof AddIntelForm, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  const tagInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  function addTag(value: string) {
    const t = value.trim().toLowerCase().replace(/\s+/g, '-');
    if (t && !form.tags.includes(t)) {
      setForm(f => ({ ...f, tags: [...f.tags, t], tagInput: '' }));
    } else {
      setForm(f => ({ ...f, tagInput: '' }));
    }
  }

  function handleTagKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(form.tagInput);
    } else if (e.key === 'Backspace' && !form.tagInput && form.tags.length > 0) {
      setForm(f => ({ ...f, tags: f.tags.slice(0, -1) }));
    }
  }

  function removeTag(tag: string) {
    setForm(f => ({ ...f, tags: f.tags.filter(t => t !== tag) }));
  }

  function validate(): boolean {
    const errs: Partial<Record<keyof AddIntelForm, string>> = {};
    if (!form.iocValue.trim()) {
      errs.iocValue = 'IOC value is required';
    } else if (form.iocTypeLabel === 'CVE ID' && !CVE_PATTERN.test(form.iocValue.trim())) {
      errs.iocValue = 'CVE format must be CVE-YYYY-NNNN (e.g. CVE-2025-1971)';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;

    const user = getCurrentUser();
    const role = getCurrentRole();
    const iocType: IOCType = IOC_TYPE_LABELS[form.iocTypeLabel] ?? 'ip';
    const now = new Date().toISOString();

    const newIOC: IOC = {
      id:          generateId(),
      indicator:   form.iocValue.trim(),
      type:        iocType,
      confidence:  75,
      tags:        form.tags,
      source:      form.source.trim() || 'Manual Entry',
      firstSeen:   now,
      lastSeen:    now,
      description: form.description.trim(),
      severity:    form.severity,
      tlp:         form.tlp,
      status:      'ACTIVE',
      addedBy:     user?.id ?? 'unknown',
      addedAt:     now,
      expiresAt:   form.expiryDate ? new Date(form.expiryDate).toISOString() : null,
    };

    threatIntelService.addIOC(newIOC);

    auditService.emit({
      action: 'intel.ioc_added',
      targetId: newIOC.id,
      targetType: 'ioc',
      actorId: user?.id ?? 'unknown',
      actorRole: role ?? 'C',
      result: 'success',
      metadata: { type: iocType, indicator: newIOC.indicator, tlp: form.tlp },
    });

    setSubmitted(true);
    onAdded(newIOC.id);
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
        style={{ width: 520, maxHeight: '92vh', overflow: 'hidden', border: '1px solid rgba(100,180,255,0.15)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06] flex-shrink-0">
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Add Threat Intelligence</p>
            <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Submit a new IOC to the intelligence feed</p>
          </div>
          <button onClick={onClose} className="ml-auto p-1.5 rounded hover:bg-white/10" aria-label="Close">
            <X size={14} style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">

          {/* IOC Type */}
          <div>
            <label style={labelClass}>IOC Type *</label>
            <select
              value={form.iocTypeLabel}
              onChange={e => setForm(f => ({ ...f, iocTypeLabel: e.target.value, iocValue: '' }))}
              className={fieldClass}
              style={{ color: 'var(--text-primary)', cursor: 'pointer' }}
            >
              {IOC_TYPE_OPTIONS.map(opt => (
                <option key={opt.label} value={opt.label} style={{ background: '#0b0f15' }}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* IOC Value */}
          <div>
            <label style={labelClass}>IOC Value *</label>
            <input
              type="text"
              value={form.iocValue}
              onChange={e => { setForm(f => ({ ...f, iocValue: e.target.value })); setErrors(e => ({ ...e, iocValue: undefined })); }}
              placeholder={
                form.iocTypeLabel === 'CVE ID' ? 'CVE-YYYY-NNNN' :
                form.iocTypeLabel === 'IP Address' ? '192.168.1.1' :
                form.iocTypeLabel === 'Domain' ? 'malicious.example.com' : ''
              }
              className={fieldClass}
              style={{ color: 'var(--text-primary)', borderColor: errors.iocValue ? 'rgba(239,68,68,0.5)' : undefined }}
            />
            {errors.iocValue && (
              <p style={{ fontSize: 10, color: '#ef4444', marginTop: 4 }}>{errors.iocValue}</p>
            )}
          </div>

          {/* Severity */}
          <div>
            <label style={labelClass}>Severity *</label>
            <div className="flex gap-1.5">
              {SEVERITY_OPTIONS.map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, severity: s }))}
                  className="flex-1 py-1.5 rounded-lg text-[9px] font-bold transition-all"
                  style={{
                    background: form.severity === s ? `${SEVERITY_COLOURS[s]}22` : 'rgba(255,255,255,0.05)',
                    color: form.severity === s ? SEVERITY_COLOURS[s] : 'var(--text-muted)',
                    border: form.severity === s ? `1px solid ${SEVERITY_COLOURS[s]}44` : '1px solid transparent',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* TLP Level */}
          <div>
            <label style={labelClass}>TLP Level *</label>
            <div className="flex gap-1.5">
              {TLP_OPTIONS.map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, tlp: t }))}
                  className="flex-1 py-1.5 rounded-lg text-[9px] font-bold transition-all"
                  style={{
                    background: form.tlp === t ? `${TLP_COLOURS[t]}22` : 'rgba(255,255,255,0.05)',
                    color: form.tlp === t ? TLP_COLOURS[t] : 'var(--text-muted)',
                    border: form.tlp === t ? `1px solid ${TLP_COLOURS[t]}44` : '1px solid transparent',
                  }}
                >
                  {t.replace('TLP:', '')}
                </button>
              ))}
            </div>
          </div>

          {/* Source */}
          <div>
            <label style={labelClass}>Source</label>
            <input
              type="text"
              value={form.source}
              onChange={e => setForm(f => ({ ...f, source: e.target.value }))}
              placeholder="e.g. Recorded Future, VirusTotal, Manual"
              className={fieldClass}
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          {/* Tags — token input */}
          <div>
            <label style={labelClass}>Tags</label>
            <div
              className="flex flex-wrap gap-1.5 p-2 rounded-lg cursor-text"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.06)', minHeight: 38 }}
              onClick={() => tagInputRef.current?.focus()}
            >
              {form.tags.map(tag => (
                <span
                  key={tag}
                  className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium"
                  style={{ background: 'rgba(0,191,255,0.12)', color: '#00bfff', border: '1px solid rgba(0,191,255,0.2)' }}
                >
                  {tag}
                  <button
                    type="button"
                    onClick={e => { e.stopPropagation(); removeTag(tag); }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#00bfff', display: 'flex' }}
                  >
                    <X size={9} />
                  </button>
                </span>
              ))}
              <input
                ref={tagInputRef}
                value={form.tagInput}
                onChange={e => setForm(f => ({ ...f, tagInput: e.target.value }))}
                onKeyDown={handleTagKeyDown}
                onBlur={() => { if (form.tagInput.trim()) addTag(form.tagInput); }}
                placeholder={form.tags.length === 0 ? 'Add tags — press Enter or comma' : ''}
                style={{
                  background: 'none', border: 'none', outline: 'none',
                  fontSize: 11, color: 'var(--text-primary)', flexGrow: 1, minWidth: 80,
                }}
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label style={labelClass}>Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="Context, attack chain, associated campaign…"
              rows={3}
              className={`${fieldClass} resize-none`}
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          {/* Expiry Date */}
          <div>
            <label style={labelClass}>Expiry Date</label>
            <input
              type="date"
              value={form.expiryDate}
              onChange={e => setForm(f => ({ ...f, expiryDate: e.target.value }))}
              className={fieldClass}
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-white/[0.06] flex-shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs hover:bg-white/[0.06] transition-colors"
            style={{ color: 'var(--text-secondary)' }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!form.iocValue.trim() || submitted}
            className="px-5 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40 transition-all"
            style={{ background: 'linear-gradient(135deg, #0077ff, #00bfff)' }}
          >
            {submitted ? 'Added ✓' : 'Add Intel'}
          </button>
        </div>
      </div>
    </div>
  );
}

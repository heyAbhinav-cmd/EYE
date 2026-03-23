import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FolderOpen } from 'lucide-react';
import { caseService } from '@/services/caseService';
import type { Case } from '@/types/case';

interface CreateCaseModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (c: Case) => void;
  availableIncidents: Array<{ id: string; title: string }>;
}

const MOCK_ASSIGNEES = [
  { id: 'user-001', name: 'Abhinav Kadam' },
  { id: 'user-002', name: 'Sarah Chen' },
  { id: 'user-003', name: 'Marcus Rowe' },
];

export default function CreateCaseModal({ open, onClose, onCreated, availableIncidents }: CreateCaseModalProps) {
  const [name, setName]           = useState('');
  const [description, setDesc]    = useState('');
  const [assignee, setAssignee]   = useState('user-001');
  const [incidentIds, setInc]     = useState<string[]>([]);
  const [error, setError]         = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function reset() {
    setName(''); setDesc(''); setAssignee('user-001'); setInc([]); setError(null);
  }

  function handleClose() { reset(); onClose(); }

  function toggleIncident(id: string) {
    setInc(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) { setError('Case name is required.'); return; }
    if (!description.trim()) { setError('Description is required.'); return; }
    setSubmitting(true);
    const result = await caseService.create({ name: name.trim(), description: description.trim(), assignee, incidentIds });
    setSubmitting(false);
    if (!result.ok || !result.data) {
      setError(result.error ?? 'Failed to create case.');
      return;
    }
    onCreated(result.data);
    reset();
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40"
            style={{ background: 'rgba(0,0,0,0.6)' }}
            onClick={handleClose}
          />
          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="glass-card w-full max-w-lg pointer-events-auto flex flex-col max-h-[85vh]">
              {/* Header */}
              <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06] flex-shrink-0">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,43,43,0.12)' }}>
                  <FolderOpen size={14} style={{ color: 'var(--accent)' }} />
                </div>
                <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>New Case</h2>
                <button onClick={handleClose} className="ml-auto p-1.5 rounded hover:bg-white/10 transition-colors" aria-label="Close">
                  <X size={14} style={{ color: 'var(--text-muted)' }} />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    Case Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Q1 Credential Campaign"
                    className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-sm outline-none focus:border-[var(--accent)]/40 transition-colors"
                    style={{ color: 'var(--text-primary)' }}
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    Description *
                  </label>
                  <textarea
                    value={description}
                    onChange={e => setDesc(e.target.value)}
                    placeholder="Describe the scope and objective of this case…"
                    rows={3}
                    className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-sm outline-none focus:border-[var(--accent)]/40 transition-colors resize-none"
                    style={{ color: 'var(--text-primary)' }}
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    Assign To
                  </label>
                  <select
                    value={assignee}
                    onChange={e => setAssignee(e.target.value)}
                    className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-sm outline-none"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {MOCK_ASSIGNEES.map(u => (
                      <option key={u.id} value={u.id} style={{ background: '#0b0f15' }}>{u.name}</option>
                    ))}
                  </select>
                </div>

                {availableIncidents.length > 0 && (
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                      Link Incidents
                    </label>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {availableIncidents.map(inc => (
                        <label
                          key={inc.id}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors"
                          style={{ background: incidentIds.includes(inc.id) ? 'rgba(255,43,43,0.06)' : 'var(--bg-base)', border: '1px solid rgba(255,255,255,0.04)' }}
                        >
                          <input
                            type="checkbox"
                            checked={incidentIds.includes(inc.id)}
                            onChange={() => toggleIncident(inc.id)}
                            className="accent-[var(--accent)]"
                          />
                          <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>{inc.id}</span>
                          <span className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{inc.title}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {error && (
                  <p className="text-xs px-3 py-2 rounded-lg" style={{ background: 'rgba(255,43,43,0.08)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.2)' }}>
                    {error}
                  </p>
                )}
              </form>

              {/* Footer */}
              <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-white/[0.06] flex-shrink-0">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 rounded-lg text-xs transition-colors hover:bg-white/10"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, var(--accent), #a00)', color: '#fff', boxShadow: '0 0 16px var(--accent-glow)' }}
                >
                  {submitting ? 'Creating…' : 'Create Case'}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

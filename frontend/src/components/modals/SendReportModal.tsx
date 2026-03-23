import { useEffect, useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from '@/components/GlassCard';
import { Z } from '@/styles/zindex';
import { identityService } from '@/services/identityService';

interface SendReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  pageTitle: string;
}

const PRIORITIES = ['Low', 'Medium', 'High'];

export default function SendReportModal({ isOpen, onClose, pageTitle }: SendReportModalProps) {
  const [title, setTitle]       = useState(`${pageTitle} Report — ${new Date().toLocaleString()}`);
  const [summary, setSummary]   = useState('');
  const [sendTo, setSendTo]     = useState('');
  const [attach, setAttach]     = useState(true);
  const [priority, setPriority] = useState('Medium');
  const [sent, setSent]         = useState(false);
  const [recipients, setRecipients] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadRecipients() {
      try {
        const result = await identityService.list({ page: 1, pageSize: 100 });
        const nextRecipients = result.data.map((user) => user.name).filter(Boolean);
        if (!cancelled) {
          setRecipients(nextRecipients);
          setSendTo((current) => current || nextRecipients[0] || '');
        }
      } catch {
        if (!cancelled) {
          setRecipients([]);
          setSendTo('');
        }
      }
    }

    void loadRecipients();
    const handler = () => { void loadRecipients(); };
    window.addEventListener('eye_mock_config_changed', handler);
    return () => {
      cancelled = true;
      window.removeEventListener('eye_mock_config_changed', handler);
    };
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSent(true);
    setTimeout(() => {
      setSent(false);
      onClose();
    }, 1200);
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.6)',
            zIndex: Z.MODALS,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 24,
          }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1,    y: 0 }}
            exit={{ opacity: 0, scale: 0.95,    y: 16 }}
            transition={{ duration: 0.18 }}
            onClick={e => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 420 }}
          >
            <GlassCard className="rounded-xl p-6 space-y-4">
              {/* Header */}
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Generate Report</h2>
                <button onClick={onClose} className="p-1.5 rounded hover:bg-white/10 transition-colors">
                  <X size={14} style={{ color: 'var(--text-muted)' }} />
                </button>
              </div>

              {sent ? (
                <div className="flex flex-col items-center justify-center gap-3 py-8">
                  <CheckCircle2 size={32} style={{ color: '#22C55E' }} />
                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Report sent successfully</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Report Title */}
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                      Report Title
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={e => setTitle(e.target.value)}
                      className="w-full rounded-lg px-3 py-2 text-xs outline-none"
                      style={{ background: 'var(--bg-elevated)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-primary)' }}
                    />
                  </div>

                  {/* Summary */}
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                      Summary
                    </label>
                    <textarea
                      value={summary}
                      onChange={e => setSummary(e.target.value)}
                      placeholder="Describe the context or key findings..."
                      rows={3}
                      className="w-full rounded-lg px-3 py-2 text-xs outline-none resize-none"
                      style={{ background: 'var(--bg-elevated)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-primary)' }}
                    />
                  </div>

                  {/* Send To */}
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                      Send To
                    </label>
                    <select
                      value={sendTo}
                      onChange={e => setSendTo(e.target.value)}
                      className="w-full rounded-lg px-3 py-2 text-xs outline-none"
                      style={{ background: 'var(--bg-elevated)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-primary)' }}
                    >
                      {recipients.length === 0 && (
                        <option value="" style={{ background: '#0b0f15' }}>No live recipients available</option>
                      )}
                      {recipients.map(r => (
                        <option key={r} value={r} style={{ background: '#0b0f15' }}>{r}</option>
                      ))}
                    </select>
                  </div>

                  {/* Priority */}
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                      Priority
                    </label>
                    <select
                      value={priority}
                      onChange={e => setPriority(e.target.value)}
                      className="w-full rounded-lg px-3 py-2 text-xs outline-none"
                      style={{ background: 'var(--bg-elevated)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-primary)' }}
                    >
                      {PRIORITIES.map(p => (
                        <option key={p} value={p} style={{ background: '#0b0f15' }}>{p}</option>
                      ))}
                    </select>
                  </div>

                  {/* Attach checkbox */}
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="attach-data"
                      checked={attach}
                      onChange={e => setAttach(e.target.checked)}
                      style={{ accentColor: 'var(--accent)' }}
                    />
                    <label htmlFor="attach-data" className="text-xs" style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}>
                      Attach current page data
                    </label>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 py-2 rounded-lg text-xs font-semibold transition-colors"
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2 rounded-lg text-xs font-semibold transition-colors hover:opacity-90"
                      style={{ background: 'rgba(0,191,255,0.15)', border: '1px solid rgba(0,191,255,0.3)', color: 'var(--accent)' }}
                    >
                      Send Report
                    </button>
                  </div>
                </form>
              )}
            </GlassCard>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

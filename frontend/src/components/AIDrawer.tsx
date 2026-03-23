import { motion, AnimatePresence } from 'framer-motion';
import { X, Bot, Zap, ShieldAlert, Target } from 'lucide-react';
import { Z } from '@/styles/zindex';

interface AIDrawerProps {
  open: boolean;
  onClose: () => void;
}

const MITRE_TACTICS = [
  { id: 'TA0001', name: 'Initial Access' },
  { id: 'TA0003', name: 'Persistence' },
  { id: 'TA0040', name: 'Impact' },
];

export default function AIDrawer({ open, onClose }: AIDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: 380, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 380, opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="glass-card rounded-none border-l border-white/[0.06] flex flex-col"
          style={{ width: 380, flexShrink: 0, height: '100%', overflow: 'hidden', zIndex: Z.AI_COPILOT }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.06] flex-shrink-0">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: 'rgba(255,43,43,0.15)' }}
            >
              <Bot size={14} style={{ color: 'var(--accent)' }} />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                EYE AI
              </p>
              <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                EYE Intelligence Engine
              </p>
            </div>
            <button
              onClick={onClose}
              className="ml-auto p-1.5 rounded hover:bg-white/10 transition-colors"
              aria-label="Close AI panel"
            >
              <X size={14} style={{ color: 'var(--text-muted)' }} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Analysis section */}
            <section>
              <div className="flex items-center gap-2 mb-2">
                <ShieldAlert size={13} style={{ color: 'var(--critical)' }} />
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Threat Analysis
                </span>
              </div>
              <div
                className="rounded-lg p-3 text-xs leading-relaxed"
                style={{ background: 'rgba(255,43,43,0.05)', border: '1px solid rgba(255,43,43,0.12)', color: 'var(--text-secondary)' }}
              >
                Elevated threat score driven by correlated brute-force and credential stuffing
                activity from IP block 185.231.44.0/24. Pattern matches APT lateral movement
                playbook. Recommend immediate network isolation of affected assets.
              </div>
            </section>

            {/* Suggested response */}
            <section>
              <div className="flex items-center gap-2 mb-2">
                <Zap size={13} style={{ color: 'var(--medium)' }} />
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Suggested Response
                </span>
              </div>
              <ol className="space-y-1.5">
                {[
                  'Block IP range 185.231.44.0/24 at perimeter firewall',
                  'Force password reset for all accounts on CoffeeCommerce-Web',
                  'Enable enhanced logging on LLM-Host (PowerShell activity)',
                  'Escalate to Incident Response team for containment',
                ].map((step, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <span
                      className="flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold mt-0.5"
                      style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
                    >
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </section>

            {/* MITRE ATT&CK */}
            <section>
              <div className="flex items-center gap-2 mb-2">
                <Target size={13} style={{ color: 'var(--low)' }} />
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  MITRE ATT&amp;CK
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MITRE_TACTICS.map(t => (
                  <span
                    key={t.id}
                    className="px-2 py-0.5 rounded text-[10px] font-mono"
                    style={{ background: 'rgba(77,166,255,0.1)', color: 'var(--low)', border: '1px solid rgba(77,166,255,0.2)' }}
                  >
                    {t.id} · {t.name}
                  </span>
                ))}
              </div>
            </section>
          </div>

          {/* Input */}
          <div className="p-4 border-t border-white/[0.06] flex-shrink-0">
            <div className="relative">
              <input
                type="text"
                placeholder="Ask EYE AI..."
                className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--accent)]/40 transition-colors pr-10"
                style={{ color: 'var(--text-primary)' }}
              />
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-white/10"
                aria-label="Send"
              >
                <Zap size={12} style={{ color: 'var(--accent)' }} />
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

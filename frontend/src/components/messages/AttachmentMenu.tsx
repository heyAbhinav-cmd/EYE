import { motion, AnimatePresence } from 'framer-motion';
import { FolderOpen, Siren, AlertTriangle, Shield, CalendarPlus } from 'lucide-react';

const OPTIONS = [
  { label: 'Attach Case',     icon: FolderOpen,    action: 'case' },
  { label: 'Attach Incident', icon: Siren,         action: 'incident' },
  { label: 'Attach Alert',    icon: AlertTriangle, action: 'alert' },
  { label: 'Attach IOC',      icon: Shield,        action: 'ioc' },
  { label: 'Schedule Call',   icon: CalendarPlus,  action: 'schedule' },
] as const;

type AttachAction = typeof OPTIONS[number]['action'];

interface AttachmentMenuProps {
  open: boolean;
  onSelect: (action: AttachAction) => void;
}

export default function AttachmentMenu({ open, onSelect }: AttachmentMenuProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.12 }}
          className="absolute bottom-full left-0 mb-2 w-52 glass-card rounded-xl overflow-hidden z-40"
          style={{ border: '1px solid rgba(255,255,255,0.1)' }}
        >
          <div className="px-3 py-1.5 border-b border-white/[0.06]">
            <span
              className="text-[9px] font-semibold uppercase tracking-widest"
              style={{ color: 'var(--text-muted)' }}
            >
              Attach
            </span>
          </div>
          {OPTIONS.map(({ label, icon: Icon, action }) => (
            <button
              key={action}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-white/[0.06] transition-colors"
              onMouseDown={(e) => {
                e.preventDefault();
                onSelect(action);
              }}
              style={{
                borderTop: action === 'schedule' ? '1px solid rgba(255,255,255,0.06)' : undefined,
              }}
            >
              <Icon
                size={13}
                style={{
                  color: action === 'schedule' ? 'var(--accent)' : 'var(--text-muted)',
                  flexShrink: 0,
                }}
              />
              <span
                className="text-xs"
                style={{
                  color: action === 'schedule' ? 'var(--accent)' : 'var(--text-secondary)',
                  fontWeight: action === 'schedule' ? 600 : 400,
                }}
              >
                {label}
              </span>
            </button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

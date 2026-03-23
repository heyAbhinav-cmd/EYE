import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Video, Minus, ChevronUp } from 'lucide-react';
import { useMessagesCalendar } from '@/mocks/messages-calendar-store';

function formatDuration(startedAt: string): string {
  const secs = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function LiveCallWidget() {
  const { state, toggleCallMinimised, dismissCall } = useMessagesCalendar();
  const call = state.activeCall;
  const [, tick] = useState(0);

  // Tick every second to update duration
  useEffect(() => {
    if (!call) return;
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [!!call]);

  if (!call) return null;

  return (
    <div
      className="fixed bottom-6 right-6 z-50"
      style={{ pointerEvents: 'auto' }}
    >
      <AnimatePresence mode="wait">
        {call.isMinimised ? (
          /* Pill (minimised) */
          <motion.button
            key="pill"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.15 }}
            onClick={toggleCallMinimised}
            className="flex items-center gap-2 px-4 py-2 rounded-full glass-card hover:bg-white/[0.08] transition-colors"
            style={{ border: '1px solid rgba(192,0,10,0.35)' }}
          >
            {/* Pulsing dot */}
            <span className="relative flex items-center justify-center w-2 h-2">
              <span
                className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping"
                style={{ background: 'var(--accent)' }}
              />
              <span className="relative inline-flex w-2 h-2 rounded-full" style={{ background: 'var(--accent)' }} />
            </span>
            <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              {call.title}
            </span>
            <span className="text-[10px] font-bold" style={{ color: 'var(--accent)' }}>
              LIVE
            </span>
            <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              · {call.participantCount}
            </span>
            <ChevronUp size={12} style={{ color: 'var(--text-muted)' }} />
          </motion.button>
        ) : (
          /* Full card */
          <motion.div
            key="card"
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="glass-card rounded-2xl overflow-hidden"
            style={{
              width: 280,
              border: '1px solid rgba(192,0,10,0.25)',
              boxShadow: '0 0 24px rgba(192,0,10,0.12)',
            }}
          >
            {/* Header bar */}
            <div
              className="px-4 py-2 flex items-center gap-2 border-b border-white/[0.06]"
              style={{ background: 'rgba(192,0,10,0.08)' }}
            >
              {/* Pulsing live dot */}
              <span className="relative flex items-center justify-center w-2 h-2">
                <span
                  className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping"
                  style={{ background: 'var(--accent)' }}
                />
                <span className="relative inline-flex w-2 h-2 rounded-full" style={{ background: 'var(--accent)' }} />
              </span>
              <span className="text-[10px] font-bold tracking-widest" style={{ color: 'var(--accent)' }}>
                LIVE
              </span>
              <span
                className="ml-auto text-[10px] font-mono"
                style={{ color: 'var(--text-muted)' }}
              >
                {formatDuration(call.startedAt)}
              </span>
              <button
                onClick={toggleCallMinimised}
                className="p-1 rounded hover:bg-white/10 transition-colors"
                aria-label="Minimise call widget"
              >
                <Minus size={12} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            {/* Body */}
            <div className="px-4 py-3">
              <p className="text-sm font-semibold mb-0.5 truncate" style={{ color: 'var(--text-primary)' }}>
                {call.title}
              </p>
              {call.linkedIncidentId && (
                <p className="text-[10px] font-mono mb-2" style={{ color: 'var(--accent)' }}>
                  {call.linkedIncidentId}
                </p>
              )}
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {call.participantCount} participants
              </p>
            </div>

            {/* Actions */}
            <div className="px-4 pb-3 flex items-center gap-2">
              <button
                className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-colors hover:opacity-90"
                style={{ background: 'rgba(0,229,255,0.12)', color: '#00E5FF', border: '1px solid rgba(0,229,255,0.25)' }}
              >
                <Video size={12} />
                Open Meet
              </button>
              <button
                onClick={dismissCall}
                className="px-3 py-2 rounded-lg text-xs transition-colors hover:bg-white/[0.08]"
                style={{ color: 'var(--text-muted)', border: '1px solid rgba(255,255,255,0.07)' }}
              >
                End
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

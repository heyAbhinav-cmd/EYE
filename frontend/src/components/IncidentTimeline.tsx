import { AlertTriangle, RefreshCw, MessageSquare, User, Zap } from 'lucide-react';
import type { TimelineEvent } from '@/types/incident';

interface IncidentTimelineProps {
  events: TimelineEvent[];
  loading?: boolean;
}

const TYPE_CONFIG = {
  alert_added:   { icon: AlertTriangle, colour: 'var(--high)',     label: 'Alert added' },
  status_change: { icon: RefreshCw,     colour: 'var(--low)',      label: 'Status change' },
  comment:       { icon: MessageSquare, colour: 'var(--text-secondary)', label: 'Comment' },
  assignment:    { icon: User,          colour: 'var(--medium)',   label: 'Assignment' },
  action:        { icon: Zap,           colour: 'var(--accent)',   label: 'Action' },
} as const;

function formatTs(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit', month: 'short',
    hour: '2-digit', minute: '2-digit',
    hour12: false,
  });
}

export default function IncidentTimeline({ events, loading }: IncidentTimelineProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <div className="w-5 h-5 rounded-full border-2 border-white/10 border-t-[var(--accent)] animate-spin" />
      </div>
    );
  }

  if (events.length === 0) {
    return <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>No timeline events.</p>;
  }

  // Show chronological order (oldest first)
  const sorted = [...events].sort((a, b) => a.timestamp.localeCompare(b.timestamp));

  return (
    <div className="relative">
      {/* Vertical spine */}
      <div
        className="absolute left-[15px] top-0 bottom-0 w-px"
        style={{ background: 'rgba(255,255,255,0.06)' }}
      />
      <div className="space-y-0">
        {sorted.map((ev, i) => {
          const cfg = TYPE_CONFIG[ev.type];
          const Icon = cfg.icon;
          return (
            <div key={i} className="flex items-start gap-3 pb-4 relative">
              {/* Icon bubble */}
              <div
                className="w-[30px] h-[30px] rounded-full flex items-center justify-center flex-shrink-0 relative z-10"
                style={{ background: 'var(--bg-elevated)', border: `1px solid ${cfg.colour}33` }}
              >
                <Icon size={12} style={{ color: cfg.colour }} />
              </div>
              {/* Content */}
              <div className="flex-1 min-w-0 pt-0.5">
                <p className="text-xs leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  {ev.detail}
                </p>
                <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {formatTs(ev.timestamp)}
                  {ev.actorId !== 'system' && (
                    <span> · <span style={{ color: 'var(--text-muted)' }}>{ev.actorId}</span></span>
                  )}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

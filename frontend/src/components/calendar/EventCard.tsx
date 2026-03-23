import { Video, Hash, Link2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { CalendarEvent, SOCTeamMember } from '@/types/messages';

const STATUS_CONFIG = {
  in_progress: {
    label: 'In Progress',
    colour: '#ff6b6b',
    bg: 'rgba(255, 60, 60, 0.2)',
    border: '1px solid rgba(255, 60, 60, 0.4)',
  },
  scheduled: {
    label: 'Scheduled',
    colour: '#6ea8ff',
    bg: 'rgba(80, 120, 255, 0.2)',
    border: '1px solid rgba(80, 120, 255, 0.4)',
  },
  completed: {
    label: 'Completed',
    colour: '#4ade80',
    bg: 'rgba(40, 200, 120, 0.2)',
    border: '1px solid rgba(40, 200, 120, 0.4)',
  },
  pending_review: {
    label: 'Pending Review',
    colour: '#fbbf24',
    bg: 'rgba(255, 190, 50, 0.2)',
    border: '1px solid rgba(255, 190, 50, 0.4)',
  },
};

const SEVERITY_DOT: Record<string, { color: string }> = {
  CRITICAL: { color: '#ef4444' },
  HIGH:     { color: '#f97316' },
  MEDIUM:   { color: '#eab308' },
  LOW:      { color: '#3b82f6' },
};

const AVATAR_COLOURS = ['#c0000a', '#2979FF', '#00897B', '#F57C00', '#7B1FA2'];
function avatarColour(id: string) {
  return AVATAR_COLOURS[id.charCodeAt(id.length - 1) % AVATAR_COLOURS.length];
}
function getInitials(name: string) {
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

const ACCENT_BY_CONV: Record<string, string> = {
  'conv-war-room':     'var(--critical)',
  'conv-soc-ops':      'var(--high)',
  'conv-threat-intel': '#2979FF',
  'conv-leadership':   'var(--medium)',
};

interface EventCardProps {
  event: CalendarEvent;
  attendees: SOCTeamMember[];
  convName?: string;
  selected?: boolean;
  compact?: boolean;
  onClick: () => void;
}

export default function EventCard({
  event,
  attendees,
  convName,
  selected = false,
  compact = false,
  onClick,
}: EventCardProps) {
  const navigate = useNavigate();
  const status = STATUS_CONFIG[event.status] ?? STATUS_CONFIG['scheduled'];
  const accent = (event.linkedConversationId && ACCENT_BY_CONV[event.linkedConversationId]) || '#2979FF';
  const maxAvatars = 3;
  const safeAttendees = attendees || [];
  const extra = Math.max(0, safeAttendees.length - maxAvatars);

  return (
    <div
      onClick={onClick}
      className="rounded-xl p-3 cursor-pointer transition-all duration-150 hover:scale-[1.01]"
      style={{
        background: selected ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.04)',
        border: `1px solid ${selected ? accent : 'rgba(255,255,255,0.08)'}`,
        borderLeft: `3px solid ${accent}`,
        boxShadow: selected ? `0 0 16px ${accent}22` : undefined,
      }}
    >
      {/* Top row: status + meet badge */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <span
          className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase"
          style={{ color: status.colour, background: status.bg, border: status.border }}
        >
          {status.label}
        </span>
        <div
          className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px]"
          style={{ background: 'rgba(0,229,255,0.08)', color: '#00E5FF' }}
        >
          <Video size={8} />
          <span>Meet</span>
        </div>
      </div>

      {/* Severity indicator */}
      {event.severity && SEVERITY_DOT[event.severity] && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
          <span style={{ color: SEVERITY_DOT[event.severity].color, fontSize: 10 }}>●</span>
          <span style={{ fontSize: 9, fontWeight: 700, color: SEVERITY_DOT[event.severity].color, letterSpacing: '0.05em' }}>
            {event.severity}
          </span>
        </div>
      )}

      {/* Title */}
      <p
        className="text-xs font-semibold mb-1 leading-tight"
        style={{ color: 'var(--text-primary)' }}
      >
        {event.title}
      </p>

      {/* Time */}
      <p className="text-[11px] mb-2" style={{ color: 'var(--text-muted)' }}>
        {event.startTime} – {event.endTime}
      </p>

      {!compact && (
        <>
          {/* Linked team */}
          {convName && (
            <button
              onClick={(e) => { e.stopPropagation(); navigate('/collaboration'); }}
              className="flex items-center gap-1 mb-1.5 hover:opacity-80 transition-opacity"
            >
              <Hash size={9} style={{ color: 'var(--text-muted)' }} />
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {convName.replace('#', '')}
              </span>
            </button>
          )}

          {/* Linked incident */}
          {event.linkedIncidentId && (
            <button
              onClick={(e) => { e.stopPropagation(); navigate('/incidents'); }}
              className="flex items-center gap-1 mb-2 hover:opacity-80 transition-opacity"
            >
              <Link2 size={9} style={{ color: accent }} />
              <span className="text-[10px] font-mono font-bold" style={{ color: accent }}>
                {event.linkedIncidentId}
              </span>
            </button>
          )}

          {/* Separator */}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', margin: '6px 0' }} />

          {/* Attendee stack */}
          <div className="flex items-center gap-1 mt-1">
            <div className="flex -space-x-1.5">
              {safeAttendees.slice(0, maxAvatars).map((u) => (
                <div
                  key={u.id}
                  title={u.name}
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold text-white ring-1"
                  style={{ background: avatarColour(u.id) }}
                >
                  {getInitials(u.name)}
                </div>
              ))}
              {extra > 0 && (
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold ring-1"
                  style={{ background: 'rgba(255,255,255,0.12)', color: 'var(--text-muted)' }}
                >
                  +{extra}
                </div>
              )}
            </div>
            <span className="text-[10px] ml-1" style={{ color: 'var(--text-muted)' }}>
              {attendees.length} attendees
            </span>
          </div>
        </>
      )}
    </div>
  );
}

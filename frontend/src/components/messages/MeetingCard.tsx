import { Video, Clock, ExternalLink } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { useMessagesCalendar } from '@/mocks/messages-calendar-store';

interface MeetingCardProps {
  content: string;
  linkedEntityId?: string;
}

// Parse: "War Room Call Scheduled — 14:30–15:00 — Team: Incident War Room — Join Google Meet"
// Or generic: "<title> — <time> — ..."
function parseContent(content: string) {
  const parts = content.split(' — ');
  const timePart = parts.find((p) => /\d{2}:\d{2}/.test(p));
  const teamPart = parts.find((p) => p.startsWith('Team:'));
  return {
    title: parts[0] ?? '',
    time: timePart ?? '',
    team: teamPart?.replace('Team: ', '') ?? '',
  };
}

export default function MeetingCard({ content, linkedEntityId }: MeetingCardProps) {
  const { title, time, team } = parseContent(content);
  const { state } = useMessagesCalendar();

  const event = linkedEntityId
    ? state.calendarEvents.find((e) => e.id === linkedEntityId)
    : undefined;

  const attendeeCount = event?.attendeeIds.length ?? 0;

  return (
    <GlassCard className="rounded-xl p-3 max-w-sm">
      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <div
          className="w-6 h-6 rounded flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(0,229,255,0.12)' }}
        >
          <Video size={12} style={{ color: '#00E5FF' }} />
        </div>
        <span
          className="text-[10px] font-semibold uppercase tracking-widest"
          style={{ color: '#00E5FF' }}
        >
          Meeting Scheduled
        </span>
      </div>

      {/* Title */}
      <p className="text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
        {title.replace(' Scheduled', '')}
      </p>

      {/* Meta */}
      <div className="flex items-center gap-3 mb-3 flex-wrap">
        {time && (
          <div className="flex items-center gap-1">
            <Clock size={11} style={{ color: 'var(--text-muted)' }} />
            <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              {time}
            </span>
          </div>
        )}
        {team && (
          <div className="flex items-center gap-1">
            <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              {team}
            </span>
          </div>
        )}
        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          {attendeeCount} attendees
        </span>
      </div>

      {/* Join button */}
      <button
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors hover:opacity-90"
        style={{ background: 'rgba(0,229,255,0.15)', color: '#00E5FF', border: '1px solid rgba(0,229,255,0.3)' }}
      >
        <ExternalLink size={11} />
        Join Google Meet
      </button>
    </GlassCard>
  );
}

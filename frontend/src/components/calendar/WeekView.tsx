import type { CalendarEvent, SOCTeamMember } from '@/types/messages';
import EventCard from './EventCard';

function getWeekDays(referenceDate: Date): Date[] {
  const d = new Date(referenceDate);
  // Shift to Monday
  const day = d.getDay(); // 0 = Sun
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return Array.from({ length: 7 }, (_, i) => {
    const dd = new Date(d);
    dd.setDate(d.getDate() + i);
    return dd;
  });
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface WeekViewProps {
  events: CalendarEvent[];
  getUserById: (id: string) => SOCTeamMember | undefined;
  getConvName: (id: string) => string | undefined;
  selectedEventId: string | null;
  onSelectEvent: (id: string) => void;
}

export default function WeekView({
  events,
  getUserById,
  getConvName,
  selectedEventId,
  onSelectEvent,
}: WeekViewProps) {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const weekDays = getWeekDays(today);

  return (
    <div className="flex-1 overflow-hidden flex flex-col">
      {/* Day headers */}
      <div className="grid grid-cols-7 border-b border-white/[0.06] flex-shrink-0">
        {weekDays.map((day, i) => {
          const dateStr = day.toISOString().slice(0, 10);
          const isToday = dateStr === todayStr;
          return (
            <div
              key={i}
              className="py-3 px-2 text-center border-r border-white/[0.04] last:border-r-0"
            >
              <p
                className="text-[10px] font-semibold uppercase tracking-widest mb-1"
                style={{ color: 'var(--text-muted)' }}
              >
                {DAY_LABELS[i]}
              </p>
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold mx-auto"
                style={{
                  background: isToday ? 'var(--accent)' : 'transparent',
                  color: isToday ? 'white' : 'var(--text-secondary)',
                }}
              >
                {day.getDate()}
              </div>
            </div>
          );
        })}
      </div>

      {/* Day columns with events */}
      <div className="grid grid-cols-7 flex-1 overflow-y-auto">
        {weekDays.map((day, i) => {
          const dateStr = day.toISOString().slice(0, 10);
          const isToday = dateStr === todayStr;
          const dayEvents = (events || [])
            .filter((e) => e.date === dateStr)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));

          return (
            <div
              key={i}
              className="border-r border-white/[0.04] last:border-r-0 p-2 space-y-2 min-h-0"
              style={{
                background: isToday ? 'rgba(255,255,255,0.015)' : undefined,
              }}
            >
              {dayEvents.length === 0 ? (
                <div className="h-16 flex items-center justify-center">
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)', opacity: 0.4 }}>
                    —
                  </span>
                </div>
              ) : (
                dayEvents.map((event) => {
                  const attendees = (event.attendeeIds || [])
                    .map((id) => getUserById(id))
                    .filter(Boolean) as SOCTeamMember[];
                  const convName = event.linkedConversationId
                    ? getConvName(event.linkedConversationId)
                    : undefined;
                  return (
                    <EventCard
                      key={event.id}
                      event={event}
                      attendees={attendees}
                      convName={convName}
                      selected={selectedEventId === event.id}
                      compact
                      onClick={() => onSelectEvent(event.id)}
                    />
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

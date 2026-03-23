import { useState, useRef, useEffect } from 'react';
import type { CalendarEvent, SOCTeamMember } from '@/types/messages';
import EventCard from './EventCard';
import { HOUR_PX, CALENDAR_HOUR_START, CALENDAR_HOUR_END } from '@/constants/calendar';
import { Z } from '@/styles/zindex';

function timeToY(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h - CALENDAR_HOUR_START) * HOUR_PX + (m / 60) * HOUR_PX;
}

function durationToPx(minutes: number): number {
  return (minutes / 60) * HOUR_PX;
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

interface PositionedEvent {
  event: CalendarEvent;
  width: string;
  left: string;
}

function resolveCollisions(events: CalendarEvent[]): PositionedEvent[] {
  // Convert startTime "HH:MM" to minutes from CALENDAR_HOUR_START
  const withMinutes = (events || []).map(e => {
    const [h, m] = e.startTime.split(':').map(Number);
    const startMinutes = (h - CALENDAR_HOUR_START) * 60 + m;
    return { event: e, startMinutes };
  }).sort((a, b) => a.startMinutes - b.startMinutes);

  const columns: Array<{ event: CalendarEvent; startMinutes: number; endMinutes: number }[]> = [];

  withMinutes.forEach(({ event, startMinutes }) => {
    const endMinutes = startMinutes + event.durationMinutes;
    let placed = false;
    for (const col of columns) {
      const last = col[col.length - 1];
      if (startMinutes >= last.endMinutes) {
        col.push({ event, startMinutes, endMinutes });
        placed = true;
        break;
      }
    }
    if (!placed) columns.push([{ event, startMinutes, endMinutes }]);
  });

  const totalCols = columns.length || 1;
  const result: PositionedEvent[] = [];
  columns.forEach((col, colIndex) => {
    col.forEach(({ event }) => {
      result.push({
        event,
        width: `${Math.floor(100 / totalCols)}%`,
        left: `${Math.floor((colIndex * 100) / totalCols)}%`,
      });
    });
  });
  return result;
}

interface AgendaViewProps {
  events: CalendarEvent[];
  getUserById: (id: string) => SOCTeamMember | undefined;
  getConvName: (id: string) => string | undefined;
  selectedEventId: string | null;
  onSelectEvent: (id: string) => void;
}

export default function AgendaView({
  events,
  getUserById,
  getConvName,
  selectedEventId,
  onSelectEvent,
}: AgendaViewProps) {
  const totalHours = CALENDAR_HOUR_END - CALENDAR_HOUR_START;
  const totalHeight = totalHours * HOUR_PX;
  const nowRef = useRef<HTMLDivElement>(null);

  // Live current time state
  const [nowY, setNowY] = useState(() => {
    const n = new Date();
    return timeToY(`${pad2(n.getHours())}:${pad2(n.getMinutes())}`);
  });
  const [nowInRange, setNowInRange] = useState(() => {
    const n = new Date();
    return n.getHours() >= CALENDAR_HOUR_START && n.getHours() < CALENDAR_HOUR_END;
  });

  useEffect(() => {
    const update = () => {
      const n = new Date();
      setNowY(timeToY(`${pad2(n.getHours())}:${pad2(n.getMinutes())}`));
      setNowInRange(n.getHours() >= CALENDAR_HOUR_START && n.getHours() < CALENDAR_HOUR_END);
    };
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, []);

  // Scroll to current time on mount
  useEffect(() => {
    if (nowRef.current) {
      nowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  const hours = Array.from({ length: totalHours }, (_, i) => CALENDAR_HOUR_START + i);

  return (
    <div className="flex-1 overflow-y-auto">
      <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', minHeight: totalHeight + 32 }}>
        {/* Column 1: Time axis — fixed, never overlapped */}
        <div style={{ position: 'relative', pointerEvents: 'none' }}>
          {hours.map((h) => (
            <div
              key={h}
              style={{
                position: 'absolute',
                top: (h - CALENDAR_HOUR_START) * HOUR_PX - 8,
                right: 8,
                height: HOUR_PX,
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'flex-end',
              }}
            >
              <span style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--text-muted)' }}>
                {pad2(h)}:00
              </span>
            </div>
          ))}
        </div>

        {/* Column 2: Event canvas — all events render ONLY here */}
        <div style={{ position: 'relative', borderLeft: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
          {/* Hour grid lines */}
          {hours.map((h) => (
            <div
              key={h}
              style={{
                position: 'absolute',
                top: (h - CALENDAR_HOUR_START) * HOUR_PX,
                left: 0,
                right: 0,
                height: 1,
                background: 'rgba(255,255,255,0.05)',
              }}
            />
          ))}

          {/* Half-hour tick lines */}
          {hours.map((h) => (
            <div
              key={`${h}-half`}
              style={{
                position: 'absolute',
                top: (h - CALENDAR_HOUR_START) * HOUR_PX + HOUR_PX / 2,
                left: 0,
                right: 0,
                height: 1,
                background: 'rgba(255,255,255,0.025)',
              }}
            />
          ))}

          {/* Current time indicator */}
          {nowInRange && (
            <div
              ref={nowRef}
              style={{
                position: 'absolute',
                top: nowY,
                left: 0,
                right: 0,
                zIndex: Z.STICKY,
                display: 'flex',
                alignItems: 'center',
                pointerEvents: 'none',
              }}
            >
              <div style={{
                width: 10, height: 10,
                borderRadius: '50%',
                background: '#ef4444',
                boxShadow: '0 0 6px rgba(239,68,68,0.8)',
                flexShrink: 0,
                marginLeft: -5,
              }} />
              <div style={{
                flex: 1,
                height: 1,
                background: 'linear-gradient(90deg, #ef4444, rgba(239,68,68,0.2))',
              }} />
            </div>
          )}

          {/* Event cards — with collision detection */}
          {resolveCollisions(events).map(({ event, width, left }) => {
            const top = timeToY(event.startTime);
            const height = Math.max(durationToPx(event.durationMinutes), 48);
            const attendees = (event.attendeeIds || [])
              .map((id) => getUserById(id))
              .filter(Boolean) as SOCTeamMember[];
            const convName = event.linkedConversationId
              ? getConvName(event.linkedConversationId)
              : undefined;

            return (
              <div
                key={event.id}
                style={{ position: 'absolute', top, height, left: `calc(${left} + 4px)`, width: `calc(${width} - 8px)` }}
              >
                <div style={{ height: '100%' }}>
                  <EventCard
                    event={event}
                    attendees={attendees}
                    convName={convName}
                    selected={selectedEventId === event.id}
                    compact={height < 80}
                    onClick={() => onSelectEvent(event.id)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

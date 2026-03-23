import { useState, useMemo, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import MockToggle from '@/components/ui/MockToggle';
import GenerateReportButton from '@/components/ui/GenerateReportButton';
import { hasMinimumRole } from '@/services/authService';
import { showConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Z } from '@/styles/zindex';
import { apiFetch } from '@/utils/mockConfig';
import { normaliseEventList } from '@/utils/stabiliser';

type ViewMode = 'month' | 'week' | 'day';

interface SOCEvent {
  id: string;
  title: string;
  type: string;
  date: string;     // YYYY-MM-DD
  time: string;     // HH:MM
  duration: number; // minutes
  color: string;
  assignedTo?: string;
  description?: string;
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly';
  visibility?: 'all' | 'clearance-b' | 'clearance-a';
}


const EVENT_TYPES = ['shift', 'incident-review', 'scan', 'maintenance', 'meeting', 'other'];
const ANALYSTS = ['Alice Morgan', 'James Wright', 'Sarah Chen', 'David Okafor', 'Emma Patel'];

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ─── Add Event Modal ───────────────────────────────────────────────────────

interface AddEventModalProps {
  onClose: () => void;
  onAdded: (ev: SOCEvent) => void;
  defaultDate?: string;
}

function AddEventModal({ onClose, onAdded, defaultDate }: AddEventModalProps) {
  const [form, setForm] = useState({
    title: '', type: 'meeting', date: defaultDate ?? '2026-03-17', time: '09:00',
    duration: 60, assignedTo: ANALYSTS[0], description: '',
    recurrence: 'none' as SOCEvent['recurrence'], visibility: 'all' as SOCEvent['visibility'],
  });

  function submit() {
    if (!form.title.trim()) return;
    const ev: SOCEvent = {
      id: `evt-${Date.now()}`,
      title: form.title, type: form.type, date: form.date, time: form.time,
      duration: form.duration, color: '#22c55e',
      assignedTo: form.assignedTo, description: form.description || undefined,
      recurrence: form.recurrence, visibility: form.visibility,
    };
    onAdded(ev);
    onClose();
  }

  const inputStyle: React.CSSProperties = { width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '7px 10px', fontSize: 11, color: 'var(--text-primary)', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' };
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 5 };

  return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'rgba(0,0,0,0.75)', zIndex: Z.MODALS }} onClick={onClose}>
      <div style={{ background: 'rgba(8,13,18,0.97)', backdropFilter: 'blur(20px)', border: '1px solid rgba(0,191,255,0.2)', borderRadius: 12, padding: 24, width: 400, maxHeight: '85vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Add Event</p>
          <button onClick={onClose} style={{ padding: 5, borderRadius: 5, cursor: 'pointer', background: 'transparent', border: 'none', color: 'var(--text-muted)' }}><X size={14} /></button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={labelStyle}>Title</label>
            <input style={inputStyle} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Event title" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>Type</label>
              <select style={{ ...inputStyle, colorScheme: 'dark' }} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                {EVENT_TYPES.map(t => <option key={t} value={t} style={{ background: '#0b0f15' }}>{t}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Date</label>
              <input type="date" style={{ ...inputStyle, colorScheme: 'dark' }} value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            </div>
            <div>
              <label style={labelStyle}>Time</label>
              <input type="time" style={{ ...inputStyle, colorScheme: 'dark' }} value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} />
            </div>
            <div>
              <label style={labelStyle}>Duration</label>
              <select style={{ ...inputStyle, colorScheme: 'dark' }} value={form.duration} onChange={e => setForm(f => ({ ...f, duration: Number(e.target.value) }))}>
                {[30, 60, 90, 120, 180, 240].map(d => <option key={d} value={d} style={{ background: '#0b0f15' }}>{d < 60 ? `${d}min` : `${d / 60}hr`}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label style={labelStyle}>Assigned To</label>
            <select style={{ ...inputStyle, colorScheme: 'dark' }} value={form.assignedTo} onChange={e => setForm(f => ({ ...f, assignedTo: e.target.value }))}>
              {ANALYSTS.map(a => <option key={a} value={a} style={{ background: '#0b0f15' }}>{a}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Description</label>
            <textarea style={{ ...inputStyle, resize: 'none' }} rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional notes..." />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>Recurrence</label>
              <select style={{ ...inputStyle, colorScheme: 'dark' }} value={form.recurrence} onChange={e => setForm(f => ({ ...f, recurrence: e.target.value as SOCEvent['recurrence'] }))}>
                {['none', 'daily', 'weekly', 'monthly'].map(r => <option key={r} value={r} style={{ background: '#0b0f15' }}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Visibility</label>
              <select style={{ ...inputStyle, colorScheme: 'dark' }} value={form.visibility} onChange={e => setForm(f => ({ ...f, visibility: e.target.value as SOCEvent['visibility'] }))}>
                <option value="all" style={{ background: '#0b0f15' }}>All</option>
                <option value="clearance-b" style={{ background: '#0b0f15' }}>Clearance B+</option>
                <option value="clearance-a" style={{ background: '#0b0f15' }}>A only</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <button onClick={onClose} style={{ flex: 1, padding: '8px', borderRadius: 8, fontSize: 11, cursor: 'pointer', border: '1px solid rgba(255,255,255,0.08)', background: 'transparent', color: 'var(--text-secondary)' }}>Cancel</button>
            <button onClick={submit} disabled={!form.title.trim()} style={{ flex: 1, padding: '8px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', background: 'linear-gradient(135deg, var(--accent), #a00)', color: '#fff', border: 'none', opacity: !form.title.trim() ? 0.5 : 1 }}>Add Event</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Event Detail Popup ────────────────────────────────────────────────────

interface EventPopupProps {
  event: SOCEvent;
  onClose: () => void;
  onDelete: (id: string) => void;
}

function EventPopup({ event, onClose, onDelete }: EventPopupProps) {
  const canEdit = hasMinimumRole('B');

  async function handleDelete() {
    const confirmed = await showConfirmDialog({ title: 'Delete Event', message: `Delete "${event.title}"?`, confirmLabel: 'Delete', variant: 'destructive' });
    if (confirmed) { onDelete(event.id); onClose(); }
  }

  const typeColor = (t: string) => {
    if (t === 'incident-review') return 'var(--critical)';
    if (t === 'maintenance') return 'var(--high)';
    if (t === 'meeting') return '#22c55e';
    if (t === 'shift') return '#7c3aed';
    if (t === 'scan') return '#4a9eff';
    return 'var(--text-muted)';
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: Z.MODALS - 100 }} onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        style={{
          position: 'absolute', top: '20%', left: '50%', transform: 'translateX(-50%)',
          width: 320, padding: 18, borderRadius: 12,
          background: 'rgba(8,13,18,0.97)', backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{event.title}</p>
            <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 4, textTransform: 'uppercase', background: `${typeColor(event.type)}22`, color: typeColor(event.type) }}>{event.type}</span>
          </div>
          <button onClick={onClose} style={{ padding: 4, borderRadius: 5, cursor: 'pointer', background: 'transparent', border: 'none', color: 'var(--text-muted)' }}><X size={13} /></button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11 }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <span style={{ color: 'var(--text-muted)', minWidth: 70 }}>Time</span>
            <span style={{ color: 'var(--text-secondary)' }}>{event.time}</span>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <span style={{ color: 'var(--text-muted)', minWidth: 70 }}>Duration</span>
            <span style={{ color: 'var(--text-secondary)' }}>{event.duration < 60 ? `${event.duration}min` : `${event.duration / 60}hr`}</span>
          </div>
          {event.assignedTo && (
            <div style={{ display: 'flex', gap: 10 }}>
              <span style={{ color: 'var(--text-muted)', minWidth: 70 }}>Assigned</span>
              <span style={{ color: 'var(--text-secondary)' }}>{event.assignedTo}</span>
            </div>
          )}
          {event.description && (
            <div style={{ display: 'flex', gap: 10 }}>
              <span style={{ color: 'var(--text-muted)', minWidth: 70 }}>Notes</span>
              <span style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>{event.description}</span>
            </div>
          )}
        </div>
        {canEdit && (
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <button style={{ flex: 1, padding: '6px', borderRadius: 6, fontSize: 10, fontWeight: 600, cursor: 'pointer', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
              Edit
            </button>
            <button onClick={handleDelete} style={{ flex: 1, padding: '6px', borderRadius: 6, fontSize: 10, fontWeight: 600, cursor: 'pointer', border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.08)', color: 'var(--critical)' }}>
              Delete
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

// ─── Month View ────────────────────────────────────────────────────────────

interface MonthViewProps {
  events: SOCEvent[];
  currentDate: Date;
  onSelectEvent: (ev: SOCEvent) => void;
  onSelectDay: (date: string) => void;
}

function MonthView({ events, currentDate, onSelectEvent, onSelectDay }: MonthViewProps) {
  const TODAY = '2026-03-17';

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // First day of month (0=Sun, 1=Mon...)
  const firstDay = new Date(year, month, 1).getDay();
  // Adjust to Mon-based: 0=Mon
  const startOffset = (firstDay === 0 ? 6 : firstDay - 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const cells: Array<{ date: string; current: boolean }> = [];
  // Prev month padding
  for (let i = startOffset - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    const m = month - 1 < 0 ? 11 : month - 1;
    const y = month - 1 < 0 ? year - 1 : year;
    cells.push({ date: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, current: false });
  }
  // Current month
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ date: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, current: true });
  }
  // Next month padding
  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) {
    const m = month + 1 > 11 ? 0 : month + 1;
    const y = month + 1 > 11 ? year + 1 : year;
    cells.push({ date: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, current: false });
  }

  const eventsByDate = useMemo(() => {
    const map: Record<string, SOCEvent[]> = {};
    events.forEach(e => {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    });
    return map;
  }, [events]);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      {/* Day headers */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        {DAY_NAMES.map(d => (
          <div key={d} style={{ padding: '8px 0', textAlign: 'center', fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{d}</div>
        ))}
      </div>
      {/* Calendar grid */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gridTemplateRows: 'repeat(6, 1fr)', overflow: 'hidden' }}>
        {cells.map((cell, idx) => {
          const dayEvents = eventsByDate[cell.date] ?? [];
          const isToday = cell.date === TODAY;
          return (
            <div key={idx}
              onClick={() => cell.current && onSelectDay(cell.date)}
              style={{
                border: '1px solid rgba(255,255,255,0.04)', padding: '6px 8px', overflow: 'hidden',
                background: isToday ? 'rgba(0,191,255,0.05)' : 'transparent',
                outline: isToday ? '2px solid rgba(0,191,255,0.35)' : 'none',
                outlineOffset: -1, cursor: cell.current ? 'pointer' : 'default',
                opacity: cell.current ? 1 : 0.3,
              }}
              onMouseEnter={e => cell.current && (e.currentTarget.style.background = isToday ? 'rgba(0,191,255,0.08)' : 'rgba(255,255,255,0.02)')}
              onMouseLeave={e => (e.currentTarget.style.background = isToday ? 'rgba(0,191,255,0.05)' : 'transparent')}
            >
              <span style={{ fontSize: 11, fontWeight: isToday ? 700 : 400, color: isToday ? 'var(--accent)' : 'var(--text-secondary)', display: 'block', marginBottom: 3 }}>
                {parseInt(cell.date.split('-')[2])}
              </span>
              {dayEvents.slice(0, 3).map(ev => (
                <div key={ev.id}
                  onClick={e => { e.stopPropagation(); onSelectEvent(ev); }}
                  style={{
                    fontSize: 9, fontWeight: 600, padding: '1px 5px', borderRadius: 3, marginBottom: 2,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    background: ev.color === 'var(--critical)' ? 'rgba(239,68,68,0.2)' : ev.color === 'var(--high)' ? 'rgba(249,115,22,0.2)' : 'rgba(255,255,255,0.1)',
                    color: (ev.color || '').startsWith('var') ? ev.color : ev.color,
                    border: '1px solid rgba(255,255,255,0.1)',
                  }}
                  title={ev.title}>
                  {ev.time} {ev.title}
                </div>
              ))}
              {dayEvents.length > 3 && <span style={{ fontSize: 8, color: 'var(--text-muted)' }}>+{dayEvents.length - 3} more</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Week View ─────────────────────────────────────────────────────────────

interface WeekViewProps {
  events: SOCEvent[];
  weekStart: Date;
  onSelectEvent: (ev: SOCEvent) => void;
}

function WeekView({ events, weekStart, onSelectEvent }: WeekViewProps) {
  const TODAY = '2026-03-17';
  const HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 06:00 - 22:00
  const currentHour = new Date().getHours();

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return {
        date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
        label: `${DAY_NAMES[i]} ${d.getDate()}`,
      };
    });
  }, [weekStart]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, SOCEvent[]> = {};
    events.forEach(e => {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    });
    return map;
  }, [events]);

  return (
    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      {/* Header */}
      <div style={{ display: 'grid', gridTemplateColumns: '50px repeat(7, 1fr)', borderBottom: '1px solid rgba(255,255,255,0.06)', position: 'sticky', top: 0, background: 'rgba(8,13,18,0.95)', zIndex: 10 }}>
        <div />
        {weekDays.map(d => (
          <div key={d.date} style={{ padding: '8px 4px', textAlign: 'center', fontSize: 10, fontWeight: 700, color: d.date === TODAY ? 'var(--accent)' : 'var(--text-muted)', textTransform: 'uppercase', borderLeft: '1px solid rgba(255,255,255,0.04)' }}>{d.label}</div>
        ))}
      </div>
      {/* Hour rows */}
      {HOURS.map(h => (
        <div key={h} style={{ display: 'grid', gridTemplateColumns: '50px repeat(7, 1fr)', borderBottom: '1px solid rgba(255,255,255,0.04)', minHeight: 48, position: 'relative' }}>
          <div style={{ fontSize: 9, color: 'var(--text-muted)', padding: '4px 6px', textAlign: 'right', flexShrink: 0 }}>{String(h).padStart(2, '0')}:00</div>
          {weekDays.map(d => {
            const dayEvs = (eventsByDate[d.date] ?? []).filter(e => parseInt(e.time.split(':')[0]) === h);
            return (
              <div key={d.date} style={{ borderLeft: '1px solid rgba(255,255,255,0.04)', padding: '2px 3px', position: 'relative' }}>
                {/* Current time indicator */}
                {d.date === TODAY && h === currentHour && (
                  <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 2, background: 'var(--critical)', zIndex: 2 }} />
                )}
                {dayEvs.map(ev => (
                  <div key={ev.id} onClick={() => onSelectEvent(ev)}
                    style={{
                      fontSize: 9, fontWeight: 600, padding: '2px 5px', borderRadius: 3, marginBottom: 2, cursor: 'pointer',
                      background: ev.color === 'var(--critical)' ? 'rgba(239,68,68,0.2)' : ev.color === 'var(--high)' ? 'rgba(249,115,22,0.2)' : ev.color.startsWith('#') ? `${ev.color}33` : 'rgba(255,255,255,0.1)',
                      color: ev.color.startsWith('var') ? ev.color : ev.color,
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                    {ev.time} {ev.title}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ─── Day View ──────────────────────────────────────────────────────────────

interface DayViewProps {
  events: SOCEvent[];
  date: string;
  onSelectEvent: (ev: SOCEvent) => void;
  onAddEvent: (date: string) => void;
}

function DayView({ events, date, onSelectEvent, onAddEvent }: DayViewProps) {
  const HOURS = Array.from({ length: 17 }, (_, i) => i + 6);
  const dayEvents = events.filter(e => e.date === date);

  if (dayEvents.length === 0) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No events scheduled for this day.</p>
        <button onClick={() => onAddEvent(date)} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, padding: '7px 16px', borderRadius: 8, cursor: 'pointer', border: '1px solid rgba(0,191,255,0.3)', background: 'rgba(0,191,255,0.08)', color: 'var(--accent)' }}>
          <Plus size={13} /> Add Event
        </button>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, overflowY: 'auto' }}>
      {HOURS.map(h => {
        const hourEvents = dayEvents.filter(e => parseInt(e.time.split(':')[0]) === h);
        return (
          <div key={h} style={{ display: 'flex', gap: 12, padding: '8px 16px', borderBottom: '1px solid rgba(255,255,255,0.04)', minHeight: 48 }}>
            <span style={{ fontSize: 10, color: 'var(--text-muted)', minWidth: 40, textAlign: 'right' }}>{String(h).padStart(2, '0')}:00</span>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {hourEvents.map(ev => (
                <div key={ev.id} onClick={() => onSelectEvent(ev)}
                  style={{
                    padding: '6px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 11, fontWeight: 600,
                    background: ev.color === 'var(--critical)' ? 'rgba(239,68,68,0.12)' : ev.color === 'var(--high)' ? 'rgba(249,115,22,0.12)' : ev.color.startsWith('#') ? `${ev.color}22` : 'rgba(255,255,255,0.06)',
                    color: ev.color.startsWith('var') ? ev.color : ev.color,
                    border: `1px solid ${ev.color.startsWith('var') ? ev.color.replace('var(--critical)', 'rgba(239,68,68,0.25)').replace('var(--high)', 'rgba(249,115,22,0.25)') : 'rgba(255,255,255,0.1)'}`,
                  }}>
                  {ev.title} — {ev.time} ({ev.duration < 60 ? `${ev.duration}min` : `${ev.duration / 60}hr`})
                  {ev.assignedTo && <span style={{ marginLeft: 8, fontSize: 9, fontWeight: 400, color: 'var(--text-muted)' }}>{ev.assignedTo}</span>}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Calendar Component ───────────────────────────────────────────────

export default function Calendar() {
  const canAdd = hasMinimumRole('D');
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [currentDate, setCurrentDate] = useState(new Date('2026-03-17'));
  const [events, setEvents] = useState<SOCEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<SOCEvent | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalDate, setAddModalDate] = useState<string | undefined>(undefined);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    function load() {
      apiFetch<unknown>('calendar', '/api/v1/calendar/events')
        .then((r) => setEvents(normaliseEventList(r).data as unknown as SOCEvent[]))
        .catch(() => setEvents([]));
    }
    load();
    const handler = () => load();
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, []);

  // Week start (Monday of current week)
  const weekStart = useMemo(() => {
    const d = new Date(currentDate);
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day; // Monday
    d.setDate(d.getDate() + diff);
    return d;
  }, [currentDate]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function handlePrev() {
    const d = new Date(currentDate);
    if (viewMode === 'month') d.setMonth(d.getMonth() - 1);
    else if (viewMode === 'week') d.setDate(d.getDate() - 7);
    else d.setDate(d.getDate() - 1);
    setCurrentDate(d);
  }

  function handleNext() {
    const d = new Date(currentDate);
    if (viewMode === 'month') d.setMonth(d.getMonth() + 1);
    else if (viewMode === 'week') d.setDate(d.getDate() + 7);
    else d.setDate(d.getDate() + 1);
    setCurrentDate(d);
  }

  function handleAddEvent(ev: SOCEvent) {
    setEvents(prev => [...prev, ev]);
    showToast(`Event "${ev.title}" added.`);
  }

  function handleDeleteEvent(id: string) {
    setEvents(prev => prev.filter(e => e.id !== id));
    showToast('Event deleted.');
  }

  function openAddModal(date?: string) {
    setAddModalDate(date);
    setAddModalOpen(true);
  }

  // Title for navigation bar
  const navTitle = useMemo(() => {
    if (viewMode === 'month') return `${MONTH_NAMES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    if (viewMode === 'week') {
      const ws = new Date(weekStart);
      const we = new Date(weekStart);
      we.setDate(we.getDate() + 6);
      return `${ws.getDate()} – ${we.getDate()} ${MONTH_NAMES[ws.getMonth()]} ${ws.getFullYear()}`;
    }
    return `${currentDate.getDate()} ${MONTH_NAMES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
  }, [viewMode, currentDate, weekStart]);

  // Day view events date
  const dayViewDate = useMemo(() => {
    const y = currentDate.getFullYear();
    const m = String(currentDate.getMonth() + 1).padStart(2, '0');
    const d = String(currentDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [currentDate]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', color: 'var(--text-primary)' }}>
      {/* Top bar */}
      <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.015)', flexWrap: 'wrap' }}>
        <h1 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginRight: 4 }}>Calendar</h1>

        {/* View toggle */}
        <div style={{ display: 'flex', borderRadius: 8, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)' }}>
          {(['month', 'week', 'day'] as ViewMode[]).map(v => (
            <button key={v} onClick={() => setViewMode(v)}
              style={{ padding: '5px 12px', fontSize: 10, fontWeight: 600, cursor: 'pointer', border: 'none', textTransform: 'capitalize', background: viewMode === v ? 'rgba(0,191,255,0.15)' : 'rgba(255,255,255,0.03)', color: viewMode === v ? 'var(--accent)' : 'var(--text-muted)', transition: 'all 0.15s' }}>
              {v}
            </button>
          ))}
        </div>

        {/* Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button onClick={handlePrev} style={{ padding: 5, borderRadius: 6, cursor: 'pointer', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-muted)' }}><ChevronLeft size={13} /></button>
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', minWidth: 180, textAlign: 'center' }}>{navTitle}</span>
          <button onClick={handleNext} style={{ padding: 5, borderRadius: 6, cursor: 'pointer', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-muted)' }}><ChevronRight size={13} /></button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
          <GenerateReportButton pageTitle="Calendar" />
          <MockToggle page="calendar" />
          {canAdd && (
            <button onClick={() => openAddModal()} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', background: 'linear-gradient(135deg, var(--accent), #a00)', color: '#fff', border: 'none' }}>
              <Plus size={12} /> Add Event
            </button>
          )}
        </div>
      </div>

      {/* Calendar content */}
      <div className="glass-card" style={{ borderRadius: 0, border: 'none', flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {viewMode === 'month' && (
          <MonthView
            events={events}
            currentDate={currentDate}
            onSelectEvent={setSelectedEvent}
            onSelectDay={(date) => { setCurrentDate(new Date(date)); if (viewMode === 'month') { setSelectedDay(date); } }}
          />
        )}
        {viewMode === 'week' && (
          <WeekView events={events} weekStart={weekStart} onSelectEvent={setSelectedEvent} />
        )}
        {viewMode === 'day' && (
          <DayView events={events} date={dayViewDate} onSelectEvent={setSelectedEvent} onAddEvent={openAddModal} />
        )}
      </div>

      {/* Selected day events (month view) */}
      {viewMode === 'month' && selectedDay && (
        <div style={{ flexShrink: 0, padding: '10px 16px', borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.01)' }}>
          <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
            {selectedDay} — {events.filter(e => e.date === selectedDay).length} event{events.filter(e => e.date === selectedDay).length !== 1 ? 's' : ''}
          </p>
          {events.filter(e => e.date === selectedDay).length === 0 ? (
            <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>No events scheduled for this day.</p>
          ) : (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {events.filter(e => e.date === selectedDay).map(ev => (
                <button key={ev.id} onClick={() => setSelectedEvent(ev)}
                  style={{ fontSize: 10, fontWeight: 600, padding: '4px 10px', borderRadius: 6, cursor: 'pointer', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}>
                  {ev.time} {ev.title}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Event detail popup */}
      <AnimatePresence>
        {selectedEvent && (
          <EventPopup
            event={selectedEvent}
            onClose={() => setSelectedEvent(null)}
            onDelete={handleDeleteEvent}
          />
        )}
      </AnimatePresence>

      {/* Add Event Modal */}
      {addModalOpen && (
        <AddEventModal
          onClose={() => setAddModalOpen(false)}
          onAdded={handleAddEvent}
          defaultDate={addModalDate}
        />
      )}

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
            style={{ position: 'fixed', bottom: 24, right: 24, padding: '10px 16px', borderRadius: 10, fontSize: 12, fontWeight: 600, background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)', color: '#22c55e', zIndex: Z.TOASTS, backdropFilter: 'blur(12px)' }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Video } from 'lucide-react';
import { useMessagesCalendar } from '@/mocks/messages-calendar-store';

const DURATION_OPTIONS = [
  { label: '15 minutes', value: 15 },
  { label: '30 minutes', value: 30 },
  { label: '45 minutes', value: 45 },
  { label: '1 hour',     value: 60 },
];

interface ScheduleCallModalProps {
  open: boolean;
  defaultConversationId?: string;
  onClose: () => void;
  onScheduled: () => void;
}

function addMinutes(time: string, mins: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + mins;
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export default function ScheduleCallModal({
  open,
  defaultConversationId,
  onClose,
  onScheduled,
}: ScheduleCallModalProps) {
  const { state, scheduleCall } = useMessagesCalendar();

  const todayStr = new Date().toISOString().slice(0, 10);
  const nowTime = new Date().toTimeString().slice(0, 5);

  const [title, setTitle]           = useState('');
  const [date, setDate]             = useState(todayStr);
  const [time, setTime]             = useState('14:30');
  const [duration, setDuration]     = useState(30);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [linkedIncident, setLinkedIncident] = useState('');
  const [destConvId, setDestConvId] = useState(defaultConversationId ?? state.conversations[0]?.id ?? '');

  const toggleUser = (id: string) =>
    setSelectedUsers((prev) =>
      prev.includes(id) ? prev.filter((u) => u !== id) : [...prev, id]
    );

  const handleCreate = () => {
    const endTime = addMinutes(time, duration);
    scheduleCall(
      {
        title,
        date,
        startTime: time,
        endTime,
        durationMinutes: duration,
        attendeeIds: selectedUsers,
        linkedIncidentId: linkedIncident || undefined,
        linkedConversationId: destConvId,
        platform: 'google_meet',
        meetLink: `https://meet.google.com/${title.toLowerCase().replace(/\s+/g, '-')}`,
        status: 'scheduled',
        createdBy: 'user-001',
      },
      destConvId
    );
    onClose();
    onScheduled();
  };

  const fieldClass =
    'w-full rounded-lg px-3 py-2 text-sm outline-none border border-white/[0.06] bg-white/[0.04] focus:border-[var(--accent)]/40 transition-colors';
  const labelClass = 'block text-[10px] font-semibold uppercase tracking-widest mb-1.5';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.65)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="glass-card rounded-2xl flex flex-col"
            style={{ width: 480, maxHeight: '90vh', overflow: 'hidden' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06] flex-shrink-0">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: 'rgba(0,229,255,0.12)' }}
              >
                <Video size={15} style={{ color: '#00E5FF' }} />
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Schedule Call
                </p>
                <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  Creates a Google Meet and posts to chat
                </p>
              </div>
              <button
                onClick={onClose}
                className="ml-auto p-1.5 rounded hover:bg-white/10 transition-colors"
                aria-label="Close"
              >
                <X size={14} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {/* Title */}
              <div>
                <label className={labelClass} style={{ color: 'var(--text-muted)' }}>
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={fieldClass}
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>

              {/* Date + Time row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass} style={{ color: 'var(--text-muted)' }}>
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    min={nowTime}
                    onChange={(e) => setDate(e.target.value)}
                    className={fieldClass}
                    style={{ color: 'var(--text-primary)', colorScheme: 'dark' }}
                  />
                </div>
                <div>
                  <label className={labelClass} style={{ color: 'var(--text-muted)' }}>
                    Time
                  </label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className={fieldClass}
                    style={{ color: 'var(--text-primary)', colorScheme: 'dark' }}
                  />
                </div>
              </div>

              {/* Duration */}
              <div>
                <label className={labelClass} style={{ color: 'var(--text-muted)' }}>
                  Duration
                </label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className={fieldClass}
                  style={{ color: 'var(--text-primary)', colorScheme: 'dark' }}
                >
                  {DURATION_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Attendees */}
              <div>
                <label className={labelClass} style={{ color: 'var(--text-muted)' }}>
                  Attendees
                </label>
                <div className="space-y-1.5">
                  {state.users.map((user) => (
                    <label
                      key={user.id}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer hover:bg-white/[0.04] transition-colors"
                      style={{ border: '1px solid rgba(255,255,255,0.06)' }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedUsers.includes(user.id)}
                        onChange={() => toggleUser(user.id)}
                        className="accent-[var(--accent)] w-3.5 h-3.5"
                      />
                      <span className="text-xs flex-1" style={{ color: 'var(--text-primary)' }}>
                        {user.name}
                      </span>
                      <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {user.title}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Linked Incident */}
              <div>
                <label className={labelClass} style={{ color: 'var(--text-muted)' }}>
                  Linked Incident / Case
                </label>
                <select
                  value={linkedIncident}
                  onChange={(e) => setLinkedIncident(e.target.value)}
                  className={fieldClass}
                  style={{ color: 'var(--text-primary)', colorScheme: 'dark' }}
                >
                  <option value="">None</option>
                </select>
              </div>

              {/* Destination Chat */}
              <div>
                <label className={labelClass} style={{ color: 'var(--text-muted)' }}>
                  Post to Team
                </label>
                <select
                  value={destConvId}
                  onChange={(e) => setDestConvId(e.target.value)}
                  className={fieldClass}
                  style={{ color: 'var(--text-primary)', colorScheme: 'dark' }}
                >
                  {state.conversations.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Platform (static) */}
              <div>
                <label className={labelClass} style={{ color: 'var(--text-muted)' }}>
                  Platform
                </label>
                <div
                  className="flex items-center gap-2 px-3 py-2 rounded-lg"
                  style={{ border: '1px solid rgba(0,229,255,0.2)', background: 'rgba(0,229,255,0.04)' }}
                >
                  <Video size={13} style={{ color: '#00E5FF' }} />
                  <span className="text-sm font-medium" style={{ color: '#00E5FF' }}>
                    Google Meet
                  </span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div
              className="flex items-center justify-end gap-3 px-5 py-4 border-t border-white/[0.06] flex-shrink-0"
              style={{ background: 'rgba(255,255,255,0.01)' }}
            >
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm transition-colors hover:bg-white/[0.06]"
                style={{ color: 'var(--text-secondary)' }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={!title.trim() || !destConvId || selectedUsers.length === 0}
                className="px-5 py-2 rounded-lg text-sm font-semibold text-white transition-all hover:opacity-90 disabled:opacity-40"
                style={{ background: 'var(--accent)' }}
              >
                Create Call
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

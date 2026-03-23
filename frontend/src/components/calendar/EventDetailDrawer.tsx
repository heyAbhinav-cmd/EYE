import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Video, Hash, Link2, Users, Clock, FileText, ExternalLink, Brain, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { llmService } from '@/services/llmService';
import { hasMinimumRole } from '@/services/authService';
import type { CalendarEvent, SOCTeamMember } from '@/types/messages';
import { mockConfig } from '@/utils/mockConfig';

const STATUS_CONFIG = {
  in_progress: { label: 'In Progress', colour: 'var(--critical)', bg: 'rgba(255,43,43,0.12)' },
  scheduled:   { label: 'Scheduled',   colour: '#2979FF',          bg: 'rgba(41,121,255,0.12)' },
  completed:   { label: 'Completed',   colour: '#22C55E',           bg: 'rgba(34,197,94,0.12)' },
};

const AVATAR_COLOURS = ['#c0000a', '#2979FF', '#00897B', '#F57C00', '#7B1FA2'];
function avatarColour(id: string) {
  return AVATAR_COLOURS[id.charCodeAt(id.length - 1) % AVATAR_COLOURS.length];
}
function getInitials(name: string) {
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

function Section({ icon: Icon, title, children }: {
  icon: React.ComponentType<{ size: number; style?: React.CSSProperties }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-5">
      <div className="flex items-center gap-1.5 mb-2">
        <Icon size={11} style={{ color: 'var(--text-muted)' }} />
        <span
          className="text-[10px] font-semibold uppercase tracking-widest"
          style={{ color: 'var(--text-muted)' }}
        >
          {title}
        </span>
      </div>
      {children}
    </section>
  );
}

interface EventDetailDrawerProps {
  open: boolean;
  event: CalendarEvent | null;
  attendees: SOCTeamMember[];
  convName?: string;
  onClose: () => void;
  onMarkComplete?: (id: string) => void;
}

export default function EventDetailDrawer({
  open,
  event,
  attendees,
  convName,
  onClose,
  onMarkComplete,
}: EventDetailDrawerProps) {
  const navigate = useNavigate();
  const [notes, setNotes] = useState('');
  const [aiPreBrief, setAiPreBrief] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const canMarkComplete = hasMinimumRole('D');

  // Sync notes when event changes
  const eventNotes = event?.notes ?? '';

  const status = event ? STATUS_CONFIG[event.status] : null;

  async function generatePreBrief() {
    if (!event) return;
    if (!mockConfig.isEnabled('calendar') && !llmService.canGenerateLive()) {
      setAiPreBrief('No live AI context available.');
      return;
    }
    setAiLoading(true);
    try {
      const prompt = `Generate a pre-meeting brief for: "${event.title}" on ${event.date} at ${event.startTime}. ${event.linkedIncidentId ? `Linked to incident ${event.linkedIncidentId}.` : ''} Attendees: ${(attendees || []).map(a => a.name).join(', ')}. Notes: ${event.notes ?? 'None'}.`;
      const result = await llmService.generate(prompt, 'You are a SOC AI. Generate a concise pre-meeting brief with: Objectives, Key Discussion Points, Preparation Required, and Expected Outcomes.', 'calendar');
      setAiPreBrief(result);
    } catch {
      setAiPreBrief('No live AI context available.');
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {open && event && (
        <motion.aside
          initial={{ x: 380, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 380, opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="glass-card rounded-none border-l border-white/[0.06] flex flex-col flex-shrink-0 z-30"
          style={{ width: 340, height: '100%', overflow: 'hidden' }}
        >
          {/* Header */}
          <div className="flex items-start gap-3 px-4 py-4 border-b border-white/[0.06] flex-shrink-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(0,229,255,0.12)' }}
            >
              <Video size={16} style={{ color: '#00E5FF' }} />
            </div>
            <div className="flex-1 min-w-0">
              <p
                className="text-sm font-semibold leading-tight mb-1"
                style={{ color: 'var(--text-primary)' }}
              >
                {event.title}
              </p>
              {status && (
                <span
                  className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase"
                  style={{ color: status.colour, background: status.bg }}
                >
                  {status.label}
                </span>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded hover:bg-white/10 transition-colors flex-shrink-0"
              aria-label="Close event detail"
            >
              <X size={14} style={{ color: 'var(--text-muted)' }} />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4">
            {/* Time */}
            <Section icon={Clock} title="Time">
              <p className="text-sm font-mono" style={{ color: 'var(--text-primary)' }}>
                {event.date} · {event.startTime} – {event.endTime}
              </p>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {event.durationMinutes} minutes
              </p>
            </Section>

            {/* Join link */}
            <Section icon={Video} title="Google Meet">
              <div
                className="flex items-center gap-2 px-3 py-2 rounded-lg"
                style={{ background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.2)' }}
              >
                <Video size={12} style={{ color: '#00E5FF', flexShrink: 0 }} />
                <span
                  className="text-xs font-mono truncate flex-1"
                  style={{ color: '#00E5FF' }}
                >
                  {event.meetLink}
                </span>
                <ExternalLink
                  size={11}
                  style={{ color: '#00E5FF', flexShrink: 0, opacity: 0.7 }}
                />
              </div>
              <button
                className="mt-2 w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-colors hover:opacity-90"
                style={{ background: 'rgba(0,229,255,0.12)', color: '#00E5FF', border: '1px solid rgba(0,229,255,0.3)' }}
              >
                <Video size={12} />
                Join Meeting
              </button>
            </Section>

            {/* Linked team */}
            {convName && (
              <Section icon={Hash} title="Linked Team">
                <button
                  onClick={() => navigate('/collaboration')}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg w-full text-left hover:bg-white/[0.04] transition-colors"
                  style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <Hash size={11} style={{ color: 'var(--text-muted)' }} />
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {convName}
                  </span>
                  <ExternalLink size={10} className="ml-auto" style={{ color: 'var(--text-muted)' }} />
                </button>
              </Section>
            )}

            {/* Linked incident */}
            {event.linkedIncidentId && (
              <Section icon={Link2} title="Linked Incident">
                <button
                  onClick={() => navigate('/incidents')}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg w-full text-left hover:bg-white/[0.04] transition-colors"
                  style={{ border: '1px solid rgba(255,43,43,0.2)', background: 'rgba(255,43,43,0.04)' }}
                >
                  <Link2 size={11} style={{ color: 'var(--critical)' }} />
                  <span className="font-mono text-xs font-bold" style={{ color: 'var(--critical)' }}>
                    {event.linkedIncidentId}
                  </span>
                  <ExternalLink size={10} className="ml-auto" style={{ color: 'var(--text-muted)' }} />
                </button>
              </Section>
            )}

            {/* Participants */}
            <Section icon={Users} title={`Participants (${attendees.length})`}>
              <div className="space-y-1.5">
                {(attendees || []).map((user) => (
                  <div key={user.id} className="flex items-center gap-2.5">
                    <div className="relative flex-shrink-0">
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[9px] font-bold text-white"
                        style={{ background: avatarColour(user.id) }}
                      >
                        {getInitials(user.name)}
                      </div>
                      <span
                        className="absolute -bottom-px -right-px w-2 h-2 rounded-full border"
                        style={{
                          background: user.isOnline ? '#22C55E' : '#6B7280',
                          borderColor: 'var(--bg-panel)',
                        }}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                        {user.name}
                      </p>
                      <p className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                        {user.title}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            {/* Notes (editable) */}
            <Section icon={FileText} title="Notes">
              <textarea
                value={notes || eventNotes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                placeholder="Add meeting notes..."
                className="w-full rounded-lg px-3 py-2 text-xs leading-relaxed outline-none border border-white/[0.06] bg-white/[0.03] focus:border-[var(--accent)]/40 transition-colors resize-none"
                style={{ color: 'var(--text-primary)' }}
              />
            </Section>

            {/* AI Pre-Brief */}
            <Section icon={Brain} title="AI Pre-Brief">
              <div className="space-y-2">
                <button
                  onClick={generatePreBrief}
                  disabled={aiLoading}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold w-full justify-center disabled:opacity-50 hover:opacity-90"
                  style={{ background: 'rgba(168,85,247,0.12)', color: '#a855f7', border: '1px solid rgba(168,85,247,0.25)' }}
                >
                  <Brain size={11} />
                  {aiLoading ? 'Generating Brief…' : aiPreBrief ? 'Regenerate Pre-Brief' : 'Generate AI Pre-Brief'}
                </button>
                {aiLoading && (
                  <div className="space-y-1.5 p-3 rounded-lg" style={{ background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.15)' }}>
                    {[80, 60, 90, 50].map((w, i) => (
                      <div key={i} className="h-2 rounded animate-pulse" style={{ width: `${w}%`, background: 'rgba(168,85,247,0.2)' }} />
                    ))}
                  </div>
                )}
                {!aiLoading && aiPreBrief && (
                  <div className="p-3 rounded-lg" style={{ background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.15)' }}>
                    <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>{aiPreBrief}</p>
                  </div>
                )}
              </div>
            </Section>
          </div>

          {/* Footer — Mark Complete */}
          {canMarkComplete && event && event.status !== 'completed' && onMarkComplete && (
            <div className="flex-shrink-0 px-4 py-3 border-t border-white/[0.06]">
              <button
                onClick={() => { onMarkComplete(event.id); onClose(); }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold hover:opacity-90 transition-opacity"
                style={{ background: 'rgba(34,197,94,0.12)', color: '#22C55E', border: '1px solid rgba(34,197,94,0.25)' }}
              >
                <CheckCircle2 size={13} /> Mark Complete
              </button>
            </div>
          )}
          {event?.status === 'completed' && (
            <div className="flex-shrink-0 px-4 py-3 border-t border-white/[0.06]">
              <div className="flex items-center justify-center gap-2 py-2 text-xs font-semibold" style={{ color: '#22C55E' }}>
                <CheckCircle2 size={13} /> Completed
              </div>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

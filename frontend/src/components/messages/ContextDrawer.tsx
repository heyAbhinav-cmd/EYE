import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Link2, Shield, Bot, Clock, AlertTriangle, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Conversation, SOCTeamMember } from '@/types/messages';
import { useMessagesCalendar } from '@/mocks/messages-calendar-store';
import { llmService } from '@/services/llmService';
import { mockConfig } from '@/utils/mockConfig';

const AVATAR_COLOURS = ['#c0000a', '#2979FF', '#00897B', '#F57C00', '#7B1FA2'];

function avatarColour(id: string): string {
  return AVATAR_COLOURS[id.charCodeAt(id.length - 1) % AVATAR_COLOURS.length];
}

function getInitials(name: string): string {
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-5">
      <p
        className="text-[10px] font-semibold uppercase tracking-widest mb-2"
        style={{ color: 'var(--text-muted)' }}
      >
        {title}
      </p>
      {children}
    </section>
  );
}

function UserChip({ user }: { user: SOCTeamMember }) {
  return (
    <div className="flex items-center gap-2 py-1.5">
      <div className="relative flex-shrink-0">
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
          style={{ background: avatarColour(user.id) }}
        >
          {getInitials(user.name)}
        </div>
        <span
          className="absolute bottom-0 right-0 w-2 h-2 rounded-full border"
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
  );
}

interface ContextDrawerProps {
  open: boolean;
  onClose: () => void;
  conversation: Conversation;
  dmUser?: SOCTeamMember;
}

export default function ContextDrawer({
  open,
  onClose,
  conversation,
  dmUser,
}: ContextDrawerProps) {
  const { getUserById } = useMessagesCalendar();
  const navigate = useNavigate();

  if (!conversation) return null;

  const isGroup = conversation.type === 'group';

  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const aiAvailable = mockConfig.isEnabled('collaboration') || llmService.canGenerateLive();

  async function generateAiSummary() {
    if (!aiAvailable) {
      setAiSummary('No live AI context available.');
      return;
    }
    setAiLoading(true);
    try {
      const prompt = `Summarise the current status of the ${conversation.name} channel. Focus on active incident, key decisions, and recommended next steps.`;
      const result = await llmService.generate(prompt, 'You are a SOC AI assistant. Provide a concise tactical summary of the conversation channel status.', 'collaboration');
      setAiSummary(result);
    } catch {
      setAiSummary('No live AI context available.');
    } finally {
      setAiLoading(false);
    }
  }

  const participants = (conversation.participants || [])
    .map((id) => getUserById(id))
    .filter((u): u is SOCTeamMember => u !== undefined);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: 320, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 320, opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="glass-card rounded-none border-l border-white/[0.06] flex flex-col flex-shrink-0"
          style={{ width: 320, height: '100%', overflow: 'hidden' }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.06] flex-shrink-0">
            <p className="text-sm font-semibold flex-1 truncate" style={{ color: 'var(--text-primary)' }}>
              {isGroup ? conversation.name : dmUser?.name ?? conversation.name}
            </p>
            <button
              onClick={onClose}
              className="p-1.5 rounded hover:bg-white/10 transition-colors"
              aria-label="Close context drawer"
            >
              <X size={14} style={{ color: 'var(--text-muted)' }} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4">
            {isGroup ? (
              <>
                {/* Description */}
                {conversation.description && (
                  <Section title="About">
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {conversation.description}
                    </p>
                  </Section>
                )}

                {/* Linked Incident */}
                {conversation.linkedIncidentId && (
                  <Section title="Linked Incident">
                    <button
                      onClick={() => navigate('/incidents')}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg w-full text-left hover:bg-white/[0.04] transition-colors"
                      style={{ border: '1px solid rgba(255,43,43,0.2)', background: 'rgba(255,43,43,0.05)' }}
                    >
                      <Link2 size={12} style={{ color: 'var(--critical)' }} />
                      <span className="font-mono text-xs font-bold" style={{ color: 'var(--critical)' }}>
                        {conversation.linkedIncidentId}
                      </span>
                    </button>
                  </Section>
                )}

                {/* Latest IOC */}
                <Section title="Latest IOC">
                  <div
                    className="rounded-lg p-2.5 font-mono text-[11px]"
                    style={{
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.07)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      No linked IOC context available.
                    </p>
                  </div>
                </Section>

                {/* AI Summary */}
                <Section title="AI Summary">
                  <div
                    className="rounded-lg p-3 space-y-2"
                    style={{
                      background: 'rgba(0,229,255,0.04)',
                      border: '1px solid rgba(0,229,255,0.12)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Bot size={11} style={{ color: '#00E5FF' }} />
                        <span className="text-[10px] font-semibold" style={{ color: '#00E5FF' }}>
                          EYE AI
                        </span>
                      </div>
                      <button
                        onClick={generateAiSummary}
                        disabled={aiLoading}
                        className="flex items-center gap-1 text-[9px] px-2 py-0.5 rounded disabled:opacity-50"
                        style={{ background: 'rgba(0,229,255,0.15)', color: '#00E5FF' }}
                      >
                        <RefreshCw size={8} />
                        {aiLoading ? 'Generating…' : aiSummary ? 'Regen' : 'Generate'}
                      </button>
                    </div>
                    {aiLoading && (
                      <div className="space-y-1.5">
                        {[80, 60, 90].map((w, i) => (
                          <div key={i} className="h-2 rounded animate-pulse" style={{ width: `${w}%`, background: 'rgba(0,229,255,0.15)' }} />
                        ))}
                      </div>
                    )}
                    {!aiLoading && aiSummary && (
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{aiSummary}</p>
                    )}
                    {!aiLoading && !aiSummary && (
                      <p className="text-[10px] italic" style={{ color: 'var(--text-muted)' }}>
                        {aiAvailable ? 'Click Generate for an AI-powered channel summary.' : 'No live AI context available.'}
                      </p>
                    )}
                  </div>
                </Section>

                {/* Linked Alerts */}
                <Section title="Linked Alerts">
                  <div className="space-y-1.5">
                    <div
                      className="flex items-center gap-2 px-2.5 py-2 rounded-lg"
                      style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
                    >
                      <AlertTriangle size={10} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                      <span className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>No linked alerts available.</span>
                    </div>
                  </div>
                </Section>

                {/* Participants */}
                <Section title={`Members (${participants.length})`}>
                  <div className="space-y-0.5">
                    {participants.map((u) => (
                      <UserChip key={u.id} user={u} />
                    ))}
                  </div>
                </Section>
              </>
            ) : (
              // DM view
              dmUser && (
                <>
                  {/* Profile card */}
                  <div className="text-center mb-5">
                    <div
                      className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold text-white mx-auto mb-3"
                      style={{ background: avatarColour(dmUser.id) }}
                    >
                      {getInitials(dmUser.name)}
                    </div>
                    <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {dmUser.name}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {dmUser.title}
                    </p>
                    <div className="flex items-center justify-center gap-1.5 mt-2">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: dmUser.isOnline ? '#22C55E' : '#6B7280' }}
                      />
                      <span className="text-[11px]" style={{ color: dmUser.isOnline ? '#22C55E' : 'var(--text-muted)' }}>
                        {dmUser.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </div>
                  </div>

                  {/* Current assignment */}
                  {dmUser.currentAssignment && (
                    <Section title="Current Assignment">
                      <div
                        className="flex items-center gap-2 px-3 py-2 rounded-lg"
                        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
                      >
                        <Link2 size={11} style={{ color: 'var(--accent)' }} />
                        <span className="font-mono text-xs" style={{ color: 'var(--accent)' }}>
                          {dmUser.currentAssignment}
                        </span>
                      </div>
                    </Section>
                  )}

                  {/* Recent escalations */}
                  {dmUser.recentEscalations && dmUser.recentEscalations.length > 0 && (
                    <Section title="Recent Escalations">
                      <div className="space-y-1">
                        {dmUser.recentEscalations.map((inc) => (
                          <span
                            key={inc}
                            className="inline-block px-2 py-0.5 rounded font-mono text-xs mr-1"
                            style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)' }}
                          >
                            {inc}
                          </span>
                        ))}
                      </div>
                    </Section>
                  )}

                  {/* Last seen */}
                  {!dmUser.isOnline && dmUser.lastSeen && (
                    <Section title="Last Seen">
                      <div className="flex items-center gap-2">
                        <Clock size={11} style={{ color: 'var(--text-muted)' }} />
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {new Date(dmUser.lastSeen).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </Section>
                  )}

                  {/* Clearance */}
                  <Section title="Clearance Level">
                    <div
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg"
                      style={{
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.07)',
                      }}
                    >
                      <Shield size={11} style={{ color: 'var(--text-muted)' }} />
                      <span className="text-xs font-mono font-bold" style={{ color: 'var(--text-primary)' }}>
                        Level {dmUser.role}
                      </span>
                    </div>
                  </Section>
                </>
              )
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

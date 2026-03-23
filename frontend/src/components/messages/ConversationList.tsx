import { useState } from 'react';
import { motion } from 'framer-motion';
import { Hash, Search, Plus, X } from 'lucide-react';
import { useMessagesCalendar } from '@/mocks/messages-calendar-store';
import { Z } from '@/styles/zindex';
import type { Conversation, SOCTeamMember } from '@/types/messages';

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return 'Yesterday';
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

const AVATAR_COLOURS = [
  '#c0000a', '#2979FF', '#00897B', '#F57C00', '#7B1FA2',
];

function avatarColour(id: string): string {
  const idx = id.charCodeAt(id.length - 1) % AVATAR_COLOURS.length;
  return AVATAR_COLOURS[idx];
}

interface ConvItemProps {
  conv: Conversation;
  isActive: boolean;
  dmUser?: SOCTeamMember;
  onClick: () => void;
}

function ConvItem({ conv, isActive, dmUser, onClick }: ConvItemProps) {
  const initials = conv.type === 'dm' && dmUser
    ? getInitials(dmUser.name)
    : conv.name.slice(0, 2).toUpperCase();

  const colour = conv.type === 'dm' && dmUser
    ? avatarColour(dmUser.id)
    : '#2979FF';

  const isOnline = dmUser?.isOnline ?? false;

  return (
    <motion.button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-3 py-2.5 mx-1 rounded-lg text-left transition-all duration-150"
      style={{
        background: isActive ? 'var(--bg-elevated)' : 'transparent',
        borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
      }}
      whileHover={{ backgroundColor: 'var(--bg-hover)' }}
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        {conv.type === 'group' ? (
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ background: 'rgba(41,121,255,0.15)', border: '1px solid rgba(41,121,255,0.3)' }}
          >
            <Hash size={14} style={{ color: '#2979FF' }} />
          </div>
        ) : (
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
            style={{ background: colour }}
          >
            {initials}
          </div>
        )}
        {conv.type === 'dm' && (
          <span
            className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2"
            style={{
              background: isOnline ? '#22C55E' : '#6B7280',
              borderColor: 'var(--bg-panel)',
            }}
          />
        )}
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span
            className="text-[13px] font-medium truncate"
            style={{ color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)' }}
          >
            {conv.name}
          </span>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {conv.linkedIncidentId && (
              <span className="relative flex h-1.5 w-1.5">
                <span
                  className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                  style={{ background: 'var(--critical)' }}
                />
                <span
                  className="relative inline-flex rounded-full h-1.5 w-1.5"
                  style={{ background: 'var(--critical)' }}
                />
              </span>
            )}
            <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              {relativeTime(conv.lastMessageAt)}
            </span>
          </div>
        </div>
        <div className="flex items-center justify-between gap-1 mt-0.5">
          <p
            className="text-[11px] truncate"
            style={{ color: 'var(--text-muted)' }}
          >
            {conv.lastMessage}
          </p>
          {conv.unreadCount > 0 && (
            <span
              className="flex-shrink-0 min-w-[18px] h-[18px] rounded-full flex items-center justify-center text-[10px] font-bold text-white px-1"
              style={{ background: 'var(--accent)' }}
            >
              {conv.unreadCount}
            </span>
          )}
        </div>
      </div>
    </motion.button>
  );
}

interface NewTeamModalProps {
  members: SOCTeamMember[];
  onClose: () => void;
  onCreated: (conv: Conversation) => void;
}

function NewTeamModal({ members: availableMembers, onClose, onCreated }: NewTeamModalProps) {
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [linkedIncident, setLinkedIncident] = useState('None');
  const [members, setMembers] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  function toggleMember(m: string) {
    setMembers(prev => prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m]);
  }

  function handleCreate() {
    if (!name.trim()) return;
    const slug = name.trim().toLowerCase().replace(/\s+/g, '-');
    const newConv: Conversation = {
      id: `group-new-${Date.now()}`,
      name: `#${slug}`,
      type: 'group',
      participants: ['user-001', ...members],
      lastMessage: purpose.trim() || 'Channel created',
      lastMessageAt: new Date().toISOString(),
      unreadCount: 0,
      linkedIncidentId: linkedIncident !== 'None' ? linkedIncident.split(' ')[0] : undefined,
    };
    setSubmitted(true);
    setTimeout(() => { onCreated(newConv); onClose(); }, 1200);
  }

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', zIndex: Z.MODALS }}
      onClick={onClose}
    >
      <div
        className="glass-card rounded-xl p-6 w-96 space-y-4"
        style={{ border: '1px solid rgba(41,121,255,0.2)' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>New Team Channel</p>
          <button onClick={onClose} className="p-1 rounded hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
            <X size={14} />
          </button>
        </div>
        {!submitted ? (
          <>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1.5" style={{ color: 'var(--text-muted)' }}>Channel Name</label>
              <input
                type="text"
                placeholder="e.g. incident-response"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-sm outline-none focus:border-[var(--accent)]/40"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1.5" style={{ color: 'var(--text-muted)' }}>Purpose (optional)</label>
              <input
                type="text"
                placeholder="What is this team for?"
                value={purpose}
                onChange={e => setPurpose(e.target.value)}
                className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-sm outline-none focus:border-[var(--accent)]/40"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1.5" style={{ color: 'var(--text-muted)' }}>Linked Incident</label>
              <select
                value={linkedIncident}
                onChange={e => setLinkedIncident(e.target.value)}
                className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--accent)]/40"
                style={{ color: 'var(--text-primary)' }}
              >
                <option value="None">None</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1.5" style={{ color: 'var(--text-muted)' }}>Add Members</label>
              <div className="flex flex-wrap gap-1.5">
                {availableMembers.map((member) => (
                  <button
                    key={member.id}
                    onClick={() => toggleMember(member.id)}
                    className="px-2.5 py-1 rounded-full text-[11px] transition-colors"
                    style={{
                      background: members.includes(member.id) ? 'rgba(41,121,255,0.2)' : 'rgba(255,255,255,0.04)',
                      border: members.includes(member.id) ? '1px solid rgba(41,121,255,0.4)' : '1px solid rgba(255,255,255,0.08)',
                      color: members.includes(member.id) ? '#2979FF' : 'var(--text-muted)',
                    }}
                  >
                    {member.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={onClose} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={!name.trim()}
                className="flex-1 py-2 rounded-lg text-xs font-semibold hover:opacity-90 disabled:opacity-40"
                style={{ background: 'rgba(41,121,255,0.2)', color: '#2979FF', border: '1px solid rgba(41,121,255,0.3)' }}
              >
                Create Channel
              </button>
            </div>
          </>
        ) : (
          <div className="text-center py-4">
            <p className="text-sm font-semibold" style={{ color: '#22C55E' }}>Channel created!</p>
            <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>#{name.toLowerCase().replace(/\s+/g, '-')}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ConversationList() {
  const { state, setActiveConversation, getUserById } = useMessagesCalendar();
  const { conversations, activeConversationId } = state;
  const [newTeamOpen, setNewTeamOpen] = useState(false);
  const [extraTeams, setExtraTeams] = useState<Conversation[]>([]);

  function handleTeamCreated(conv: Conversation) {
    setExtraTeams(prev => [...prev, conv]);
  }

  const groups = [...conversations.filter((c) => c.type === 'group'), ...extraTeams];
  const dms = conversations.filter((c) => c.type === 'dm');

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/[0.06] flex-shrink-0">
        <div className="relative">
          <Search
            size={12}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            placeholder="Search..."
            className="w-full rounded-lg pl-8 pr-3 py-1.5 text-xs outline-none border border-white/[0.06] bg-white/[0.03] focus:border-white/[0.15] transition-colors"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>
      </div>

      {/* Nav */}
      <div className="flex-1 overflow-y-auto py-2">
        {/* Groups */}
        <div className="px-4 mb-1 mt-2 flex items-center justify-between">
          <span
            className="text-[10px] font-semibold uppercase tracking-widest"
            style={{ color: 'var(--text-muted)' }}
          >
            Teams
          </span>
          <button
            onClick={() => setNewTeamOpen(true)}
            className="flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 rounded hover:bg-white/10 transition-colors"
            style={{ color: 'var(--text-muted)' }}
            title="New Team Channel"
          >
            <Plus size={10} /> New
          </button>
        </div>
        {groups.map((conv) => (
          <ConvItem
            key={conv.id}
            conv={conv}
            isActive={conv.id === activeConversationId}
            onClick={() => setActiveConversation(conv.id)}
          />
        ))}

        {/* DMs */}
        <div className="px-4 mb-1 mt-4">
          <span
            className="text-[10px] font-semibold uppercase tracking-widest"
            style={{ color: 'var(--text-muted)' }}
          >
            Direct Messages
          </span>
        </div>
        {dms.map((conv) => {
          const otherId = conv.participants.find((p) => p !== 'user-001');
          const dmUser = otherId ? getUserById(otherId) : undefined;
          return (
            <ConvItem
              key={conv.id}
              conv={conv}
              isActive={conv.id === activeConversationId}
              dmUser={dmUser}
              onClick={() => setActiveConversation(conv.id)}
            />
          );
        })}
      </div>
      {newTeamOpen && <NewTeamModal members={state.users} onClose={() => setNewTeamOpen(false)} onCreated={handleTeamCreated} />}
    </div>
  );
}

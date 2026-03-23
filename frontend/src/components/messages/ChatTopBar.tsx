import { useState, useRef, useEffect } from 'react';
import { Hash, Search, Phone, Video, CalendarPlus, Info, Users, X, PhoneOff } from 'lucide-react';
import type { Conversation, SOCTeamMember } from '@/types/messages';

const AVATAR_COLOURS = ['#c0000a', '#2979FF', '#00897B', '#F57C00', '#7B1FA2'];

function avatarColour(id: string): string {
  return AVATAR_COLOURS[id.charCodeAt(id.length - 1) % AVATAR_COLOURS.length];
}

function getInitials(name: string): string {
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

interface ChatTopBarProps {
  conversation: Conversation;
  dmUser?: SOCTeamMember;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  onScheduleCall: () => void;
  onSearch?: (query: string) => void;
}

export default function ChatTopBar({
  conversation,
  dmUser,
  drawerOpen,
  onToggleDrawer,
  onScheduleCall,
  onSearch,
}: ChatTopBarProps) {
  const isGroup = conversation.type === 'group';
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [callActive, setCallActive] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const callTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
    else setSearchQuery('');
  }, [searchOpen]);

  useEffect(() => {
    if (callActive) {
      callTimerRef.current = setInterval(() => setCallDuration(d => d + 1), 1000);
    } else {
      if (callTimerRef.current) clearInterval(callTimerRef.current);
      setCallDuration(0);
    }
    return () => { if (callTimerRef.current) clearInterval(callTimerRef.current); };
  }, [callActive]);

  function handleSearchChange(q: string) {
    setSearchQuery(q);
    onSearch?.(q);
  }

  function handleVoiceCall() {
    if (callActive) { setCallActive(false); return; }
    setCallActive(true);
  }

  function handleVideoCall() {
    window.open('https://meet.google.com/mock-eye', '_blank');
  }

  function formatDuration(secs: number): string {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  return (
    <div
      className="flex-shrink-0 border-b border-white/[0.06]"
      style={{ background: 'rgba(255,255,255,0.02)' }}
    >
      <div className="flex items-center gap-3 px-4" style={{ height: 56 }}>
        {/* Avatar / icon */}
        {isGroup ? (
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(41,121,255,0.15)', border: '1px solid rgba(41,121,255,0.25)' }}
          >
            <Hash size={14} style={{ color: '#2979FF' }} />
          </div>
        ) : dmUser ? (
          <div className="relative flex-shrink-0">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
              style={{ background: avatarColour(dmUser.id) }}
            >
              {getInitials(dmUser.name)}
            </div>
            <span
              className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2"
              style={{
                background: dmUser.isOnline ? '#22C55E' : '#6B7280',
                borderColor: 'var(--bg-panel)',
              }}
            />
          </div>
        ) : null}

        {/* Name + meta */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
            {conversation.name}
          </p>
          <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
            {callActive ? (
              <span style={{ color: '#22C55E' }}>Voice call in progress — {formatDuration(callDuration)}</span>
            ) : isGroup ? (
              <span className="flex items-center gap-1">
                <Users size={9} />
                {conversation.participants.length} members
              </span>
            ) : dmUser?.isOnline ? (
              <span style={{ color: '#22C55E' }}>Online</span>
            ) : (
              <span>Offline</span>
            )}
          </p>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1">
          <button
            aria-label="Search messages"
            onClick={() => setSearchOpen(o => !o)}
            className="p-2 rounded-lg transition-colors hover:bg-white/10"
            style={{ color: searchOpen ? 'var(--accent)' : 'var(--text-muted)' }}
          >
            <Search size={15} />
          </button>
          <button
            aria-label={callActive ? 'End call' : 'Voice call'}
            onClick={handleVoiceCall}
            className="p-2 rounded-lg transition-colors hover:bg-white/10"
            style={{ color: callActive ? '#ef4444' : 'var(--text-muted)' }}
          >
            {callActive ? <PhoneOff size={15} /> : <Phone size={15} />}
          </button>
          <button
            aria-label="Video call"
            onClick={handleVideoCall}
            className="p-2 rounded-lg transition-colors hover:bg-white/10"
            style={{ color: 'var(--text-muted)' }}
          >
            <Video size={15} />
          </button>
          <button
            aria-label="Schedule call"
            onClick={onScheduleCall}
            className="p-2 rounded-lg transition-colors hover:bg-white/10"
            style={{ color: 'var(--text-muted)' }}
          >
            <CalendarPlus size={15} />
          </button>
          <button
            aria-label="Toggle info panel"
            onClick={onToggleDrawer}
            className="p-2 rounded-lg transition-colors hover:bg-white/10"
            style={{ color: drawerOpen ? 'var(--accent)' : 'var(--text-muted)' }}
          >
            <Info size={15} />
          </button>
        </div>
      </div>

      {/* Inline search bar */}
      {searchOpen && (
        <div
          className="px-4 pb-2 flex items-center gap-2"
        >
          <div className="flex-1 relative">
            <Search size={11} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search messages..."
              value={searchQuery}
              onChange={e => handleSearchChange(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/[0.08] rounded-lg pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]/40 transition-colors"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
          <button
            onClick={() => { setSearchOpen(false); handleSearchChange(''); }}
            className="p-1 rounded hover:bg-white/10 transition-colors"
            style={{ color: 'var(--text-muted)' }}
          >
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  );
}

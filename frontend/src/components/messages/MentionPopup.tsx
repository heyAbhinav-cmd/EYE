import { motion, AnimatePresence } from 'framer-motion';
import { Hash } from 'lucide-react';
import type { SOCTeamMember } from '@/types/messages';

const AVATAR_COLOURS = ['#c0000a', '#2979FF', '#00897B', '#F57C00', '#7B1FA2'];
function avatarColour(id: string) {
  return AVATAR_COLOURS[id.charCodeAt(id.length - 1) % AVATAR_COLOURS.length];
}
function getInitials(name: string) {
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

const TEAM_TAGS = ['@IR-Team', '@SOC-Team', '@everyone'];

interface MentionPopupProps {
  query: string;                          // text after the `@`
  members: SOCTeamMember[];
  onSelect: (mention: string) => void;
}

export default function MentionPopup({ query, members, onSelect }: MentionPopupProps) {
  const q = query.toLowerCase();

  const matchedMembers = (members || []).filter((m) =>
    m.name.toLowerCase().includes(q)
  );
  const matchedTags = TEAM_TAGS.filter((t) =>
    t.toLowerCase().includes(q)
  );

  const results = [
    ...matchedMembers.map((m) => ({ type: 'member' as const, user: m })),
    ...matchedTags.map((t) => ({ type: 'tag' as const, tag: t })),
  ].slice(0, 6);

  return (
    <AnimatePresence>
      {results.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.12 }}
          className="absolute bottom-full left-0 mb-2 w-64 glass-card rounded-xl overflow-hidden z-40"
          style={{ border: '1px solid rgba(255,255,255,0.1)' }}
        >
          <div className="px-3 py-1.5 border-b border-white/[0.06]">
            <span
              className="text-[9px] font-semibold uppercase tracking-widest"
              style={{ color: 'var(--text-muted)' }}
            >
              Mention
            </span>
          </div>
          {results.map((item) =>
            item.type === 'member' ? (
              <button
                key={item.user.id}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-white/[0.06] transition-colors"
                onMouseDown={(e) => {
                  e.preventDefault(); // keep input focus
                  onSelect(`@${item.user.name}`);
                }}
              >
                <div className="relative flex-shrink-0">
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold text-white"
                    style={{ background: avatarColour(item.user.id) }}
                  >
                    {getInitials(item.user.name)}
                  </div>
                  <span
                    className="absolute -bottom-px -right-px w-2 h-2 rounded-full border"
                    style={{
                      background: item.user.isOnline ? '#22C55E' : '#6B7280',
                      borderColor: 'var(--bg-panel)',
                    }}
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                    {item.user.name}
                  </p>
                  <p className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {item.user.title}
                  </p>
                </div>
              </button>
            ) : (
              <button
                key={item.tag}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-white/[0.06] transition-colors"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(item.tag);
                }}
              >
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(192,0,10,0.15)' }}
                >
                  <Hash size={10} style={{ color: 'var(--accent)' }} />
                </div>
                <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                  {item.tag}
                </span>
              </button>
            )
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

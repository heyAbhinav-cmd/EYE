import type { Message, SOCTeamMember } from '@/types/messages';

const AVATAR_COLOURS = ['#c0000a', '#2979FF', '#00897B', '#F57C00', '#7B1FA2'];

function avatarColour(id: string): string {
  return AVATAR_COLOURS[id.charCodeAt(id.length - 1) % AVATAR_COLOURS.length];
}

function getInitials(name: string): string {
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderContent(content: string): React.ReactNode {
  // Highlight @mentions
  const parts = content.split(/(@\w+(?:\s\w+)?)/g);
  return parts.map((part, i) =>
    part.startsWith('@') ? (
      <span key={i} style={{ color: 'var(--accent)', fontWeight: 600 }}>
        {part}
      </span>
    ) : (
      part
    )
  );
}

interface MessageBubbleProps {
  message: Message;
  author?: SOCTeamMember;
  isSelf?: boolean;
}

export default function MessageBubble({ message, author, isSelf = false }: MessageBubbleProps) {
  const displayName = author?.name ?? 'Unknown';
  const colour = author ? avatarColour(author.id) : '#6B7280';

  return (
    <div className={`flex items-start gap-3 ${isSelf ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 mt-0.5"
        style={{ background: colour }}
      >
        {getInitials(displayName)}
      </div>

      {/* Bubble */}
      <div className={`max-w-[72%] ${isSelf ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        {/* Meta */}
        <div className={`flex items-baseline gap-2 ${isSelf ? 'flex-row-reverse' : ''}`}>
          <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            {displayName}
          </span>
          <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
            {formatTime(message.timestamp)}
          </span>
        </div>

        {/* Text */}
        <div
          className="px-3 py-2 rounded-xl text-sm leading-relaxed"
          style={{
            background: isSelf
              ? 'rgba(192,0,10,0.15)'
              : 'rgba(255,255,255,0.05)',
            border: `1px solid ${isSelf ? 'rgba(192,0,10,0.25)' : 'rgba(255,255,255,0.06)'}`,
            color: 'var(--text-primary)',
            borderTopLeftRadius: isSelf ? undefined : 4,
            borderTopRightRadius: isSelf ? 4 : undefined,
          }}
        >
          {renderContent(message.content)}
        </div>
      </div>
    </div>
  );
}

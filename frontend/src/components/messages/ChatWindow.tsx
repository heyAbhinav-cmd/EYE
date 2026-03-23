import { useRef, useEffect, useState } from 'react';
import { Send, Plus, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMessagesCalendar } from '@/mocks/messages-calendar-store';
import { llmService } from '@/services/llmService';
import { mockConfig } from '@/utils/mockConfig';
import MessageBubble from './MessageBubble';
import IncidentCard from './IncidentCard';
import AlertCard from './AlertCard';
import MeetingCard from './MeetingCard';
import MentionPopup from './MentionPopup';
import AttachmentMenu from './AttachmentMenu';
import type { Message, SOCTeamMember } from '@/types/messages';

const SELF_ID = 'user-001';

function SystemMessage({ message }: { message: Message }) {
  return (
    <div className="flex justify-center">
      <div
        className="px-3 py-1.5 rounded-full text-[11px]"
        style={{
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.07)',
          color: 'var(--text-muted)',
        }}
      >
        {message.content}
      </div>
    </div>
  );
}

interface ChatWindowProps {
  conversationId: string;
  onScheduleCall?: () => void;
}

export default function ChatWindow({ conversationId, onScheduleCall }: ChatWindowProps) {
  const { state, sendMessage, getUserById, getMessagesForConversation } = useMessagesCalendar();
  const messages = getMessagesForConversation(conversationId);
  const conversation = state.conversations.find((c) => c.id === conversationId);
  const isGroup = conversation?.type === 'group';

  const [input, setInput] = useState('');
  const [mentionQuery, setMentionQuery] = useState<string | null>(null); // null = closed
  const [attachOpen, setAttachOpen] = useState(false);
  const [aiComposing, setAiComposing] = useState(false);
  const aiAvailable = mockConfig.isEnabled('collaboration') || llmService.canGenerateLive();
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  // Reset popup state when switching conversations
  useEffect(() => {
    setInput('');
    setMentionQuery(null);
    setAttachOpen(false);
  }, [conversationId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInput(val);

    if (isGroup) {
      // Detect @ in input — find last @ and track text after it
      const atIdx = val.lastIndexOf('@');
      if (atIdx !== -1 && (atIdx === 0 || val[atIdx - 1] === ' ')) {
        setMentionQuery(val.slice(atIdx + 1));
      } else {
        setMentionQuery(null);
      }
    }

    if (attachOpen && val.length === 0) setAttachOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setMentionQuery(null);
      setAttachOpen(false);
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && mentionQuery === null) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    sendMessage({
      conversationId,
      type: 'analyst',
      authorId: SELF_ID,
      content: text,
    });
    setInput('');
    setMentionQuery(null);
  };

  const handleMentionSelect = (mention: string) => {
    // Replace the @query fragment at the end of input with the chosen mention
    const atIdx = input.lastIndexOf('@');
    const before = atIdx !== -1 ? input.slice(0, atIdx) : input;
    setInput(`${before}${mention} `);
    setMentionQuery(null);
    inputRef.current?.focus();
  };

  const handleAiCompose = async () => {
    if (!aiAvailable) return;
    setAiComposing(true);
    try {
      const context = input.trim() ? `Draft based on: "${input}"` : 'Draft a professional SOC team message for this conversation.';
      const result = await llmService.generate(context, 'You are a SOC analyst. Write a concise, professional message suitable for a security operations team channel. Return only the message text.', 'collaboration');
      setInput(result);
      inputRef.current?.focus();
    } catch {
      setInput('');
    } finally {
      setAiComposing(false);
    }
  };

  const handleAttachSelect = (action: 'case' | 'incident' | 'alert' | 'ioc' | 'schedule') => {
    setAttachOpen(false);
    if (action === 'schedule') {
      onScheduleCall?.();
    } else {
      // Insert a placeholder text for other attach actions (demo)
      const labels: Record<string, string> = {
        case: '[Case attached]',
        incident: '[Incident attached]',
        alert: '[Alert attached]',
        ioc: '[IOC attached]',
      };
      setInput((prev) => `${prev}${labels[action] ?? ''} `);
      inputRef.current?.focus();
    }
  };

  // Members for MentionPopup
  const members: SOCTeamMember[] = conversation?.participants
    .map((id) => getUserById(id))
    .filter((u): u is SOCTeamMember => u !== undefined) ?? [];

  return (
    <div className="flex flex-col h-full">
      {/* Message list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
            >
              {msg.type === 'analyst' ? (
                <MessageBubble
                  message={msg}
                  author={msg.authorId ? getUserById(msg.authorId) : undefined}
                  isSelf={msg.authorId === SELF_ID}
                />
              ) : msg.type === 'system' ? (
                <SystemMessage message={msg} />
              ) : msg.type === 'incident_card' ? (
                <div className="flex justify-center">
                  <IncidentCard content={msg.content} linkedEntityId={msg.linkedEntityId} />
                </div>
              ) : msg.type === 'alert_card' ? (
                <div className="flex justify-center">
                  <AlertCard content={msg.content} linkedEntityId={msg.linkedEntityId} />
                </div>
              ) : msg.type === 'meeting_card' ? (
                <div className="flex justify-center">
                  <MeetingCard content={msg.content} linkedEntityId={msg.linkedEntityId} />
                </div>
              ) : null}
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div
        className="flex-shrink-0 px-4 py-3 border-t border-white/[0.06]"
        style={{ background: 'rgba(255,255,255,0.02)' }}
      >
        <div className="flex items-center gap-2 relative">
          {/* MentionPopup — group only */}
          {isGroup && mentionQuery !== null && (
            <div className="absolute left-0 right-0 bottom-full">
              <MentionPopup
                query={mentionQuery}
                members={members}
                onSelect={handleMentionSelect}
              />
            </div>
          )}

          {/* AttachmentMenu — DM only */}
          {!isGroup && (
            <div className="relative">
              <AttachmentMenu open={attachOpen} onSelect={handleAttachSelect} />
              <button
                onClick={() => setAttachOpen((o) => !o)}
                className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors hover:bg-white/[0.08]"
                style={{
                  border: '1px solid rgba(255,255,255,0.07)',
                  color: attachOpen ? 'var(--accent)' : 'var(--text-muted)',
                }}
                aria-label="Attachments"
              >
                <Plus size={15} />
              </button>
            </div>
          )}

          {/* Input */}
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                // Delay close so onMouseDown on popup items can fire first
                setTimeout(() => {
                  setMentionQuery(null);
                  setAttachOpen(false);
                }, 150);
              }}
              placeholder={
                isGroup
                  ? `Message ${conversation?.name ?? ''} — @ to mention`
                  : 'Type a message... (+ to attach)'
              }
              className="w-full rounded-xl px-4 py-2.5 text-sm outline-none border border-white/[0.06] bg-white/[0.04] focus:border-[var(--accent)]/40 transition-colors"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          {/* AI Compose Assist */}
          <button
            onClick={handleAiCompose}
            disabled={aiComposing || !aiAvailable}
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all hover:opacity-80 disabled:opacity-40"
            style={{ border: '1px solid rgba(168,85,247,0.3)', color: '#a855f7', background: 'rgba(168,85,247,0.1)' }}
            aria-label="AI Compose Assist"
            title="AI Compose Assist"
          >
            <Sparkles size={14} />
          </button>

          {/* Send */}
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all disabled:opacity-30 hover:opacity-80"
            style={{ background: 'var(--accent)' }}
            aria-label="Send message"
          >
            <Send size={14} className="text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}

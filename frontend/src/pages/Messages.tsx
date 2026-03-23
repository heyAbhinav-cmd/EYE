import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import MockToggle from '@/components/ui/MockToggle';
import { startWarRoom } from '@/store/warRoomStore';
import { useMessagesCalendar } from '@/mocks/messages-calendar-store';
import ConversationList from '@/components/messages/ConversationList';
import ChatTopBar from '@/components/messages/ChatTopBar';
import ChatWindow from '@/components/messages/ChatWindow';
import ContextDrawer from '@/components/messages/ContextDrawer';
import ScheduleCallModal from '@/components/shared/ScheduleCallModal';
import type { SOCTeamMember } from '@/types/messages';

const SELF_ID = 'user-001';

export default function Messages() {
  const [searchParams] = useSearchParams();
  const { state, setActiveConversation } = useMessagesCalendar();
  const [drawerOpen, setDrawerOpen]     = useState(true);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [toast, setToast]               = useState(false);

  // FIX 8: read ?dm=userId or ?team=convId from URL on mount
  useEffect(() => {
    const teamId = searchParams.get('team');
    if (teamId) setActiveConversation(teamId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const conv = state.conversations.find((c) => c.id === state.activeConversationId) ?? null;
  const dmUser: SOCTeamMember | undefined = undefined;

  const handleScheduled = () => {
    setToast(true);
  };

  // Auto-dismiss toast after 4 s
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(false), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ color: 'var(--text-primary)' }}>
      {/* Page Header */}
      <div className="flex items-center justify-between px-4 py-2 flex-shrink-0 border-b border-white/[0.06]">
        <div>
          <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Collaboration</h1>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Team messaging &amp; war rooms</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => startWarRoom('INC-' + Date.now().toString().slice(-4), conv?.name ?? 'War Room Session', 3)}
            style={{
              padding: '6px 14px', borderRadius: 8, fontSize: 11, fontWeight: 600,
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
              color: 'var(--critical)', cursor: 'pointer',
            }}
          >
            Start War Room
          </button>
          <MockToggle page="collaboration" />
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
      {/* Left panel — Conversation List (280px fixed) */}
      <div
        className="flex-shrink-0 border-r border-white/[0.06]"
        style={{ width: 280, background: 'rgba(255,255,255,0.01)' }}
      >
        <ConversationList />
      </div>

      {/* Center panel — Chat */}
      <div className="flex-1 flex flex-col min-w-0">
        {conv ? (
          <>
            <ChatTopBar
              conversation={conv}
              dmUser={dmUser}
              drawerOpen={drawerOpen}
              onToggleDrawer={() => setDrawerOpen((o) => !o)}
              onScheduleCall={() => setScheduleOpen(true)}
            />
            <div className="flex-1 min-h-0">
              <ChatWindow
                conversationId={conv.id}
                onScheduleCall={() => setScheduleOpen(true)}
              />
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Select a conversation
            </p>
          </div>
        )}
      </div>

      {/* Right panel — Context Drawer */}
      {conv && (
        <ContextDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          conversation={conv}
          dmUser={dmUser}
        />
      )}

      </div>

      {/* Schedule Call Modal */}
      <ScheduleCallModal
        open={scheduleOpen}
        defaultConversationId={conv?.id}
        onClose={() => setScheduleOpen(false)}
        onScheduled={handleScheduled}
      />

      {/* Toast notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl glass-card"
            style={{
              border: '1px solid rgba(34,197,94,0.3)',
              boxShadow: '0 0 20px rgba(34,197,94,0.12)',
            }}
          >
            <CheckCircle2 size={16} style={{ color: '#22C55E', flexShrink: 0 }} />
            <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
              Call scheduled and reflected in Operations Calendar
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

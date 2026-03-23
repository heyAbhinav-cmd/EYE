import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Search, Bot, LogOut } from 'lucide-react';
import { Z } from '@/styles/zindex';
import { Portal } from '@/components/ui/Portal';
import { getCurrentUser } from '@/services/authService';
import { notificationService } from '@/services/notificationService';
import type { RoleLevel } from '@/services/authService';
import type { StabilisedNotification } from '@/utils/stabiliser/notifications';

interface TopbarProps {
  onAIToggle: () => void;
  aiOpen: boolean;
}

const CLEARANCE_COLORS: Record<RoleLevel, string> = {
  E: 'bg-zinc-700 text-zinc-300',
  D: 'bg-blue-900 text-blue-300',
  C: 'bg-yellow-900 text-yellow-300',
  B: 'bg-orange-900 text-orange-300',
  A: 'bg-red-900 text-red-300',
};

const NOTIFICATION_ROUTE: Record<string, string> = {
  ALERT:    '/alerts',
  INCIDENT: '/incidents',
  SYSTEM:   '/settings',
  REPORT:   '/audit',
};

const SEVERITY_DOT: Record<string, string> = {
  critical: '#ef4444',
  warning:  '#f59e0b',
  info:     '#60a5fa',
  high:     '#ff6a00',
  medium:   '#ffc400',
  low:      '#4da6ff',
};

function getNotificationSeverity(type: string): string {
  switch (type.toUpperCase()) {
    case 'ALERT':
    case 'INCIDENT':
      return 'critical';
    case 'REPORT':
      return 'warning';
    case 'SYSTEM':
    default:
      return 'info';
  }
}

function formatTimeAgo(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60000));

  if (diffMinutes < 1) {
    return 'Just now';
  }
  if (diffMinutes < 60) {
    return `${diffMinutes} min ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} hr ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
}

export default function Topbar({ onAIToggle, aiOpen }: TopbarProps) {
  const navigate = useNavigate();
  const [notiOpen, setNotiOpen] = useState(false);
  const [notifications, setNotifications] = useState<StabilisedNotification[]>([]);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, right: 0 });

  // Resolve current user once per render
  const currentUser = getCurrentUser();
  const clearance: RoleLevel = currentUser?.role ?? 'E';
  const displayName = currentUser?.name ?? 'Unknown User';
  const userInitials = displayName
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const bellRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const unread = notifications.filter((notification) => !notification.read).length;

  useEffect(() => {
    let cancelled = false;

    async function loadNotifications() {
      const response = await notificationService.list();
      if (!cancelled) {
        setNotifications(response.data);
      }
    }

    void loadNotifications();

    function handleMockConfigChange() {
      void loadNotifications();
    }

    window.addEventListener('eye_mock_config_changed', handleMockConfigChange);
    return () => {
      cancelled = true;
      window.removeEventListener('eye_mock_config_changed', handleMockConfigChange);
    };
  }, []);

  function handleLogout() {
    localStorage.removeItem('eye_jwt');
    window.location.href = '/login';
  }

  async function handleMarkAllRead() {
    await notificationService.markAllRead();
    setNotifications((current) => current.map((notification) => ({
      ...notification,
      read: true,
    })));
    setNotiOpen(false);
  }

  function handleBellClick() {
    if (bellRef.current) {
      const rect = bellRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + 8,
        right: window.innerWidth - rect.right,
      });
    }
    setNotiOpen(prev => !prev);
  }

  // Click outside: close if click is outside both the bell wrapper and the portal dropdown
  useEffect(() => {
    if (!notiOpen) return;
    function handleClick(e: MouseEvent) {
      const target = e.target as Node;
      if (
        dropdownRef.current && !dropdownRef.current.contains(target) &&
        bellRef.current && !bellRef.current.contains(target)
      ) {
        setNotiOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [notiOpen]);

  // Escape key to close
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setNotiOpen(false);
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  // Reposition on resize and scroll so dropdown stays anchored to bell
  useEffect(() => {
    if (!notiOpen) return;
    function reposition() {
      if (!bellRef.current) return;
      const rect = bellRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + window.scrollY + 8,
        right: window.innerWidth - rect.right,
      });
    }
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition);
    return () => {
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition);
    };
  }, [notiOpen]);

  return (
    <header
      className="glass-card rounded-none border-b border-white/[0.06] flex items-center gap-4 px-5"
      style={{ height: 'var(--topbar-h)', flexShrink: 0 }}
    >
      {/* Search */}
      <div className="relative flex-1 max-w-sm">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ color: 'var(--text-muted)' }}
        />
        <input
          type="text"
          placeholder="Search alerts, incidents…"
          className="w-full bg-white/5 border border-white/[0.06] rounded-lg pl-9 pr-4 py-1.5 text-sm outline-none focus:border-[var(--accent)]/40 transition-colors"
          style={{ color: 'var(--text-primary)' }}
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        {/* Notifications — bell button wrapper */}
        <div ref={bellRef}>
          <button
            onClick={handleBellClick}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            style={{ position: 'relative', display: 'inline-flex' }}
            aria-label="Notifications"
          >
            <Bell size={16} style={{ color: 'var(--text-secondary)' }} />
            {unread > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  minWidth: '18px',
                  height: '18px',
                  borderRadius: '9999px',
                  background: '#ef4444',
                  color: '#fff',
                  fontSize: '10px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  lineHeight: 1,
                }}
              >
                {unread}
              </span>
            )}
          </button>
        </div>

        {/* Portal: mounts dropdown directly to document.body */}
        {notiOpen && (
          <Portal>
            <div
              ref={dropdownRef}
              style={{
                position: 'fixed',
                top: `${dropdownPos.top}px`,
                right: `${dropdownPos.right}px`,
                zIndex: Z.MENUS_DROPDOWNS,
                width: '360px',
                maxHeight: '500px',
                overflowY: 'auto',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                background: 'rgba(10, 14, 20, 0.95)',
                border: '1px solid rgba(100,180,255,0.15)',
                borderRadius: '14px',
                boxShadow: '0 16px 48px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.05)',
                isolation: 'isolate',
              }}
            >
              {/* Header */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
                position: 'sticky',
                top: 0,
                background: 'rgba(10,14,20,0.98)',
                zIndex: Z.ELEVATED,
              }}>
                <span style={{ fontWeight: 700, fontSize: '14px', color: '#f1f5f9' }}>
                  Notifications
                </span>
                {unread > 0 && (
                  <span style={{
                    background: 'rgba(239,68,68,0.2)',
                    color: '#f87171',
                    border: '1px solid rgba(239,68,68,0.3)',
                    borderRadius: '12px',
                    padding: '2px 10px',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}>
                    {unread} new
                  </span>
                )}
              </div>

              {/* Items */}
              {notifications.length === 0 && (
                <div
                  style={{
                    padding: '16px',
                    color: '#64748b',
                    fontSize: '12px',
                    textAlign: 'center',
                  }}
                >
                  No notifications
                </div>
              )}

              {notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => { navigate(NOTIFICATION_ROUTE[n.type] ?? '/dashboard'); setNotiOpen(false); }}
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid rgba(255,255,255,0.04)',
                    background: n.read ? 'transparent' : 'rgba(0,191,255,0.04)',
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
                  onMouseLeave={e => (e.currentTarget.style.background = n.read ? 'transparent' : 'rgba(0,191,255,0.04)')}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <div style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      marginTop: '4px',
                      flexShrink: 0,
                      background: SEVERITY_DOT[getNotificationSeverity(n.type)] ?? '#60a5fa',
                      boxShadow: `0 0 6px ${SEVERITY_DOT[getNotificationSeverity(n.type)] ?? '#60a5fa'}`,
                    }} />
                    <div>
                      <div style={{ fontSize: '13px', color: '#e2e8f0', fontWeight: 500 }}>
                        {n.title}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                        {formatTimeAgo(n.timestamp)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Footer */}
              <div style={{
                padding: '12px 16px',
                display: 'flex',
                justifyContent: 'space-between',
                borderTop: '1px solid rgba(255,255,255,0.06)',
                position: 'sticky',
                bottom: 0,
                background: 'rgba(10,14,20,0.98)',
              }}>
                <button
                  onClick={() => { void handleMarkAllRead(); }}
                  style={{ color: '#64748b', fontSize: '12px', cursor: 'pointer', background: 'none', border: 'none' }}
                >
                  Mark all read
                </button>
                <button
                  onClick={() => { navigate('/audit?filter=notifications'); setNotiOpen(false); }}
                  style={{ color: '#00BFFF', fontSize: '12px', cursor: 'pointer', background: 'none', border: 'none' }}
                >
                  View all →
                </button>
              </div>
            </div>
          </Portal>
        )}

        {/* EYE AI toggle */}
        <button
          onClick={onAIToggle}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 20px rgba(60,120,255,0.8), 0 0 40px rgba(60,120,255,0.3)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.boxShadow = aiOpen
              ? '0 0 16px rgba(60,120,255,0.6), 0 0 32px rgba(60,120,255,0.25)'
              : '0 0 12px rgba(60,120,255,0.5), 0 0 24px rgba(60,120,255,0.2)';
          }}
          style={{
            background: 'linear-gradient(135deg, #1b3cff, #3c78ff)',
            boxShadow: aiOpen
              ? '0 0 16px rgba(60,120,255,0.6), 0 0 32px rgba(60,120,255,0.25)'
              : '0 0 12px rgba(60,120,255,0.5), 0 0 24px rgba(60,120,255,0.2)',
            border: '1px solid rgba(100,150,255,0.3)',
            borderRadius: '8px',
            padding: '7px 14px',
            color: '#fff',
            fontWeight: 600,
            fontSize: '13px',
            cursor: 'pointer',
            transition: 'box-shadow 0.2s ease',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Bot size={14} />
          + EYE AI
        </button>

        {/* Divider */}
        <div className="w-px h-5 bg-white/10 mx-1" />

        {/* User profile — driven by authService.getCurrentUser() */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #1b3cff, #00BFFF)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: '13px',
            color: '#fff',
            border: '2px solid rgba(100,180,255,0.3)',
            flexShrink: 0,
          }}>
            {userInitials}
          </div>
          <div className="hidden md:flex" style={{ flexDirection: 'column', gap: '3px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#f1f5f9', lineHeight: 1 }}>
              {displayName}
            </span>
            <span
              className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold leading-none ${CLEARANCE_COLORS[clearance]}`}
            >
              Level {clearance}
            </span>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          aria-label="Logout"
        >
          <LogOut size={14} style={{ color: 'var(--text-muted)' }} />
        </button>
      </div>
    </header>
  );
}

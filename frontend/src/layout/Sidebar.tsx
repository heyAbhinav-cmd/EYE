import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useMessagesCalendar } from '@/mocks/messages-calendar-store';
import { orgConfigService } from '@/services/orgConfigService';
import {
  LayoutDashboard,
  AlertTriangle,
  Siren,
  FolderOpen,
  Eye,
  Shield,
  MessageSquare,
  Server,
  Bug,
  KeyRound,
  FileBarChart2,
  ScrollText,
  CalendarDays,
  Settings,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Microscope,
} from 'lucide-react';
import logoSvg from '@/assets/logo.svg';
import { hasMinimumRole } from '@/services/authService';
import type { RoleLevel } from '@/services/authService';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const NAV_ITEMS: Array<{
  to: string;
  label: string;
  icon: React.ElementType;
  minRole: RoleLevel;
}> = [
  { to: '/dashboard',   label: 'Dashboard',        icon: LayoutDashboard, minRole: 'E' },
  { to: '/alerts',      label: 'Alerts',            icon: AlertTriangle,   minRole: 'E' },
  { to: '/incidents',   label: 'Incidents',         icon: Siren,           minRole: 'D' },
  { to: '/cases',       label: 'Cases',             icon: FolderOpen,      minRole: 'C' },
  { to: '/intruder',    label: 'Intruder Live',     icon: Eye,             minRole: 'C' },
  { to: '/threat-intel',label: 'Threat Intel',      icon: Shield,          minRole: 'C' },
  { to: '/malwarelab',  label: 'MalwareLab',        icon: FlaskConical,    minRole: 'C' },
  { to: '/forensics',   label: 'Forensics Lab',     icon: Microscope,      minRole: 'C' },
  { to: '/assets',      label: 'Assets',            icon: Server,          minRole: 'C' },
  { to: '/deception',   label: 'Deception',         icon: Bug,             minRole: 'C' },
  { to: '/identity',    label: 'Identity & Access', icon: KeyRound,        minRole: 'C' },
  { to: '/collaboration', label: 'Collaboration',     icon: MessageSquare,   minRole: 'E' },
  { to: '/calendar',    label: 'Calendar',          icon: CalendarDays,    minRole: 'E' },
  { to: '/files',       label: 'Files',             icon: FileBarChart2,   minRole: 'B' },
  { to: '/audit',       label: 'Audit Log',         icon: ScrollText,      minRole: 'A' },
  { to: '/settings',    label: 'Settings',          icon: Settings,        minRole: 'A' },
];

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { state } = useMessagesCalendar();
  const totalUnread = state.conversations.reduce((sum, c) => sum + c.unreadCount, 0);
  const [orgConfig, setOrgConfig] = useState(orgConfigService.get());

  useEffect(() => {
    const handler = () => setOrgConfig(orgConfigService.get());
    window.addEventListener('eye_org_config_changed', handler);
    return () => window.removeEventListener('eye_org_config_changed', handler);
  }, []);

  const visibleItems = NAV_ITEMS.filter(item => hasMinimumRole(item.minRole));

  return (
    <motion.aside
      animate={{ width: collapsed ? 64 : 240 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      className="flex-shrink-0 h-full flex flex-col glass-card rounded-none border-r border-white/[0.06] z-20"
      style={{ overflow: 'hidden' }}
    >
      {/* Logo + collapse toggle */}
      <div className="flex items-center h-14 px-4 border-b border-white/[0.06] flex-shrink-0">
        <img src={logoSvg} alt="EYE" className="h-7 w-7 flex-shrink-0" />
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.15 }}
              className="ml-3 flex flex-col whitespace-nowrap"
            >
              <span
                className="text-sm font-bold tracking-widest"
                style={{ color: 'var(--text-primary)' }}
              >
                EYE
              </span>
              <span
                className="text-[11px] italic tracking-wide pl-0.5 mt-0.5"
                style={{ fontFamily: "'Agency FB', 'Arial Narrow', Arial, sans-serif", color: '#a1a1aa' }}
              >
                by Abhinav Kadam
              </span>
              <div className="mt-1.5 flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                <span
                  className="text-[10px] text-zinc-500 tracking-wide truncate max-w-[120px]"
                  style={{ fontFamily: "'Agency FB', 'Arial Narrow', Arial, sans-serif" }}
                >
                  {orgConfig.orgName}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <button
          onClick={onToggle}
          className="ml-auto p-1 rounded hover:bg-white/10 transition-colors flex-shrink-0"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed
            ? <ChevronRight size={14} color="var(--text-secondary)" />
            : <ChevronLeft size={14} color="var(--text-secondary)" />
          }
        </button>
      </div>

      {/* Nav items — filtered by clearance */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3">
        {visibleItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              [
                'flex items-center gap-3 px-4 py-2 mx-2 rounded-lg transition-all duration-150',
                'text-sm whitespace-nowrap',
                isActive
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-l-2 border-[var(--accent)] shadow-[0_0_12px_var(--accent-glow)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
              ].join(' ')
            }
          >
            <div className="relative flex-shrink-0">
              <Icon size={16} />
              {to === '/collaboration' && totalUnread > 0 && (
                <span
                  className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] rounded-full flex items-center justify-center text-[8px] font-bold text-white px-0.5"
                  style={{ background: 'var(--accent)' }}
                >
                  {totalUnread > 9 ? '9+' : totalUnread}
                </span>
              )}
            </div>
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.12 }}
                  className="flex-1"
                >
                  {label}
                </motion.span>
              )}
            </AnimatePresence>
            {!collapsed && to === '/collaboration' && totalUnread > 0 && (
              <AnimatePresence>
                <motion.span
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="ml-auto min-w-[18px] h-[18px] rounded-full flex items-center justify-center text-[9px] font-bold text-white px-1 flex-shrink-0"
                  style={{ background: 'var(--accent)' }}
                >
                  {totalUnread > 9 ? '9+' : totalUnread}
                </motion.span>
              </AnimatePresence>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Watermark */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="px-4 py-3 border-t border-white/[0.04]"
          >
            <p className="text-[10px] text-right" style={{ color: 'var(--text-muted)' }}>
              Abhinav Kadam
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.aside>
  );
}

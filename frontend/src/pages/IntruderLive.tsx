import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Radio } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from '@/components/GlassCard';
import MockToggle from '@/components/ui/MockToggle';
import GenerateReportButton from '@/components/ui/GenerateReportButton';
import { hasMinimumRole } from '@/services/authService';
import { auditService } from '@/services/auditService';
import { showConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getCurrentUser, getCurrentRole } from '@/services/authService';
import { apiFetch } from '@/utils/mockConfig';
import { extractArray, normaliseSession } from '@/utils/stabiliser';


type SessionRisk   = 'critical' | 'high' | 'medium';
type SessionStatus = 'active' | 'monitoring' | 'terminated';

interface MockSession {
  id: string;
  sourceIP: string;
  entryPoint: string;
  startTime: string;
  commandCount: number;
  risk: SessionRisk;
  status: SessionStatus;
  geo: string;
}

interface BlockedIP {
  ip: string;
  blockedBy: string;
  reason: string;
  ts: string;
}

const RISK_COLOUR: Record<SessionRisk, string> = {
  critical: 'var(--critical)',
  high:     'var(--high)',
  medium:   'var(--medium)',
};

// ─── SVG Attack Map ────────────────────────────────────────────────────────

const ENDPOINTS_MAP = [
  { id: 'ws-001', x: 60,  y: 80  },
  { id: 'ws-002', x: 160, y: 40  },
  { id: 'ws-003', x: 260, y: 90  },
  { id: 'ws-004', x: 180, y: 150 },
];

function AttackMap({ sessions }: { sessions: MockSession[] }) {
  const activeSessions = sessions.filter(s => s.status === 'active');
  const endpoints = ENDPOINTS_MAP.map(e => e.id);
  const connections: Array<[string, string]> = [];
  activeSessions.forEach((_s, i) => {
    if (i < activeSessions.length - 1) {
      const a = endpoints[i % endpoints.length];
      const b = endpoints[(i + 1) % endpoints.length];
      if (a !== b && !connections.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) {
        connections.push([a, b]);
      }
    }
  });

  return (
    <GlassCard className="p-4 flex-shrink-0">
      <p className="text-[10px] uppercase tracking-wider mb-3 font-bold" style={{ color: 'var(--text-muted)' }}>Attack Map</p>
      <svg width="100%" height="180" viewBox="0 0 340 180" style={{ overflow: 'visible' }}>
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {connections.map(([aId, bId], i) => {
          const a = ENDPOINTS_MAP.find(e => e.id === aId)!;
          const b = ENDPOINTS_MAP.find(e => e.id === bId)!;
          return (
            <g key={i}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                stroke="#ef4444" strokeWidth="1.5" strokeDasharray="6 3" opacity="0.6">
                <animate attributeName="stroke-dashoffset" from="0" to="-18" dur="1s" repeatCount="indefinite" />
              </line>
            </g>
          );
        })}
        {ENDPOINTS_MAP.map(ep => {
          const isActive = activeSessions.some(s => (s.entryPoint || '').toLowerCase().includes(ep.id.split('-')[0]));
          return (
            <g key={ep.id}>
              {isActive && (
                <circle cx={ep.x} cy={ep.y} r="16" fill="none" stroke="#ef4444" strokeWidth="1" opacity="0.4">
                  <animate attributeName="r" values="14;22;14" dur="2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.4;0;0.4" dur="2s" repeatCount="indefinite" />
                </circle>
              )}
              <circle cx={ep.x} cy={ep.y} r="10"
                fill={isActive ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.05)'}
                stroke={isActive ? '#ef4444' : 'rgba(255,255,255,0.2)'}
                strokeWidth="1.5"
                filter={isActive ? 'url(#glow)' : undefined}
              />
              <text x={ep.x} y={ep.y + 1} textAnchor="middle" dominantBaseline="middle"
                fontSize="7" fontFamily="monospace" fill={isActive ? '#ef4444' : '#64748b'}>
                {ep.id}
              </text>
            </g>
          );
        })}
      </svg>
    </GlassCard>
  );
}

// ─── Duration Helper ───────────────────────────────────────────────────────

function computeDuration(startTime: string): string {
  const secs = Math.floor((Date.now() - new Date(startTime).getTime()) / 1000);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ─── Session Detail Panel ──────────────────────────────────────────────────

type DetailTab = 'commands' | 'network' | 'files' | 'profile';

interface CommandEntry { ts: string; cmd: string; resp: string; level: string }
interface NetworkEntry { ts: string; dest: string; port: number; protocol: string; status: string }
interface FileEntry    { ts: string; action: string; path: string; size: string }

interface SessionDetailProps {
  session: MockSession | null;
  onClose: () => void;
  onKill: (session: MockSession) => void;
  onBlock: (session: MockSession) => void;
  commands: CommandEntry[];
  network: NetworkEntry[];
  files: FileEntry[];
}

function SessionDetail({ session, onClose, onKill, onBlock, commands, network, files }: SessionDetailProps) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<DetailTab>('commands');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { setTab('commands'); }, [session?.id]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  const cmdColor = (level: string) => {
    if (level === 'danger') return 'var(--critical)';
    if (level === 'suspicious') return 'var(--high)';
    return 'rgba(255,255,255,0.7)';
  };

  const fileColor = (action: string) => {
    if (action === 'Executed') return 'var(--critical)';
    if (action === 'Created' || action === 'Modified') return 'var(--high)';
    return 'var(--text-muted)';
  };

  const TABS: Array<{ key: DetailTab; label: string }> = [
    { key: 'commands', label: 'Command History' },
    { key: 'network',  label: 'Network Activity' },
    { key: 'files',    label: 'File Activity' },
    { key: 'profile',  label: 'Attacker Profile' },
  ];

  return (
    <AnimatePresence>
      {session && (
        <motion.aside
          initial={{ x: 420, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 420, opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          style={{
            width: '40%', minWidth: 380, flexShrink: 0, height: '100%',
            display: 'flex', flexDirection: 'column', overflow: 'hidden',
            background: 'rgba(2,4,8,0.92)', backdropFilter: 'blur(20px)',
            borderLeft: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {/* Header */}
          <div style={{ padding: '14px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-muted)' }}>{session.id}</span>
                  <span style={{
                    fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 4, textTransform: 'uppercase',
                    background: `${RISK_COLOUR[session.risk]}22`, color: RISK_COLOUR[session.risk],
                  }}>{session.risk}</span>
                </div>
                <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--text-secondary)' }}>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{session.sourceIP}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{session.entryPoint}</span>
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
                  {session.geo} — Started {new Date(session.startTime).toLocaleTimeString('en-GB')}
                </div>
              </div>
              <button onClick={onClose} style={{ padding: 6, borderRadius: 6, cursor: 'pointer', background: 'transparent', border: 'none', color: 'var(--text-muted)' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)') as unknown as void}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent') as unknown as void}>
                <X size={14} />
              </button>
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              <button
                onClick={() => onKill(session)}
                style={{ fontSize: 10, fontWeight: 600, padding: '4px 10px', borderRadius: 6, cursor: 'pointer', border: '1px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.1)', color: 'var(--critical)' }}>
                Kill Session
              </button>
              <button
                onClick={() => onBlock(session)}
                style={{ fontSize: 10, fontWeight: 600, padding: '4px 10px', borderRadius: 6, cursor: 'pointer', border: '1px solid rgba(255,106,0,0.4)', background: 'rgba(255,106,0,0.1)', color: 'var(--high)' }}>
                Block IP
              </button>
              <button
                onClick={() => navigate(`/forensics?sample=session-${session.id}-log`)}
                style={{ fontSize: 10, fontWeight: 600, padding: '4px 10px', borderRadius: 6, cursor: 'pointer', border: '1px solid rgba(77,166,255,0.3)', background: 'rgba(77,166,255,0.08)', color: 'var(--low)' }}>
                Send to Forensics
              </button>
              <button
                onClick={() => navigate(`/incidents?create=true&source=IntruderLive&sessionId=${session.id}`)}
                style={{ fontSize: 10, fontWeight: 600, padding: '4px 10px', borderRadius: 6, cursor: 'pointer', border: '1px solid rgba(168,85,247,0.3)', background: 'rgba(168,85,247,0.08)', color: '#a855f7' }}>
                Escalate to Incident
              </button>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: 2, marginTop: 12 }}>
              {TABS.map(t => (
                <button key={t.key} onClick={() => setTab(t.key)}
                  style={{
                    fontSize: 10, fontWeight: 600, padding: '4px 10px', borderRadius: 5, cursor: 'pointer', border: 'none',
                    background: tab === t.key ? 'rgba(0,191,255,0.15)' : 'rgba(255,255,255,0.04)',
                    color: tab === t.key ? 'var(--accent)' : 'var(--text-muted)',
                    transition: 'all 0.15s',
                  }}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab content */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
            {tab === 'commands' && (
              <div style={{ fontFamily: 'monospace', fontSize: 11, background: '#080d12', borderRadius: 8, padding: '12px 14px', minHeight: '100%' }}>
                {commands.length === 0 && <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: 11 }}>No command data available.</p>}
                {commands.map((c, i) => (
                  <div key={i} style={{ marginBottom: 6 }}>
                    <div style={{ color: cmdColor(c.level) }}>[{c.ts}] {c.cmd}</div>
                    {c.resp && <div style={{ color: 'rgba(255,255,255,0.35)', paddingLeft: 16, marginTop: 1 }}>{c.resp}</div>}
                  </div>
                ))}
              </div>
            )}

            {tab === 'network' && (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                <thead>
                  <tr>
                    {['Time', 'Destination', 'Port', 'Protocol', 'Status'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '5px 8px', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {network.length === 0 && <tr><td colSpan={5} style={{ padding: '8px', color: 'var(--text-muted)', fontSize: 11 }}>No network data available.</td></tr>}
                  {network.map((r, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '6px 8px', color: 'var(--text-muted)' }}>{r.ts}</td>
                      <td style={{ padding: '6px 8px', fontFamily: 'monospace', color: 'var(--text-primary)' }}>{r.dest}</td>
                      <td style={{ padding: '6px 8px', color: 'var(--text-secondary)' }}>{r.port}</td>
                      <td style={{ padding: '6px 8px', color: 'var(--text-secondary)' }}>{r.protocol}</td>
                      <td style={{ padding: '6px 8px' }}>
                        <span style={{
                          fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 4, textTransform: 'uppercase',
                          background: r.status === 'blocked' ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.15)',
                          color: r.status === 'blocked' ? 'var(--critical)' : '#22c55e',
                        }}>{r.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === 'files' && (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                <thead>
                  <tr>
                    {['Time', 'Action', 'Path', 'Size'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '5px 8px', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {files.length === 0 && <tr><td colSpan={4} style={{ padding: '8px', color: 'var(--text-muted)', fontSize: 11 }}>No file activity data available.</td></tr>}
                  {files.map((f, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '6px 8px', color: 'var(--text-muted)' }}>{f.ts}</td>
                      <td style={{ padding: '6px 8px', fontWeight: 600, color: fileColor(f.action) }}>{f.action}</td>
                      <td style={{ padding: '6px 8px', fontFamily: 'monospace', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>{f.path}</td>
                      <td style={{ padding: '6px 8px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{f.size}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === 'profile' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <p style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>Skill Level</p>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 6, background: 'rgba(239,68,68,0.15)', color: 'var(--critical)' }}>Advanced</span>
                </div>

                <div>
                  <p style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>TTPs Observed</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {['T1078', 'T1059', 'T1048', 'T1547', 'T1003'].map(t => (
                      <span key={t} style={{ fontSize: 10, fontFamily: 'monospace', padding: '3px 8px', borderRadius: 5, background: 'rgba(77,166,255,0.1)', color: 'var(--low)', border: '1px solid rgba(77,166,255,0.2)' }}>{t}</span>
                    ))}
                  </div>
                </div>

                <div>
                  <p style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>Similar Threat Actors</p>
                  <p style={{ fontSize: 11, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
                    Behaviour consistent with automated scanner infrastructure. Possible tie to opportunistic threat groups.
                  </p>
                </div>

                <div style={{ padding: '10px 12px', borderRadius: 8, background: 'rgba(0,191,255,0.04)', border: '1px solid rgba(0,191,255,0.12)' }}>
                  <p style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 10 }}>Profile generated by local AI model — analyst review required</p>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {['Confirm Profile', 'Dispute', 'Add Notes'].map(action => (
                      <button key={action} onClick={() => showToast(`${action} recorded.`)}
                        style={{ fontSize: 10, fontWeight: 600, padding: '4px 10px', borderRadius: 6, cursor: 'pointer', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
                        {action}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Inline toast */}
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
                style={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', background: 'rgba(0,191,255,0.15)', border: '1px solid rgba(0,191,255,0.3)', color: 'var(--accent)', fontSize: 11, fontWeight: 600, padding: '6px 14px', borderRadius: 8, whiteSpace: 'nowrap' }}>
                {toast}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────

export default function IntruderLive() {
  const canUnblock = hasMinimumRole('B');

  const [sessions, setSessions] = useState<MockSession[]>([]);
  const [blockedList, setBlockedList] = useState<BlockedIP[]>([]);
  const [sessionCommands, setSessionCommands] = useState<CommandEntry[]>([]);
  const [sessionNetwork, setSessionNetwork] = useState<NetworkEntry[]>([]);
  const [sessionFiles, setSessionFiles] = useState<FileEntry[]>([]);
  const [selectedSession, setSelectedSession] = useState<MockSession | null>(null);
  const [tick, setTick] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [sess, blocked, detail] = await Promise.allSettled([
          apiFetch<MockSession[]>('intruder', '/api/v1/intruder/sessions'),
          apiFetch<BlockedIP[]>('intruder', '/api/v1/intruder/blocked'),
          apiFetch<{ commands: CommandEntry[]; network: NetworkEntry[]; files: FileEntry[] }>('intruder', '/api/v1/intruder/session-data'),
        ]);
        if (cancelled) return;
        if (sess.status === 'fulfilled') {
          setSessions(extractArray(sess.value).map((session) => {
            const stabilised = normaliseSession(session);
            const raw = session as Record<string, unknown>;
            return {
              id: stabilised.id,
              sourceIP: String(raw?.sourceIP || raw?.sourceIp || ''),
              entryPoint: stabilised.entryPoint,
              startTime: String(raw?.startTime || stabilised.timestamp),
              commandCount: Number(raw?.commandCount || raw?.commands || 0),
              risk: stabilised.severity === 'critical' || stabilised.severity === 'high' || stabilised.severity === 'medium' ? stabilised.severity : 'medium',
              status: stabilised.status === 'terminated' ? 'terminated' : (String(raw?.status || 'active') as SessionStatus),
              geo: [raw?.city, raw?.country].filter(Boolean).join(', ') || 'Unknown',
            };
          }));
        }
        if (blocked.status === 'fulfilled') {
          setBlockedList(extractArray(blocked.value).map((item) => {
            const raw = item as Record<string, unknown>;
            return {
              ip: String(raw?.ip || ''),
              blockedBy: String(raw?.blockedBy || raw?.blocked_by || ''),
              reason: String(raw?.reason || ''),
              ts: String(raw?.blockedAt || raw?.ts || ''),
            };
          }));
        }
        if (detail.status === 'fulfilled') {
          const d = (detail.value as any)?.data || detail.value;
          setSessionCommands(d?.commands ?? []);
          setSessionNetwork(d?.network ?? []);
          setSessionFiles(d?.files ?? []);
        }
      } catch { /* keep empty state */ }
    }

    load();
    const handler = () => load();
    window.addEventListener('eye_mock_config_changed', handler);
    return () => { cancelled = true; window.removeEventListener('eye_mock_config_changed', handler); };
  }, []);

  // Duration tick every second
  useEffect(() => {
    intervalRef.current = setInterval(() => setTick(t => t + 1), 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);
  void tick; // used only to trigger re-render for duration

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleKill(session: MockSession) {
    let blockAlso = false;
    const confirmed = await showConfirmDialog({
      title: 'Kill Session',
      message: `Terminate session from ${session.sourceIP}? This will cut the connection immediately.`,
      confirmLabel: 'Kill Session',
      variant: 'destructive',
    });
    if (!confirmed) return;

    // Ask about blocking
    blockAlso = await showConfirmDialog({
      title: 'Block IP?',
      message: `Also block ${session.sourceIP} permanently?`,
      confirmLabel: 'Block IP',
      cancelLabel: 'Skip',
      variant: 'warning',
    });

    setSessions(prev => prev.map(s => s.id === session.id ? { ...s, status: 'terminated' as SessionStatus } : s));
    if (selectedSession?.id === session.id) {
      setSelectedSession(prev => prev ? { ...prev, status: 'terminated' as SessionStatus } : prev);
    }

    if (blockAlso) {
      const user = getCurrentUser();
      setBlockedList(prev => [{ ip: session.sourceIP, blockedBy: user?.name ?? 'Analyst', reason: 'Session killed', ts: new Date().toISOString() }, ...prev]);
    }

    const user = getCurrentUser();
    const role = getCurrentRole();
    auditService.emit({
      actorId: user?.id ?? 'unknown', actorRole: role ?? 'E',
      action: 'response.kill_process', targetType: 'session', targetId: session.id,
      result: 'success', metadata: { sessionId: session.id, blockAlso },
    });
    showToast(`Session ${session.id} terminated.`);
  }

  async function handleBlock(session: MockSession) {
    const confirmed = await showConfirmDialog({
      title: 'Block IP',
      message: `Block ${session.sourceIP} permanently? All traffic from this IP will be denied.`,
      confirmLabel: 'Block IP',
      variant: 'destructive',
    });
    if (!confirmed) return;
    const user = getCurrentUser();
    const role = getCurrentRole();
    setBlockedList(prev => [{ ip: session.sourceIP, blockedBy: user?.name ?? 'Analyst', reason: 'Manually blocked', ts: new Date().toISOString() }, ...prev]);
    auditService.emit({
      actorId: user?.id ?? 'unknown', actorRole: role ?? 'E',
      action: 'response.block_ip', targetType: 'ip', targetId: session.sourceIP,
      result: 'success', metadata: {},
    });
    showToast(`${session.sourceIP} blocked.`);
  }

  async function handleUnblock(ip: string) {
    const confirmed = await showConfirmDialog({
      title: 'Unblock IP',
      message: `Remove ${ip} from the block list?`,
      confirmLabel: 'Unblock',
      variant: 'warning',
    });
    if (!confirmed) return;
    setBlockedList(prev => prev.filter(b => b.ip !== ip));
    const user = getCurrentUser();
    const role = getCurrentRole();
    auditService.emit({
      actorId: user?.id ?? 'unknown', actorRole: role ?? 'E',
      action: 'response.unblock_ip', targetType: 'ip', targetId: ip,
      result: 'success', metadata: {},
    });
    showToast(`${ip} unblocked.`);
  }

  const activeSessions = sessions.filter(s => s.status === 'active');

  const thStyle: React.CSSProperties = {
    textAlign: 'left', padding: '6px 10px', fontSize: 9, fontWeight: 700,
    color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em',
    borderBottom: '1px solid rgba(255,255,255,0.06)',
  };

  return (
    <div style={{ display: 'flex', height: '100%', gap: 0, minHeight: 0 }}>
      {/* Main content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0, overflowY: 'auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Intruder Live</h1>
            {activeSessions.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '2px 8px', borderRadius: 20, background: 'rgba(239,68,68,0.12)' }}>
                <Radio size={10} style={{ color: 'var(--critical)', animation: 'pulse 1.5s ease-in-out infinite' }} />
                <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--critical)' }}>LIVE</span>
              </div>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <GenerateReportButton pageTitle="Intruder Live" />
            <MockToggle page="intruder" />
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
          {[
            { label: 'Active Sessions',    value: activeSessions.length,  color: 'var(--critical)' },
            { label: 'Commands Executed',  value: 247,                     color: 'var(--high)' },
            { label: 'Traps Triggered',    value: 8,                       color: 'var(--medium)' },
            { label: 'IPs Blocked',        value: blockedList.length,      color: 'var(--low)' },
          ].map(card => (
            <GlassCard key={card.label} className="p-4">
              <p style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>{card.label}</p>
              <p style={{ fontSize: 22, fontWeight: 700, color: card.color }}>{card.value}</p>
            </GlassCard>
          ))}
        </div>

        {/* Attack Map */}
        <AttackMap sessions={sessions} />

        {/* Active Sessions Table */}
        <GlassCard className="p-0 overflow-hidden">
          <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Active Sessions</p>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
            <thead>
              <tr>
                {['Session ID', 'Source IP', 'Entry Point', 'Duration', 'Commands', 'Risk', 'Status', 'Actions'].map(h => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sessions.map(session => (
                <tr key={session.id}
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: selectedSession?.id === session.id ? 'rgba(0,191,255,0.04)' : 'transparent' }}>
                  <td style={{ padding: '8px 10px', fontFamily: 'monospace', color: 'var(--text-muted)', fontSize: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      {session.status === 'active' && <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--critical)', animation: 'pulse 1.5s ease-in-out infinite', flexShrink: 0 }} />}
                      {session.id}
                    </div>
                  </td>
                  <td style={{ padding: '8px 10px', fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-primary)' }}>{session.sourceIP}</td>
                  <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>{session.entryPoint}</td>
                  <td style={{ padding: '8px 10px', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{computeDuration(session.startTime)}</td>
                  <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>{session.commandCount}</td>
                  <td style={{ padding: '8px 10px' }}>
                    <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 4, textTransform: 'uppercase', background: `${RISK_COLOUR[session.risk]}22`, color: RISK_COLOUR[session.risk] }}>
                      {session.risk}
                    </span>
                  </td>
                  <td style={{ padding: '8px 10px', fontWeight: 600, fontSize: 10, color: session.status === 'active' ? 'var(--critical)' : session.status === 'monitoring' ? 'var(--medium)' : 'var(--text-muted)', textTransform: 'capitalize' }}>
                    {session.status}
                  </td>
                  <td style={{ padding: '8px 10px' }}>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button onClick={() => setSelectedSession(prev => prev?.id === session.id ? null : session)}
                        style={{ fontSize: 9, fontWeight: 600, padding: '3px 8px', borderRadius: 5, cursor: 'pointer', border: '1px solid rgba(0,191,255,0.3)', background: 'rgba(0,191,255,0.08)', color: 'var(--accent)' }}>
                        View
                      </button>
                      {session.status !== 'terminated' && (
                        <button onClick={() => handleKill(session)}
                          style={{ fontSize: 9, fontWeight: 600, padding: '3px 8px', borderRadius: 5, cursor: 'pointer', border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.08)', color: 'var(--critical)' }}>
                          Kill
                        </button>
                      )}
                      <button onClick={() => handleBlock(session)}
                        style={{ fontSize: 9, fontWeight: 600, padding: '3px 8px', borderRadius: 5, cursor: 'pointer', border: '1px solid rgba(255,106,0,0.3)', background: 'rgba(255,106,0,0.08)', color: 'var(--high)' }}>
                        Block IP
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </GlassCard>

        {/* Blocked IPs Table */}
        <GlassCard className="p-0 overflow-hidden">
          <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Blocked IPs</p>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
            <thead>
              <tr>
                {['IP Address', 'Blocked By', 'Reason', 'Timestamp', 'Actions'].map(h => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {blockedList.map((entry, i) => (
                <tr key={`${entry.ip}-${i}`} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding: '7px 10px', fontFamily: 'monospace', color: 'var(--critical)', fontWeight: 600 }}>{entry.ip}</td>
                  <td style={{ padding: '7px 10px', color: 'var(--text-secondary)' }}>{entry.blockedBy}</td>
                  <td style={{ padding: '7px 10px', color: 'var(--text-secondary)' }}>{entry.reason}</td>
                  <td style={{ padding: '7px 10px', color: 'var(--text-muted)' }}>{new Date(entry.ts).toLocaleString('en-GB')}</td>
                  <td style={{ padding: '7px 10px' }}>
                    {canUnblock && (
                      <button onClick={() => handleUnblock(entry.ip)}
                        style={{ fontSize: 9, fontWeight: 600, padding: '3px 8px', borderRadius: 5, cursor: 'pointer', border: '1px solid rgba(34,197,94,0.3)', background: 'rgba(34,197,94,0.08)', color: '#22c55e' }}>
                        Unblock
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </GlassCard>
      </div>

      {/* Session Detail Panel */}
      <SessionDetail
        session={selectedSession}
        onClose={() => setSelectedSession(null)}
        onKill={handleKill}
        onBlock={handleBlock}
        commands={sessionCommands}
        network={sessionNetwork}
        files={sessionFiles}
      />

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            style={{
              position: 'fixed', bottom: 32, left: '50%', transform: 'translateX(-50%)',
              zIndex: 11500, display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 20px', borderRadius: 16,
              background: 'rgba(2,4,8,0.95)', backdropFilter: 'blur(12px)',
              border: '1px solid rgba(239,68,68,0.3)', boxShadow: '0 0 20px rgba(239,68,68,0.12)',
            }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

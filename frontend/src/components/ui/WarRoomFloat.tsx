import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, Minus, ChevronUp } from 'lucide-react';
import { getWarRoomState, subscribeWarRoom, endWarRoom } from '@/store/warRoomStore';
import { showConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Z } from '@/styles/zindex';

interface WarRoomState {
  active: boolean;
  incidentId: string;
  title: string;
  participantCount: number;
  startTime: Date | null;
}

function useWarRoom(): WarRoomState {
  const [state, setState] = useState(getWarRoomState);
  useEffect(() => subscribeWarRoom(setState), []);
  return state;
}

function formatElapsed(startTime: Date | null): string {
  if (!startTime) return '00:00';
  const secs = Math.floor((Date.now() - startTime.getTime()) / 1000);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const STORAGE_KEY = 'ts_warroom_pos';

function getSavedPos(): { x: number; y: number } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return null;
}

export default function WarRoomFloat() {
  const warRoom = useWarRoom();
  const navigate = useNavigate();
  const [minimised, setMinimised] = useState(false);
  const [elapsed, setElapsed] = useState('00:00');
  const [pos, setPos] = useState<{ x: number; y: number } | null>(getSavedPos);
  const dragging = useRef(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const widgetRef = useRef<HTMLDivElement>(null);

  // Elapsed timer
  useEffect(() => {
    if (!warRoom.active || !warRoom.startTime) return;
    const id = setInterval(() => setElapsed(formatElapsed(warRoom.startTime)), 1000);
    setElapsed(formatElapsed(warRoom.startTime));
    return () => clearInterval(id);
  }, [warRoom.active, warRoom.startTime]);

  // Drag handlers
  function handleMouseDown(e: React.MouseEvent) {
    dragging.current = true;
    const rect = widgetRef.current?.getBoundingClientRect();
    if (rect) {
      dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }
    e.preventDefault();
  }

  useEffect(() => {
    function onMouseMove(e: MouseEvent) {
      if (!dragging.current) return;
      const newPos = {
        x: e.clientX - dragOffset.current.x,
        y: e.clientY - dragOffset.current.y,
      };
      setPos(newPos);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newPos));
    }
    function onMouseUp() {
      dragging.current = false;
    }
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  async function handleEnd() {
    const confirmed = await showConfirmDialog({
      title: 'End War Room',
      message: 'Are you sure you want to end the active War Room session?',
      confirmLabel: 'End Session',
      variant: 'destructive',
    });
    if (confirmed) endWarRoom();
  }

  if (!warRoom.active) return null;

  const posStyle: React.CSSProperties = pos
    ? { position: 'fixed', left: pos.x, top: pos.y }
    : { position: 'fixed', right: 24, bottom: 24 };

  const widgetStyle: React.CSSProperties = {
    ...posStyle,
    zIndex: Z.MENUS_DROPDOWNS,
    background: 'rgba(2, 4, 8, 0.85)',
    backdropFilter: 'blur(16px)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 12,
    pointerEvents: 'auto',
    userSelect: 'none',
  };

  if (minimised) {
    return (
      <div ref={widgetRef} style={{ ...widgetStyle, cursor: 'grab' }} onMouseDown={handleMouseDown}>
        <button
          onClick={() => setMinimised(false)}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '8px 14px', background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-primary)',
          }}
        >
          {/* Pulsing red dot */}
          <span style={{ position: 'relative', width: 8, height: 8, flexShrink: 0 }}>
            <span style={{
              position: 'absolute', inset: 0, borderRadius: '50%',
              background: 'var(--critical)', animation: 'ping 1.5s ease-in-out infinite', opacity: 0.75,
            }} />
            <span style={{ position: 'relative', display: 'block', width: 8, height: 8, borderRadius: '50%', background: 'var(--critical)' }} />
          </span>
          <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--critical)' }}>{warRoom.incidentId}</span>
          <span style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--text-muted)' }}>{elapsed}</span>
          <ChevronUp size={12} style={{ color: 'var(--text-muted)' }} />
        </button>
      </div>
    );
  }

  return (
    <div ref={widgetRef} style={{ ...widgetStyle, width: 280, cursor: 'default' }}>
      {/* Header — draggable */}
      <div
        onMouseDown={handleMouseDown}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)',
          cursor: 'grab', background: 'rgba(239,68,68,0.06)', borderRadius: '12px 12px 0 0',
        }}
      >
        {/* Pulsing red dot */}
        <span style={{ position: 'relative', width: 8, height: 8, flexShrink: 0 }}>
          <span style={{
            position: 'absolute', inset: 0, borderRadius: '50%',
            background: 'var(--critical)', animation: 'ping 1.5s ease-in-out infinite', opacity: 0.75,
          }} />
          <span style={{ position: 'relative', display: 'block', width: 8, height: 8, borderRadius: '50%', background: 'var(--critical)' }} />
        </span>
        <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--critical)' }}>
          LIVE
        </span>
        <span style={{ marginLeft: 'auto', fontSize: 10, fontFamily: 'monospace', color: 'var(--text-muted)' }}>
          {elapsed}
        </span>
        <button
          onMouseDown={e => e.stopPropagation()}
          onClick={() => setMinimised(true)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}
          aria-label="Minimise War Room"
        >
          <Minus size={12} style={{ color: 'var(--text-muted)' }} />
        </button>
      </div>

      {/* Body */}
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div>
          <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>
            {warRoom.title}
          </p>
          <p style={{ fontSize: 10, fontFamily: 'monospace', color: 'rgba(239,68,68,0.8)' }}>
            {warRoom.incidentId}
          </p>
        </div>
        <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {warRoom.participantCount} participant{warRoom.participantCount !== 1 ? 's' : ''}
        </p>

        {/* Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            onClick={() => navigate('/collaboration')}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              padding: '8px 0', borderRadius: 8, fontSize: 12, fontWeight: 600,
              background: 'rgba(0,229,255,0.12)', color: '#00E5FF',
              border: '1px solid rgba(0,229,255,0.25)', cursor: 'pointer',
            }}
          >
            <Video size={13} /> Open Meet
          </button>
          <button
            onClick={handleEnd}
            style={{
              padding: '8px 0', borderRadius: 8, fontSize: 12, fontWeight: 600,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: 'var(--text-muted)', cursor: 'pointer',
            }}
          >
            End
          </button>
        </div>
      </div>
    </div>
  );
}

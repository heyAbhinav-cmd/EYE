interface WorkflowBarProps {
  stages: string[];
  current: string;
  onStageClick?: (stage: string) => void;
}

export default function WorkflowBar({ stages, current, onStageClick }: WorkflowBarProps) {
  const currentIdx = stages.indexOf(current);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, overflowX: 'auto' }}>
      {stages.map((stage, i) => {
        const done   = i < currentIdx;
        const active = i === currentIdx;

        return (
          <div key={stage} style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            <button
              onClick={() => onStageClick?.(stage)}
              disabled={!onStageClick}
              style={{
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 700,
                cursor: onStageClick ? 'pointer' : 'default',
                border: active ? '1px solid var(--accent)' : done ? '1px solid rgba(0,191,255,0.3)' : '1px solid rgba(255,255,255,0.08)',
                background: done ? 'rgba(0,191,255,0.15)' : active ? 'rgba(0,191,255,0.1)' : 'transparent',
                color: done ? 'var(--accent)' : active ? 'var(--accent)' : 'var(--text-muted)',
                animation: active ? 'none' : undefined,
                boxShadow: active ? '0 0 8px rgba(0,191,255,0.3)' : 'none',
                transition: 'all 0.15s',
                whiteSpace: 'nowrap',
              }}
            >
              {done && '✓ '}{stage}
            </button>
            {i < stages.length - 1 && (
              <div style={{ width: 16, height: 1, background: done ? 'rgba(0,191,255,0.3)' : 'rgba(255,255,255,0.1)', flexShrink: 0 }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

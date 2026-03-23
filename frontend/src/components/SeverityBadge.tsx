import type { AlertSeverity } from '@/types/alert';

const CONFIG: Record<AlertSeverity, { label: string; colour: string; bg: string }> = {
  critical: { label: 'CRITICAL', colour: 'var(--critical)', bg: 'rgba(255,43,43,0.12)' },
  high:     { label: 'HIGH',     colour: 'var(--high)',     bg: 'rgba(255,106,0,0.12)' },
  medium:   { label: 'MEDIUM',   colour: 'var(--medium)',   bg: 'rgba(255,196,0,0.12)' },
  low:      { label: 'LOW',      colour: 'var(--low)',      bg: 'rgba(77,166,255,0.12)' },
  info:     { label: 'INFO',     colour: 'var(--info)',     bg: 'rgba(154,163,178,0.12)' },
};

interface SeverityBadgeProps {
  severity: AlertSeverity;
  size?: 'sm' | 'md';
}

export default function SeverityBadge({ severity, size = 'sm' }: SeverityBadgeProps) {
  const { label, colour, bg } = CONFIG[severity];
  return (
    <span
      className={`inline-block font-bold rounded leading-none ${size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-1.5 py-0.5 text-[9px]'}`}
      style={{ color: colour, background: bg, border: `1px solid ${colour}22` }}
    >
      {label}
    </span>
  );
}

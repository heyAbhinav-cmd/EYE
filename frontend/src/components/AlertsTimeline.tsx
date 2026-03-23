import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import GlassCard from '@/components/GlassCard';
import { Activity } from 'lucide-react';

interface TimelinePoint {
  hour: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

interface AlertsTimelineProps {
  data: TimelinePoint[];
  loading?: boolean;
  error?: string | null;
}

const SERIES = [
  { key: 'critical', colour: '#ff2b2b' },
  { key: 'high',     colour: '#ff6a00' },
  { key: 'medium',   colour: '#ffc400' },
  { key: 'low',      colour: '#4da6ff' },
] as const;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-lg px-3 py-2 text-xs space-y-1"
      style={{ background: 'rgba(15,18,25,0.95)', border: '1px solid rgba(255,255,255,0.08)' }}
    >
      <p className="font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</p>
      {(payload as Array<{ name: string; value: number; color: string }>).map(p => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: <span className="font-bold">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

export default function AlertsTimeline({ data, loading, error }: AlertsTimelineProps) {
  return (
    <GlassCard className="p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity size={14} style={{ color: 'var(--accent)' }} />
          <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Alerts Timeline (24h)
          </h2>
        </div>
        {/* Legend */}
        <div className="flex items-center gap-3">
          {SERIES.map(s => (
            <div key={s.key} className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ background: s.colour }} />
              <span className="text-[10px] capitalize" style={{ color: 'var(--text-muted)' }}>
                {s.key}
              </span>
            </div>
          ))}
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center" style={{ height: 180 }}>
          <div className="w-6 h-6 rounded-full border-2 border-white/10 border-t-[var(--accent)] animate-spin" />
        </div>
      )}

      {error && !loading && (
        <p className="text-sm" style={{ color: 'var(--critical)', height: 180 }}>{error}</p>
      )}

      {!loading && !error && data.length === 0 && (
        <div className="flex items-center justify-center" style={{ height: 180 }}>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No timeline data</p>
        </div>
      )}

      {!loading && !error && data.length > 0 && (
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              {SERIES.map(s => (
                <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="10%" stopColor={s.colour} stopOpacity={0.3} />
                  <stop offset="90%" stopColor={s.colour} stopOpacity={0.02} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis
              dataKey="hour"
              tick={{ fill: 'var(--text-muted)', fontSize: 9 }}
              tickLine={false}
              axisLine={false}
              interval={2}
            />
            <YAxis
              tick={{ fill: 'var(--text-muted)', fontSize: 9 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            {SERIES.map(s => (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                stroke={s.colour}
                strokeWidth={1.5}
                fill={`url(#grad-${s.key})`}
                style={{ filter: `drop-shadow(0 0 4px ${s.colour}88)` }}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      )}
    </GlassCard>
  );
}

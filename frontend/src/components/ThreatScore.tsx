import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import GlassCard from '@/components/GlassCard';

interface ThreatScoreProps {
  score: number;
  trend: 'up' | 'down' | 'stable';
  criticalAlerts: number;
  totalAlerts24h: number;
  loading?: boolean;
  error?: string | null;
}

function scoreColour(score: number): string {
  if (score >= 75) return 'var(--critical)';
  if (score >= 50) return 'var(--high)';
  if (score >= 25) return 'var(--medium)';
  return 'var(--low)';
}

export default function ThreatScore({
  score,
  trend,
  criticalAlerts,
  totalAlerts24h,
  loading,
  error,
}: ThreatScoreProps) {
  const colour = scoreColour(score);

  const TrendIcon =
    trend === 'up' ? TrendingUp :
    trend === 'down' ? TrendingDown :
    Minus;

  const trendColour =
    trend === 'up' ? 'var(--critical)' :
    trend === 'down' ? 'var(--low)' :
    'var(--text-muted)';

  return (
    <GlassCard className="p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
          Threat Score
        </h2>
        {!loading && !error && (
          <TrendIcon size={14} style={{ color: trendColour }} />
        )}
      </div>

      {loading && (
        <div className="flex-1 flex items-center justify-center py-6">
          <div className="w-8 h-8 rounded-full border-2 border-white/10 border-t-[var(--accent)] animate-spin" />
        </div>
      )}

      {error && !loading && (
        <p className="text-sm py-4" style={{ color: 'var(--critical)' }}>{error}</p>
      )}

      {!loading && !error && (
        <>
          <div className="text-center py-2">
            <span
              className="text-6xl font-bold tabular-nums"
              style={{ color: colour, textShadow: `0 0 30px ${colour}55` }}
            >
              {score}
            </span>
            <span className="text-xl font-light ml-1" style={{ color: 'var(--text-muted)' }}>/100</span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/[0.05]">
            <div className="text-center">
              <p className="text-lg font-bold" style={{ color: 'var(--critical)' }}>
                {criticalAlerts}
              </p>
              <p className="text-[10px] uppercase tracking-wider mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Critical Alerts
              </p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                {totalAlerts24h}
              </p>
              <p className="text-[10px] uppercase tracking-wider mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Alerts 24h
              </p>
            </div>
          </div>
        </>
      )}
    </GlassCard>
  );
}

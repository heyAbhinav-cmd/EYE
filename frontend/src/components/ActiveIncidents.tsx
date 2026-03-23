import { Link } from 'react-router-dom';
import { ArrowRight, Siren } from 'lucide-react';
import GlassCard from '@/components/GlassCard';

interface Incident {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: string;
  alertCount: number;
  createdAt: string;
}

interface ActiveIncidentsProps {
  incidents: Incident[];
  totalActive: number;
  loading?: boolean;
  error?: string | null;
}

const SEVERITY_COLOUR: Record<string, string> = {
  critical: 'var(--critical)',
  high:     'var(--high)',
  medium:   'var(--medium)',
  low:      'var(--low)',
};

const SEVERITY_BG: Record<string, string> = {
  critical: 'rgba(255,43,43,0.12)',
  high:     'rgba(255,106,0,0.12)',
  medium:   'rgba(255,196,0,0.12)',
  low:      'rgba(77,166,255,0.12)',
};

function relativeTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

export default function ActiveIncidents({
  incidents,
  totalActive,
  loading,
  error,
}: ActiveIncidentsProps) {
  const safeIncidents = incidents || [];
  return (
    <GlassCard className="p-5 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Siren size={14} style={{ color: 'var(--accent)' }} />
          <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Active Incidents
          </h2>
        </div>
        <span
          className="text-xs font-bold px-2 py-0.5 rounded-full"
          style={{ background: 'rgba(255,43,43,0.15)', color: 'var(--critical)' }}
        >
          {totalActive}
        </span>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-8">
          <div className="w-6 h-6 rounded-full border-2 border-white/10 border-t-[var(--accent)] animate-spin" />
        </div>
      )}

      {error && !loading && (
        <p className="text-sm py-4" style={{ color: 'var(--critical)' }}>{error}</p>
      )}

      {!loading && !error && safeIncidents.length === 0 && (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <Siren size={24} style={{ color: 'var(--text-muted)' }} />
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No active incidents</p>
        </div>
      )}

      {!loading && !error && safeIncidents.length > 0 && (
        <div className="space-y-1.5">
          {safeIncidents.map(inc => (
            <div
              key={inc.id}
              className="flex items-center gap-3 px-3 py-2 rounded-lg transition-colors"
              style={{
                background: SEVERITY_BG[inc.severity],
                borderLeft: `2px solid ${SEVERITY_COLOUR[inc.severity]}`,
              }}
            >
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                  {inc.title}
                </p>
                <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {inc.id} · {inc.alertCount} alert{inc.alertCount !== 1 ? 's' : ''} · {relativeTime(inc.createdAt)}
                </p>
              </div>
              <span
                className="text-[10px] font-medium px-1.5 py-0.5 rounded uppercase flex-shrink-0"
                style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)' }}
              >
                {inc.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && (
        <Link
          to="/incidents"
          className="flex items-center gap-1.5 text-xs mt-1 transition-colors hover:opacity-80"
          style={{ color: 'var(--accent)' }}
        >
          View all incidents <ArrowRight size={11} />
        </Link>
      )}
    </GlassCard>
  );
}

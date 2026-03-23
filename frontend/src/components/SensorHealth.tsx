import { Wifi, WifiOff, AlertCircle } from 'lucide-react';
import GlassCard from '@/components/GlassCard';

interface SensorStatus {
  name: string;
  type: 'IDS' | 'endpoint' | 'decoy' | 'firewall';
  status: 'online' | 'degraded' | 'offline';
  lastSeen: string;
}

interface SensorHealthProps {
  sensors: SensorStatus[];
  loading?: boolean;
  error?: string | null;
}

const STATUS_CONFIG = {
  online:   { colour: '#22c55e', icon: Wifi,        label: 'Online' },
  degraded: { colour: 'var(--medium)', icon: AlertCircle, label: 'Degraded' },
  offline:  { colour: 'var(--critical)', icon: WifiOff,   label: 'Offline' },
} as const;

const TYPE_LABEL: Record<SensorStatus['type'], string> = {
  IDS:      'IDS',
  endpoint: 'EDR',
  decoy:    'Decoy',
  firewall: 'FW',
};

function lastSeenShort(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60000);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h`;
}

export default function SensorHealth({ sensors, loading, error }: SensorHealthProps) {
  const safeSensors = sensors || [];
  const online   = safeSensors.filter(s => s.status === 'online').length;
  const degraded = safeSensors.filter(s => s.status === 'degraded').length;
  const offline  = safeSensors.filter(s => s.status === 'offline').length;

  return (
    <GlassCard className="p-5 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
          Sensor Health
        </h2>
        {!loading && !error && (
          <div className="flex items-center gap-2 text-[10px]">
            <span style={{ color: '#22c55e' }}>{online} up</span>
            {degraded > 0 && <span style={{ color: 'var(--medium)' }}>{degraded} deg</span>}
            {offline > 0  && <span style={{ color: 'var(--critical)' }}>{offline} down</span>}
          </div>
        )}
      </div>

      {loading && (
        <div className="flex items-center justify-center py-8">
          <div className="w-6 h-6 rounded-full border-2 border-white/10 border-t-[var(--accent)] animate-spin" />
        </div>
      )}

      {error && !loading && (
        <p className="text-sm py-4" style={{ color: 'var(--critical)' }}>{error}</p>
      )}

      {!loading && !error && sensors.length === 0 && (
        <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>No sensors found</p>
      )}

      {!loading && !error && safeSensors.length > 0 && (
        <div className="space-y-2">
          {safeSensors.map(sensor => {
            const cfg = STATUS_CONFIG[sensor.status];
            const Icon = cfg.icon;
            return (
              <div key={sensor.name}>
                <div
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg"
                  style={{ background: 'var(--bg-base)', border: '1px solid rgba(255,255,255,0.04)' }}
                >
                  <Icon size={12} style={{ color: cfg.colour, flexShrink: 0 }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                      {sensor.name}
                    </p>
                  </div>
                  <span
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase flex-shrink-0"
                    style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
                  >
                    {TYPE_LABEL[sensor.type]}
                  </span>
                  <span className="text-[9px] flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
                    {lastSeenShort(sensor.lastSeen)}
                  </span>
                </div>
                {sensor.status === 'degraded' && (
                  <p className="text-[9px] mt-0.5 pl-3" style={{ color: 'var(--medium)' }}>
                    AI: Unusual silence — possible evasion technique
                  </p>
                )}
                {sensor.status === 'offline' && (
                  <p className="text-[9px] mt-0.5 pl-3" style={{ color: 'var(--critical)' }}>
                    AI: Sensor dark — verify physically or check network path
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}

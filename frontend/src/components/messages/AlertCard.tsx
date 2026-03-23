import { AlertTriangle, ExternalLink } from 'lucide-react';
import GlassCard from '@/components/GlassCard';

interface AlertCardProps {
  content: string;
  linkedEntityId?: string;
}

// Parse: "Alert Linked — ALT-009 — TOR Exit Node Activity — Severity: High — Source: FireEye"
function parseContent(content: string) {
  const parts = content.split(' — ');
  const severityPart = parts.find((p) => p.startsWith('Severity:'));
  const sourcePart = parts.find((p) => p.startsWith('Source:'));
  return {
    id: parts[1] ?? '',
    title: parts[2] ?? '',
    severity: severityPart?.replace('Severity: ', '') ?? '',
    source: sourcePart?.replace('Source: ', '') ?? '',
  };
}

const SEVERITY_COLOURS: Record<string, { colour: string; bg: string }> = {
  Critical: { colour: 'var(--critical)', bg: 'rgba(255,43,43,0.12)' },
  High:     { colour: 'var(--high)',     bg: 'rgba(255,106,0,0.12)' },
  Medium:   { colour: 'var(--medium)',   bg: 'rgba(255,196,0,0.12)' },
  Low:      { colour: 'var(--low)',      bg: 'rgba(77,166,255,0.12)' },
};

export default function AlertCard({ content, linkedEntityId }: AlertCardProps) {
  const { id, title, severity, source } = parseContent(content);
  const sev = SEVERITY_COLOURS[severity] ?? SEVERITY_COLOURS.Medium;

  return (
    <GlassCard className="rounded-xl p-3 max-w-sm">
      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <div
          className="w-6 h-6 rounded flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(255,106,0,0.12)' }}
        >
          <AlertTriangle size={12} style={{ color: 'var(--high)' }} />
        </div>
        <span
          className="text-[10px] font-semibold uppercase tracking-widest"
          style={{ color: 'var(--text-muted)' }}
        >
          Alert Linked
        </span>
        <ExternalLink
          size={11}
          className="ml-auto cursor-pointer hover:opacity-80"
          style={{ color: 'var(--text-muted)' }}
        />
      </div>

      {/* ID + Title */}
      <div className="flex items-center gap-2 mb-2">
        <span
          className="font-mono text-xs font-bold"
          style={{ color: 'var(--high)' }}
        >
          {id || linkedEntityId}
        </span>
        <span className="text-xs truncate" style={{ color: 'var(--text-primary)' }}>
          {title}
        </span>
      </div>

      {/* Severity + Source */}
      <div className="flex items-center gap-2">
        <span
          className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase"
          style={{ color: sev.colour, background: sev.bg, border: `1px solid ${sev.colour}22` }}
        >
          {severity}
        </span>
        {source && (
          <span
            className="text-[10px]"
            style={{ color: 'var(--text-muted)' }}
          >
            via {source}
          </span>
        )}
      </div>
    </GlassCard>
  );
}

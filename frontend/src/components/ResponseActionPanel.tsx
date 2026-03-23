import { useState } from 'react';
import { ShieldBan, Server, Skull, CheckCircle2, Loader2 } from 'lucide-react';
import { hasMinimumRole, getCurrentUser, getCurrentRole } from '@/services/authService';
import { auditService } from '@/services/auditService';
import { showConfirmDialog } from '@/components/ui/ConfirmDialog';

export type ResponseEntity = {
  id: string;
  type: 'incident' | 'alert';
  sourceIP?: string;
  hostname?: string;
  pid?: string | number;
  title?: string;
};

interface ResponseActionPanelProps {
  entity: ResponseEntity;
  onAction: (action: string, target: string) => void;
}

type ActionVariant = 'danger' | 'warning' | 'destructive' | 'primary';

interface ActionButtonProps {
  label: string;
  target?: string;
  actionKey: string;
  actioned: string[];
  loading: string | null;
  onClick: () => void;
  variant: ActionVariant;
  icon: React.ReactNode;
}

const VARIANT_STYLES: Record<ActionVariant, { border: string; color: string; bg: string; glowColor: string }> = {
  danger:      { border: '#ef4444', color: '#ef4444', bg: 'rgba(239,68,68,0.08)',    glowColor: 'rgba(239,68,68,0.4)' },
  warning:     { border: '#f97316', color: '#f97316', bg: 'rgba(249,115,22,0.08)',   glowColor: 'rgba(249,115,22,0.4)' },
  destructive: { border: '#dc2626', color: '#ef4444', bg: 'rgba(220,38,38,0.08)',    glowColor: 'rgba(220,38,38,0.6)' },
  primary:     { border: '#00bfff', color: '#00bfff', bg: 'rgba(0,191,255,0.08)',    glowColor: 'rgba(0,191,255,0.4)' },
};

function ActionButton({ label, target, actionKey, actioned, loading, onClick, variant, icon }: ActionButtonProps) {
  const done = actioned.includes(actionKey);
  const isLoading = loading === actionKey;
  const style = VARIANT_STYLES[variant];

  return (
    <button
      disabled={done || isLoading || loading !== null}
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '9px 12px',
        borderRadius: 8,
        border: `1px solid ${done ? 'rgba(255,255,255,0.1)' : style.border + '55'}`,
        background: done ? 'rgba(255,255,255,0.04)' : style.bg,
        color: done ? '#475569' : style.color,
        fontSize: 12,
        fontWeight: 600,
        cursor: done || isLoading ? 'not-allowed' : 'pointer',
        opacity: (done || (loading !== null && !isLoading)) ? 0.5 : 1,
        transition: 'all 0.2s',
        boxShadow: isLoading ? `0 0 12px ${style.glowColor}` : 'none',
        textAlign: 'left',
      }}
    >
      <span style={{ flexShrink: 0, display: 'flex' }}>
        {done ? (
          <CheckCircle2 size={14} style={{ color: '#22c55e' }} />
        ) : isLoading ? (
          <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
        ) : icon}
      </span>
      <span style={{ flex: 1 }}>
        {done ? `${label} — Done` : label}
      </span>
      {!done && target && (
        <span style={{ fontSize: 10, fontFamily: 'monospace', opacity: 0.7, maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {target}
        </span>
      )}
    </button>
  );
}

export default function ResponseActionPanel({ entity, onAction }: ResponseActionPanelProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [actioned, setActioned] = useState<string[]>([]);

  const currentUser = getCurrentUser();
  const currentRole = getCurrentRole();

  async function handleAction(action: string, target: string, requiresConfirm = false) {
    if (!target) return;

    if (requiresConfirm) {
      const confirmed = await showConfirmDialog({
        title: 'Confirm Action',
        message: `Execute ${action.replace(/_/g, ' ')} on ${target}?`,
        confirmLabel: 'Confirm',
        variant: 'destructive',
      });
      if (!confirmed) return;
    }

    setLoading(action);
    await new Promise(r => setTimeout(r, 1200));
    setActioned(prev => [...prev, action]);
    setLoading(null);
    onAction(action, target);

    auditService.emit({
      action: `response.${action}`,
      targetId: entity.id,
      targetType: entity.type,
      actorId: currentUser?.id ?? 'unknown',
      actorRole: currentRole ?? 'E',
      result: 'success',
      metadata: { target, entityTitle: entity.title },
    });
  }

  const hasContainmentActions =
    hasMinimumRole('D') && entity.sourceIP ||
    hasMinimumRole('C') && entity.hostname ||
    hasMinimumRole('B') && entity.pid;

  return (
    <div
      style={{
        background: 'rgba(10,14,20,0.6)',
        border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: 12,
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <p
        style={{
          fontSize: 10,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: '#475569',
          marginBottom: 0,
        }}
      >
        Response Actions
      </p>

      {/* Section 1 — Containment */}
      {hasContainmentActions && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <p style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#374151', fontWeight: 600 }}>
            Containment
          </p>

          {hasMinimumRole('D') && entity.sourceIP && (
            <ActionButton
              label="Block IP"
              target={entity.sourceIP}
              actionKey="block_ip"
              actioned={actioned}
              loading={loading}
              onClick={() => handleAction('block_ip', entity.sourceIP!)}
              variant="danger"
              icon={<ShieldBan size={14} />}
            />
          )}

          {hasMinimumRole('C') && entity.hostname && (
            <ActionButton
              label="Isolate Host"
              target={entity.hostname}
              actionKey="isolate_host"
              actioned={actioned}
              loading={loading}
              onClick={() => handleAction('isolate_host', entity.hostname!)}
              variant="warning"
              icon={<Server size={14} />}
            />
          )}

          {hasMinimumRole('B') && entity.pid && (
            <ActionButton
              label="Kill Process"
              target={`PID ${entity.pid}`}
              actionKey="kill_process"
              actioned={actioned}
              loading={loading}
              onClick={() => handleAction('kill_process', String(entity.pid!), true)}
              variant="destructive"
              icon={<Skull size={14} />}
            />
          )}
        </div>
      )}

      {/* Divider */}
      {hasContainmentActions && hasMinimumRole('C') && (
        <div style={{ height: 1, background: 'rgba(255,255,255,0.05)' }} />
      )}

      {/* Section 2 — Workflow */}
      {hasMinimumRole('C') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <p style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#374151', fontWeight: 600 }}>
            Workflow
          </p>
          <ActionButton
            label="Mark Resolved"
            target={entity.id}
            actionKey="mark_resolved"
            actioned={actioned}
            loading={loading}
            onClick={() => handleAction('mark_resolved', entity.id)}
            variant="primary"
            icon={<CheckCircle2 size={14} />}
          />
        </div>
      )}

      {/* No actions available */}
      {!hasMinimumRole('C') && (
        <p style={{ fontSize: 11, color: '#475569', textAlign: 'center', padding: '8px 0' }}>
          Level C+ required for response actions
        </p>
      )}
    </div>
  );
}

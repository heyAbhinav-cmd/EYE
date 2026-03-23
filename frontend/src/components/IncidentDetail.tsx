import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Users, ShieldCheck, Link as LinkIcon, Sparkles, RefreshCw, MessageSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import SeverityBadge from '@/components/SeverityBadge';
import IncidentTimeline from '@/components/IncidentTimeline';
import WorkflowBar from '@/components/ui/WorkflowBar';
import ResponseActionPanel from '@/components/ResponseActionPanel';
import type { Incident, IncidentStatus } from '@/types/incident';
import { hasMinimumRole, getCurrentUser, getCurrentRole } from '@/services/authService';
import { incidentService } from '@/services/incidentService';
import { auditService } from '@/services/auditService';
import { llmService } from '@/services/llmService';
import { mockConfig } from '@/utils/mockConfig';

interface IncidentDetailProps {
  incident: Incident | null;
  open: boolean;
  onClose: () => void;
  onStatusChange: (id: string, newStatus: IncidentStatus) => void;
  onAssign: (id: string, userId: string) => void;
}

const STATUS_OPTIONS: IncidentStatus[] = ['open', 'investigating', 'contained', 'resolved', 'closed'];
const STATUS_LABELS: Record<IncidentStatus, string> = {
  open:         'Open',
  investigating: 'Investigating',
  contained:    'Contained',
  resolved:     'Resolved',
  closed:       'Closed',
};

const LIFECYCLE_STAGES = ['Validate', 'Investigate', 'Contain', 'Eradicate', 'Recover', 'Report', 'Improve'];
const STATUS_TO_STAGE: Record<IncidentStatus, string> = {
  open:          'Validate',
  investigating: 'Investigate',
  contained:     'Contain',
  resolved:      'Recover',
  closed:        'Improve',
};

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 py-1.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
      <span className="w-24 flex-shrink-0 text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
        {label}
      </span>
      <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{value}</span>
    </div>
  );
}

function formatTs(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
}

export default function IncidentDetail({
  incident,
  open,
  onClose,
  onStatusChange,
  onAssign,
}: IncidentDetailProps) {
  const canMutate = hasMinimumRole('B');
  const users = incidentService.getUsers();
  const navigate = useNavigate();

  const [aiSummary, setAiSummary]     = useState<string | null>(null);
  const [aiLoading, setAiLoading]     = useState(false);
  const [workflowStage, setWorkflowStage] = useState(() => incident ? STATUS_TO_STAGE[incident.status] : 'Validate');
  const currentStage = workflowStage;

  // Reset AI summary and workflow stage when incident changes
  useEffect(() => {
    setAiSummary(null);
    setWorkflowStage(incident ? STATUS_TO_STAGE[incident.status] : 'Validate');
  }, [incident?.id]);

  const STAGE_TO_STATUS: Record<string, IncidentStatus> = {
    Validate:    'open',
    Investigate: 'investigating',
    Contain:     'contained',
    Eradicate:   'contained',
    Recover:     'resolved',
    Report:      'closed',
    Improve:     'closed',
  };

  async function handleStageClick(stage: string) {
    if (!incident) return;
    const stageIndex = LIFECYCLE_STAGES.indexOf(stage);
    const currentIndex = LIFECYCLE_STAGES.indexOf(workflowStage);
    if (stageIndex < currentIndex) return; // forward-only
    const prevStage = workflowStage;
    setWorkflowStage(stage);
    const newStatus = STAGE_TO_STATUS[stage];
    if (newStatus && newStatus !== incident.status) {
      const result = await incidentService.updateStatus(incident.id, newStatus);
      if (result.ok) onStatusChange(incident.id, newStatus);
    }
    const actor = getCurrentUser();
    auditService.emit({
      action: 'incident.stage_changed',
      targetId: incident.id,
      targetType: 'incident',
      actorId: actor?.id ?? 'unknown',
      actorRole: getCurrentRole() ?? 'B',
      result: 'success',
      metadata: { from: prevStage, to: stage },
    });
  }

  async function generateAiSummary() {
    if (!incident) return;
    if (!mockConfig.isEnabled('incidents') && !llmService.canGenerateLive()) {
      setAiSummary('No live AI context available.');
      return;
    }
    setAiLoading(true);
    try {
      const result = await llmService.generate(
        `Incident: ${incident.title}\nSeverity: ${incident.severity}\nStatus: ${incident.status}\nLinked alerts: ${incident.alertIds.join(', ')}\n\nProvide a concise 2-3 sentence incident summary for the SOC team.`,
        'You are a SOC analyst AI assistant. Summarise the incident clearly and concisely.',
        'incidents'
      );
      setAiSummary(result);
    } catch {
      setAiSummary('No live AI context available.');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleStatusChange(e: React.ChangeEvent<HTMLSelectElement>) {
    if (!incident) return;
    const result = await incidentService.updateStatus(incident.id, e.target.value as IncidentStatus);
    if (result.ok) onStatusChange(incident.id, e.target.value as IncidentStatus);
  }

  async function handleAssign(e: React.ChangeEvent<HTMLSelectElement>) {
    if (!incident) return;
    const result = await incidentService.assign(incident.id, e.target.value);
    if (result.ok) onAssign(incident.id, e.target.value);
  }

  return (
    <AnimatePresence>
      {open && incident && (
        <motion.aside
          initial={{ x: 460, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 460, opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="glass-card rounded-none border-l border-white/[0.06] flex flex-col z-30"
          style={{ width: 460, flexShrink: 0, height: '100%', overflow: 'hidden' }}
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-white/[0.06] flex-shrink-0">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex flex-col gap-1.5 min-w-0">
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={incident.severity} size="md" />
                  <span className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                    {incident.id}
                  </span>
                </div>
                <h2 className="text-sm font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                  {incident.title}
                </h2>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded hover:bg-white/10 transition-colors flex-shrink-0 mt-0.5"
                aria-label="Close incident detail"
              >
                <X size={14} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>
            {/* Lifecycle WorkflowBar */}
            <div className="overflow-x-auto">
              <WorkflowBar stages={LIFECYCLE_STAGES} current={currentStage} onStageClick={canMutate ? handleStageClick : undefined} />
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {/* Description */}
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {incident.description}
            </p>

            {/* Metadata */}
            <section>
              <InfoRow label="Created"   value={formatTs(incident.createdAt)} />
              <InfoRow label="Alerts"    value={`${incident.alertCount} linked`} />
              <InfoRow label="Status"    value={STATUS_LABELS[incident.status]} />
              <InfoRow label="Assigned"  value={incidentService.userName(incident.assignedTo)} />
            </section>

            {/* Linked alert IDs */}
            {incident.alertIds.length > 0 && (
              <section>
                <div className="flex items-center gap-1.5 mb-2">
                  <LinkIcon size={11} style={{ color: 'var(--text-muted)' }} />
                  <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Linked Alerts
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {incident.alertIds.map(aid => (
                    <span
                      key={aid}
                      className="px-2 py-0.5 rounded text-[10px] font-mono"
                      style={{
                        background: 'rgba(255,43,43,0.06)',
                        color: 'var(--text-secondary)',
                        border: '1px solid rgba(255,43,43,0.15)',
                      }}
                    >
                      {aid}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Actions — Level B+ only */}
            <section
              className="rounded-lg p-3 space-y-3"
              style={{ background: 'var(--bg-elevated)', border: '1px solid rgba(255,255,255,0.06)' }}
            >
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={11} style={{ color: canMutate ? 'var(--accent)' : 'var(--text-muted)' }} />
                <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Incident Actions
                </span>
                {!canMutate && (
                  <span
                    className="ml-auto text-[9px] px-1.5 py-0.5 rounded"
                    style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)' }}
                  >
                    Level B+ required
                  </span>
                )}
              </div>

              {/* Status */}
              <div>
                <label className="block text-[10px] mb-1" style={{ color: 'var(--text-muted)' }}>Status</label>
                <select
                  disabled={!canMutate}
                  value={incident.status}
                  onChange={handleStatusChange}
                  className="w-full rounded-lg px-3 py-2 text-xs outline-none transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  {STATUS_OPTIONS.map(s => (
                    <option key={s} value={s} style={{ background: '#0b0f15' }}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
              </div>

              {/* Assignment */}
              <div>
                <div className="flex items-center gap-1 mb-1">
                  <Users size={10} style={{ color: 'var(--text-muted)' }} />
                  <label className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Assign To</label>
                </div>
                <select
                  disabled={!canMutate}
                  value={incident.assignedTo ?? 'unassigned'}
                  onChange={handleAssign}
                  className="w-full rounded-lg px-3 py-2 text-xs outline-none transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  {users.map(u => (
                    <option key={u.id} value={u.id} style={{ background: '#0b0f15' }}>{u.name}</option>
                  ))}
                </select>
              </div>
            </section>

            {/* Response Actions */}
            <section>
              <ResponseActionPanel
                entity={{
                  id: incident.id,
                  type: 'incident',
                  title: incident.title,
                }}
                onAction={() => {}}
              />
            </section>

            {/* AI Incident Summary */}
            <section className="rounded-lg p-3" style={{ background: 'rgba(0,191,255,0.04)', border: '1px solid rgba(0,191,255,0.12)' }}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles size={11} style={{ color: 'var(--accent)' }} />
                  <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--accent)' }}>AI Summary</span>
                </div>
                <button
                  onClick={generateAiSummary}
                  disabled={aiLoading}
                  className="flex items-center gap-1 px-2 py-1 rounded text-[9px] font-semibold disabled:opacity-50 hover:bg-white/10 transition-colors"
                  style={{ color: 'var(--accent)' }}
                >
                  <RefreshCw size={9} className={aiLoading ? 'animate-spin' : ''} />
                  {aiSummary ? 'Regenerate' : 'Generate'}
                </button>
              </div>
              {aiLoading && (
                <div className="space-y-1.5">
                  <div className="h-2.5 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.07)', width: '90%' }} />
                  <div className="h-2.5 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.07)', width: '70%' }} />
                </div>
              )}
              {aiSummary && !aiLoading && (
                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{aiSummary}</p>
              )}
              {!aiSummary && !aiLoading && (
                <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Click Generate to create an AI-powered incident summary.</p>
              )}
            </section>

            {/* Timeline */}
            <section>
              <p className="text-[10px] uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
                Timeline
              </p>
              <IncidentTimeline events={incident.timeline} />
            </section>
          </div>

          {/* Footer — War Room button */}
          <div className="px-4 py-3 border-t border-white/[0.06] flex-shrink-0">
            <button
              onClick={() => navigate('/collaboration')}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all hover:opacity-90"
              style={{ background: 'rgba(0,191,255,0.12)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}
            >
              <MessageSquare size={13} />
              Open War Room
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

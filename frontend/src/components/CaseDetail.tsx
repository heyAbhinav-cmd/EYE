import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck, Link as LinkIcon, MessageSquare, ExternalLink, Sparkles, RefreshCw, Paperclip, Plus, FileText, Image, Database } from 'lucide-react';
import type { Case, CaseStatus, CaseUpdate } from '@/types/case';
import { hasMinimumRole } from '@/services/authService';
import { caseService } from '@/services/caseService';
import { llmService } from '@/services/llmService';
import WorkflowBar from '@/components/ui/WorkflowBar';
import { auditService } from '@/services/auditService';
import { getCurrentRole, getCurrentUser } from '@/services/authService';
import { apiFetch, mockConfig } from '@/utils/mockConfig';

const CASE_WORKFLOW_STAGES = ['Open', 'Context Check', 'Evidence Review', 'Decision', 'Action', 'Documentation', 'Closed'];
const STATUS_TO_STAGE: Record<CaseStatus, string> = {
  open:           'Open',
  in_progress:    'Context Check',
  pending_review: 'Decision',
  closed:         'Closed',
};


function EvidenceIcon({ type }: { type: string }) {
  if (type === 'pcap') return <Database size={11} style={{ color: 'var(--low)' }} />;
  if (type === 'image') return <Image size={11} style={{ color: 'var(--medium)' }} />;
  return <FileText size={11} style={{ color: 'var(--text-muted)' }} />;
}

interface CaseDetailProps {
  case_: Case | null;
  open: boolean;
  onClose: () => void;
  onStatusChange: (id: string, status: CaseStatus) => void;
  onUpdateAdded: (id: string, update: CaseUpdate) => void;
}

const STATUS_OPTIONS: CaseStatus[] = ['open', 'in_progress', 'pending_review', 'closed'];
const STATUS_LABELS: Record<CaseStatus, string> = {
  open:           'Open',
  in_progress:    'In Progress',
  pending_review: 'Pending Review',
  closed:         'Closed',
};
const STATUS_COLOUR: Record<CaseStatus, string> = {
  open:           'var(--critical)',
  in_progress:    'var(--high)',
  pending_review: 'var(--medium)',
  closed:         'var(--text-muted)',
};

const ANALYST_DISPLAY_NAMES: Record<string, string> = {
  'user-001': 'Abhinav Kadam',
  'user-002': 'Sarah Chen',
  'user-003': 'Marcus Rowe',
};

function formatTs(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 py-1.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
      <span className="w-24 flex-shrink-0 text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{label}</span>
      <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{value}</span>
    </div>
  );
}

export default function CaseDetail({ case_: c, open, onClose, onStatusChange, onUpdateAdded }: CaseDetailProps) {
  const [comment, setComment]         = useState('');
  const [submitting, setSubmitting]   = useState(false);
  const [aiAnalysis, setAiAnalysis]   = useState<string | null>(null);
  const [aiLoading, setAiLoading]     = useState(false);
  const [evidenceFiles, setEvidenceFiles] = useState<{ name: string; type: string; size: string }[]>([]);
  const canMutate = hasMinimumRole('B');
  const canClose = hasMinimumRole('C');
  const canEscalate = hasMinimumRole('D');
  const canReport = hasMinimumRole('B');
  const currentStage = c ? STATUS_TO_STAGE[c.status] : 'Open';
  const role = getCurrentRole();
  const currentUser = getCurrentUser();

  useEffect(() => { setAiAnalysis(null); }, [c?.id]);

  useEffect(() => {
    if (!c?.id) return;
    apiFetch<{ name: string; type: string; size: string }[]>('cases', `/api/v1/cases/${c.id}/evidence`)
      .then(setEvidenceFiles)
      .catch(() => setEvidenceFiles([]));
  }, [c?.id]);

  async function generateAiAnalysis() {
    if (!c) return;
    if (!mockConfig.isEnabled('cases') && !llmService.canGenerateLive()) {
      setAiAnalysis('No live AI context available.');
      return;
    }
    setAiLoading(true);
    try {
      const result = await llmService.generate(
        `Case: ${c.name}\nStatus: ${c.status}\nLinked incidents: ${c.incidentIds.join(', ')}\nUpdates: ${c.updates.length} entries\n\nProvide a concise 2-3 sentence analysis of this security case.`,
        'You are a SOC analyst AI. Analyse the case concisely.',
        'cases'
      );
      setAiAnalysis(result);
    } catch {
      setAiAnalysis('No live AI context available.');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleCloseCase() {
    if (!c) return;
    const res = await caseService.updateStatus(c.id, 'closed');
    if (res.ok) {
      onStatusChange(c.id, 'closed');
      auditService.emit({ actorId: currentUser?.id ?? 'unknown', actorRole: role ?? 'E', action: 'case.status_change', targetType: 'case', targetId: c.id, result: 'success', metadata: { to: 'closed' } });
    }
  }

  async function handleEscalate() {
    if (!c) return;
    const res = await caseService.updateStatus(c.id, 'pending_review');
    if (res.ok) {
      onStatusChange(c.id, 'pending_review');
      auditService.emit({ actorId: currentUser?.id ?? 'unknown', actorRole: role ?? 'E', action: 'case.escalate', targetType: 'case', targetId: c.id, result: 'success', metadata: {} });
    }
  }

  function handleGenerateReport() {
    auditService.emit({ actorId: currentUser?.id ?? 'unknown', actorRole: role ?? 'E', action: 'case.generate_report', targetType: 'case', targetId: c?.id ?? '', result: 'success', metadata: {} });
  }

  function handleAttachEvidence() {
    const fakeFile = { name: `evidence-${Date.now().toString().slice(-4)}.log`, type: 'log', size: `${Math.floor(Math.random()*999)} KB` };
    setEvidenceFiles(prev => [fakeFile, ...prev]);
  }

  async function handleStatusChange(e: React.ChangeEvent<HTMLSelectElement>) {
    if (!c) return;
    const res = await caseService.updateStatus(c.id, e.target.value as CaseStatus);
    if (res.ok) onStatusChange(c.id, e.target.value as CaseStatus);
  }

  async function handleAddUpdate() {
    if (!c || !comment.trim()) return;
    setSubmitting(true);
    try {
      const res = await caseService.addUpdate(c.id, comment.trim());
      if (res.ok) {
        const update: CaseUpdate = {
          timestamp: new Date().toISOString(),
          authorId: 'current-user',
          content: comment.trim(),
        };
        onUpdateAdded(c.id, update);
        setComment('');
      }
    } finally {
      setSubmitting(false);
    }
  }

  // Updates newest-first for thread display
  const sortedUpdates = c ? [...c.updates].sort((a, b) => b.timestamp.localeCompare(a.timestamp)) : [];

  return (
    <AnimatePresence>
      {open && c && (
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
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase"
                    style={{ background: `${STATUS_COLOUR[c.status]}18`, color: STATUS_COLOUR[c.status] }}
                  >
                    {STATUS_LABELS[c.status]}
                  </span>
                  <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>{c.id}</span>
                </div>
                <h2 className="text-sm font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>{c.name}</h2>
              </div>
              <button onClick={onClose} className="p-1.5 rounded hover:bg-white/10 flex-shrink-0 mt-0.5" aria-label="Close case detail">
                <X size={14} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>
            <div className="overflow-x-auto">
              <WorkflowBar stages={CASE_WORKFLOW_STAGES} current={currentStage} />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {/* Description */}
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{c.description}</p>

            {/* Metadata */}
            <section>
              <InfoRow label="Assignee" value={ANALYST_DISPLAY_NAMES[c.assignee] ?? c.assignee} />
              <InfoRow label="Created"  value={formatTs(c.createdAt)} />
              <InfoRow label="Updated"  value={formatTs(c.updatedAt)} />
            </section>

            {/* Linked incidents */}
            {(c.incidentIds || []).length > 0 && (
              <section>
                <div className="flex items-center gap-1.5 mb-2">
                  <LinkIcon size={11} style={{ color: 'var(--text-muted)' }} />
                  <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Linked Incidents</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(c.incidentIds || []).map(id => (
                    <span key={id} className="px-2 py-0.5 rounded text-[10px] font-mono"
                      style={{ background: 'rgba(255,43,43,0.06)', color: 'var(--text-secondary)', border: '1px solid rgba(255,43,43,0.15)' }}>
                      {id}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Evidence links */}
            {(c.evidenceLinks || []).length > 0 && (
              <section>
                <div className="flex items-center gap-1.5 mb-2">
                  <ExternalLink size={11} style={{ color: 'var(--text-muted)' }} />
                  <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Evidence</span>
                </div>
                {(c.evidenceLinks || []).map((link, i) => (
                  <p key={i} className="text-[10px] font-mono truncate" style={{ color: 'var(--low)' }}>{link}</p>
                ))}
              </section>
            )}

            {/* Actions — B+ only */}
            <section className="rounded-lg p-3 space-y-3" style={{ background: 'var(--bg-elevated)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={11} style={{ color: canMutate ? 'var(--accent)' : 'var(--text-muted)' }} />
                <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Case Actions</span>
                {!canMutate && (
                  <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)' }}>
                    Level B+ required
                  </span>
                )}
              </div>
              <div>
                <label className="block text-[10px] mb-1" style={{ color: 'var(--text-muted)' }}>Status</label>
                <select
                  disabled={!canMutate}
                  value={c.status}
                  onChange={handleStatusChange}
                  className="w-full rounded-lg px-3 py-2 text-xs outline-none transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  {STATUS_OPTIONS.map(s => (
                    <option key={s} value={s} style={{ background: '#0b0f15' }}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
              </div>
            </section>

            {/* AI Case Analysis */}
            <section className="rounded-lg p-3" style={{ background: 'rgba(0,191,255,0.04)', border: '1px solid rgba(0,191,255,0.12)' }}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles size={11} style={{ color: 'var(--accent)' }} />
                  <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--accent)' }}>AI Case Analysis</span>
                </div>
                <button onClick={generateAiAnalysis} disabled={aiLoading}
                  className="flex items-center gap-1 px-2 py-1 rounded text-[9px] font-semibold disabled:opacity-50 hover:bg-white/10 transition-colors"
                  style={{ color: 'var(--accent)' }}>
                  <RefreshCw size={9} className={aiLoading ? 'animate-spin' : ''} />
                  {aiAnalysis ? 'Regenerate' : 'Analyse'}
                </button>
              </div>
              {aiLoading && (
                <div className="space-y-1.5">
                  <div className="h-2.5 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.07)', width: '90%' }} />
                  <div className="h-2.5 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.07)', width: '65%' }} />
                </div>
              )}
              {aiAnalysis && !aiLoading && (
                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{aiAnalysis}</p>
              )}
              {!aiAnalysis && !aiLoading && (
                <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Click Analyse for an AI-powered case analysis.</p>
              )}
            </section>

            {/* Evidence Attachments */}
            <section>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <Paperclip size={11} style={{ color: 'var(--text-muted)' }} />
                  <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Evidence ({evidenceFiles.length})</span>
                </div>
                {canMutate && (
                  <button onClick={handleAttachEvidence}
                    className="flex items-center gap-1 px-2 py-1 rounded text-[9px] font-semibold hover:bg-white/10 transition-colors"
                    style={{ color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
                    <Plus size={9} /> Attach Evidence
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {evidenceFiles.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <EvidenceIcon type={f.type} />
                    <span className="flex-1 text-[10px] font-mono truncate" style={{ color: 'var(--text-secondary)' }}>{f.name}</span>
                    <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>{f.size}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Case Decision Panel */}
            <section className="rounded-lg p-3 space-y-2" style={{ background: 'var(--bg-elevated)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <p className="text-[10px] uppercase tracking-wider font-bold mb-1" style={{ color: 'var(--text-muted)' }}>Case Decision</p>
              <div className="flex gap-2">
                {canClose && (
                  <button onClick={handleCloseCase} className="flex-1 py-2 rounded-lg text-[10px] font-semibold hover:opacity-90 transition-opacity"
                    style={{ background: 'rgba(71,85,105,0.2)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    Close Case
                  </button>
                )}
                {canEscalate && (
                  <button onClick={handleEscalate} className="flex-1 py-2 rounded-lg text-[10px] font-semibold hover:opacity-90 transition-opacity"
                    style={{ background: 'rgba(255,106,0,0.1)', color: 'var(--high)', border: '1px solid rgba(255,106,0,0.2)' }}>
                    Escalate
                  </button>
                )}
                {canReport && (
                  <button onClick={handleGenerateReport} className="flex-1 py-2 rounded-lg text-[10px] font-semibold hover:opacity-90 transition-opacity"
                    style={{ background: 'rgba(77,166,255,0.1)', color: 'var(--low)', border: '1px solid rgba(77,166,255,0.2)' }}>
                    Report
                  </button>
                )}
              </div>
            </section>

            {/* Update thread */}
            <section>
              <div className="flex items-center gap-1.5 mb-3">
                <MessageSquare size={11} style={{ color: 'var(--text-muted)' }} />
                <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Updates</span>
              </div>

              {/* Add update — B+ only */}
              {canMutate && (
                <div className="mb-3">
                  <textarea
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    placeholder="Add a case update…"
                    rows={2}
                    className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--accent)]/40 transition-colors resize-none mb-2"
                    style={{ color: 'var(--text-primary)' }}
                  />
                  <button
                    disabled={!comment.trim() || submitting}
                    onClick={handleAddUpdate}
                    className="px-3 py-1.5 rounded-lg text-[10px] font-semibold transition-all disabled:opacity-40"
                    style={{ background: 'var(--accent)', color: '#fff' }}
                  >
                    {submitting ? 'Posting…' : 'Post Update'}
                  </button>
                </div>
              )}

              {sortedUpdates.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No updates yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {sortedUpdates.map((upd, i) => (
                    <div key={i} className="rounded-lg p-3" style={{ background: 'var(--bg-base)', border: '1px solid rgba(255,255,255,0.04)' }}>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{upd.content}</p>
                      <p className="text-[10px] mt-1.5" style={{ color: 'var(--text-muted)' }}>
                        {ANALYST_DISPLAY_NAMES[upd.authorId] ?? upd.authorId} · {formatTs(upd.timestamp)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

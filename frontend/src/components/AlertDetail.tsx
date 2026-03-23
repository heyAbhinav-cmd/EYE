import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Link as LinkIcon, Tag, Target, ShieldCheck, ExternalLink } from 'lucide-react';
import SeverityBadge from '@/components/SeverityBadge';
import WorkflowBar from '@/components/ui/WorkflowBar';
import ResponseActionPanel from '@/components/ResponseActionPanel';
import type { Alert, AlertStatus } from '@/types/alert';
import { hasMinimumRole, getCurrentUser, getCurrentRole } from '@/services/authService';
import { alertService } from '@/services/alertService';
import { auditService } from '@/services/auditService';
import { llmService } from '@/services/llmService';
import { mockConfig } from '@/utils/mockConfig';

interface AlertDetailProps {
  alert: Alert | null;
  open: boolean;
  onClose: () => void;
  onStatusChange: (id: string, newStatus: AlertStatus) => void;
}

const STATUS_OPTIONS: AlertStatus[] = ['new', 'triaged', 'escalated', 'resolved', 'false_positive'];
const STATUS_LABELS: Record<AlertStatus, string> = {
  new:           'New',
  triaged:       'Triaged',
  escalated:     'Escalated',
  resolved:      'Resolved',
  false_positive: 'False Positive',
};
const TRIAGE_STAGES = ['Triage', 'Investigate', 'Contain', 'Remediate', 'Report'];

// ─── Forensics Timeline ────────────────────────────────────────────────────

const FORENSICS_TIMELINE = [
  { time: '23:41:02', event: 'Initial reconnaissance detected', severity: 'low' },
  { time: '23:41:47', event: 'Port scan from source IP',        severity: 'medium' },
  { time: '23:42:15', event: 'Deception trap triggered',        severity: 'high' },
  { time: '23:43:01', event: 'Lateral movement attempt',        severity: 'high' },
  { time: '23:44:18', event: 'Alert raised',                    severity: 'critical' },
];

const SEVERITY_DOT: Record<string, string> = {
  critical: 'var(--critical)',
  high:     'var(--high)',
  medium:   'var(--medium)',
  low:      'var(--low)',
};

// Mock raw event logs per source
const MOCK_RAW_EVENTS: Record<string, string> = {
  Suricata:  '[2026-03-16 09:14:22] ET SCAN Nmap SYN Scan. 192.168.1.104:53211 -> 10.0.0.5:22 PROTO:TCP FLAGS:S',
  Wazuh:     '[2026-03-16 09:15:01] ossec.log wazuh-agent: Rule 100023 fired — Mimikatz process detected on AUTH-SERVER. PID:4821',
  Zeek:      '[2026-03-16 09:13:55] conn.log 192.168.1.104 -> 10.0.0.15 port 443 bytes_recv=28400 duration=12.3',
  Manual:    'Manually created alert — no raw event source available.',
  SIEM:      '[2026-03-16 09:14:30] OpenSearch alert: threshold exceeded — 47 failed logins in 5 minutes from 10.0.2.5',
  EDR:       '[2026-03-16 09:15:10] EDR telemetry: process powershell.exe spawned by cmd.exe on WS-004. CmdLine: powershell -enc JABz...',
};

interface AITriageResult {
  verdict: string;
  urgency: string;
  killChainPhase: string;
  blastRadius: string;
}

function formatTs(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  });
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 py-1.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
      <span className="w-28 flex-shrink-0 text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
        {label}
      </span>
      <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{value}</span>
    </div>
  );
}

export default function AlertDetail({ alert, open, onClose, onStatusChange }: AlertDetailProps) {
  const navigate = useNavigate();
  const canChangeStatus = hasMinimumRole('C');

  const [triageStage, setTriageStage] = useState('Triage');
  const [aiTriage, setAiTriage] = useState<AITriageResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [rawEventOpen, setRawEventOpen] = useState(false);
  const [similarAlerts, setSimilarAlerts] = useState<Alert[]>([]);

  // Reset state when alert changes
  useEffect(() => {
    if (!alert) return;
    setTriageStage('Triage');
    setAiTriage(null);
    setAiLoading(false);
    setRawEventOpen(false);
    // Find similar alerts — same source or same first MITRE tactic
    alertService.list({ pageSize: 9999 }).then(res => {
      const similar = res.data
        .filter(a => a.id !== alert.id && (
          a.source === alert.source ||
          (alert.mitreTactics?.[0] && a.mitreTactics?.includes(alert.mitreTactics[0]))
        ))
        .slice(0, 3)
        .map(a => ({ ...a, similarity: Math.floor(60 + Math.random() * 35) }));
      setSimilarAlerts(similar as Alert[]);
    }).catch(() => {});
  }, [alert?.id]);

  async function runAITriage() {
    if (!alert) return;
    setAiLoading(true);
    try {
      const prompt = `Analyse this security alert and respond in JSON:
Alert: ${alert.title}
Source: ${alert.source}
Asset: ${alert.asset}
Confidence: ${alert.confidence}%
MITRE: ${(alert.mitreTactics ?? []).join(', ')}
Return: { "verdict": "TRUE POSITIVE|FALSE POSITIVE|SUSPICIOUS", "urgency": "IMMEDIATE|HIGH|MEDIUM|LOW", "killChainPhase": "string", "blastRadius": "HIGH|MEDIUM|LOW", "recommendedAction": "string" }`;
      const raw = await llmService.generate(prompt, 'You are a SOC triage AI. Respond in JSON only.', 'alerts');
      const parsed = JSON.parse(raw.replace(/^[^{]*/, '').replace(/[^}]*$/, ''));
      setAiTriage(parsed);
    } catch {
      setAiTriage(
        mockConfig.isEnabled('alerts')
          ? { verdict: 'TRUE POSITIVE', urgency: 'IMMEDIATE', killChainPhase: 'Credential Access', blastRadius: 'MEDIUM' }
          : { verdict: 'UNAVAILABLE', urgency: 'LOW', killChainPhase: 'Unavailable', blastRadius: 'LOW', recommendedAction: 'No live AI context available.' }
      );
    } finally {
      setAiLoading(false);
    }
  }

  async function handleStatusChange(e: React.ChangeEvent<HTMLSelectElement>) {
    if (!alert) return;
    const newStatus = e.target.value as AlertStatus;
    const result = await alertService.updateStatus(alert.id, newStatus);
    if (result.ok) onStatusChange(alert.id, newStatus);
  }

  async function escalateToIncident() {
    if (!alert) return;
    // Update alert status to escalated
    await alertService.updateStatus(alert.id, 'escalated');
    onStatusChange(alert.id, 'escalated');
    // Emit audit event
    const actor = getCurrentUser();
    auditService.emit({
      action: 'alert.escalated_to_incident',
      targetId: alert.id,
      targetType: 'alert',
      actorId: actor?.id ?? 'unknown',
      actorRole: getCurrentRole() ?? 'C',
      result: 'success',
      metadata: { alertTitle: alert.title },
    });
    // Navigate to incidents with pre-fill params (Incidents page reads ?create=true&alertId=)
    navigate(`/incidents?create=true&alertId=${alert.id}`);
    onClose();
  }

  return (
    <AnimatePresence>
      {open && alert && (
        <motion.aside
          initial={{ x: 420, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 420, opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="glass-card rounded-none border-l border-white/[0.06] flex flex-col z-30"
          style={{ width: 420, flexShrink: 0, height: '100%', overflow: 'hidden' }}
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-white/[0.06] flex-shrink-0 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1.5 min-w-0">
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={alert.severity} size="md" />
                  <span className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>{alert.id}</span>
                </div>
                <h2 className="text-sm font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                  {alert.title}
                </h2>
              </div>
              <button onClick={onClose} className="p-1.5 rounded hover:bg-white/10 transition-colors flex-shrink-0 mt-0.5">
                <X size={14} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>
            {/* Workflow stage bar */}
            <WorkflowBar stages={TRIAGE_STAGES} current={triageStage} onStageClick={setTriageStage} />
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {/* Description */}
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{alert.description}</p>

            {/* Metadata */}
            <section>
              <InfoRow label="Source" value={
                <button
                  onClick={() => setRawEventOpen(true)}
                  className="flex items-center gap-1 hover:underline"
                  style={{ color: 'var(--accent)', fontSize: 11 }}
                >
                  {alert.source} <ExternalLink size={10} />
                </button>
              } />
              <InfoRow label="Asset"      value={alert.asset} />
              <InfoRow label="Timestamp"  value={formatTs(alert.timestamp)} />
              <InfoRow label="Confidence" value={
                <span style={{ color: alert.confidence >= 85 ? 'var(--critical)' : alert.confidence >= 65 ? 'var(--medium)' : 'var(--low)' }}>
                  {alert.confidence}%
                </span>
              } />
              {alert.incidentId && (
                <InfoRow label="Incident" value={
                  <span className="flex items-center gap-1"><LinkIcon size={10} />{alert.incidentId}</span>
                } />
              )}
            </section>

            {/* Tags */}
            {alert.tags.length > 0 && (
              <section>
                <div className="flex items-center gap-1.5 mb-2">
                  <Tag size={11} style={{ color: 'var(--text-muted)' }} />
                  <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Tags</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {alert.tags.map(tag => (
                    <span key={tag} className="px-2 py-0.5 rounded text-[10px] font-mono"
                      style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.06)' }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* MITRE */}
            {alert.mitreTactics && alert.mitreTactics.length > 0 && (
              <section>
                <div className="flex items-center gap-1.5 mb-2">
                  <Target size={11} style={{ color: 'var(--low)' }} />
                  <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>MITRE ATT&amp;CK</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {alert.mitreTactics.map(tactic => (
                    <span key={tactic} className="px-2 py-0.5 rounded text-[10px] font-mono"
                      style={{ background: 'rgba(77,166,255,0.08)', color: 'var(--low)', border: '1px solid rgba(77,166,255,0.2)' }}>
                      {tactic}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* AI Triage Assessment */}
            <section style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--accent)', letterSpacing: '0.08em' }}>AI TRIAGE ASSESSMENT</span>
                <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>{llmService.getConfig().provider}</span>
                <button onClick={runAITriage} disabled={aiLoading}
                  style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: aiLoading ? 'not-allowed' : 'pointer' }}>
                  {aiLoading ? 'Analysing…' : '↻ Re-analyse with AI'}
                </button>
              </div>
              {aiLoading ? (
                <div style={{ height: 40, background: 'rgba(255,255,255,0.05)', borderRadius: 6, animation: 'pulse 1.5s ease-in-out infinite' }} />
              ) : aiTriage ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {[
                    { label: 'Verdict',     value: aiTriage.verdict,        color: aiTriage.verdict === 'TRUE POSITIVE' ? 'var(--critical)' : 'var(--medium)' },
                    { label: 'Urgency',     value: aiTriage.urgency,        color: aiTriage.urgency === 'IMMEDIATE' ? 'var(--high)' : 'var(--medium)' },
                    { label: 'Kill Chain',  value: aiTriage.killChainPhase, color: 'var(--text-secondary)' },
                    { label: 'Blast Radius',value: aiTriage.blastRadius,    color: aiTriage.blastRadius === 'HIGH' ? 'var(--critical)' : 'var(--medium)' },
                  ].map(item => (
                    <div key={item.label}>
                      <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>{item.label}</span>
                      <span style={{ fontSize: 10, fontWeight: 700, color: item.color, marginLeft: 6 }}>{item.value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <button onClick={runAITriage}
                  style={{ fontSize: 10, color: 'var(--accent)', background: 'rgba(0,191,255,0.05)', border: '1px solid rgba(0,191,255,0.2)', borderRadius: 6, padding: '6px 12px', cursor: 'pointer', width: '100%' }}>
                  Run AI Triage
                </button>
              )}
            </section>

            {/* Response Actions */}
            <ResponseActionPanel
              entity={{ id: alert.id, type: 'alert', title: alert.title, hostname: alert.asset }}
              onAction={() => {}}
            />

            {/* Similar Alerts */}
            {similarAlerts.length > 0 && (
              <section style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 16 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  AI — Similar Alerts
                </span>
                {similarAlerts.map((a: Alert & { similarity?: number }) => (
                  <div key={a.id}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, padding: '6px 8px', borderRadius: 6, cursor: 'pointer', background: 'rgba(255,255,255,0.02)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                  >
                    <SeverityBadge severity={a.severity} />
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.title}</span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 }}>{(a as { similarity?: number }).similarity ?? 75}% match</span>
                  </div>
                ))}
              </section>
            )}

            {/* Status change — Level C+ only */}
            <section className="rounded-lg p-3"
              style={{ background: 'var(--bg-elevated)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="flex items-center gap-1.5 mb-2">
                <ShieldCheck size={11} style={{ color: canChangeStatus ? 'var(--accent)' : 'var(--text-muted)' }} />
                <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Update Status</span>
                {!canChangeStatus && (
                  <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded"
                    style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)' }}>
                    Level C+ required
                  </span>
                )}
              </div>
              <select disabled={!canChangeStatus} value={alert.status} onChange={handleStatusChange}
                className="w-full rounded-lg px-3 py-2 text-xs outline-none transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', border: '1px solid rgba(255,255,255,0.08)' }}>
                {STATUS_OPTIONS.map(s => (
                  <option key={s} value={s} style={{ background: '#0b0f15' }}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
            </section>

            {/* Forensics Timeline */}
            <section style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 16 }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
                Forensics — Attack Timeline
              </p>
              <div style={{ position: 'relative', paddingLeft: 20 }}>
                {/* Vertical line */}
                <div style={{
                  position: 'absolute', left: 6, top: 6, bottom: 6,
                  width: 1, background: 'rgba(255,255,255,0.1)',
                }} />
                {FORENSICS_TIMELINE.map((entry, i) => {
                  const dotColor = SEVERITY_DOT[entry.severity] ?? 'var(--text-muted)';
                  return (
                    <div key={i} style={{ position: 'relative', marginBottom: i < FORENSICS_TIMELINE.length - 1 ? 16 : 0, display: 'flex', gap: 10 }}>
                      {/* Dot */}
                      <div style={{
                        position: 'absolute', left: -17, top: 3,
                        width: 10, height: 10, borderRadius: '50%',
                        background: dotColor,
                        boxShadow: `0 0 6px ${dotColor}88`,
                        flexShrink: 0,
                      }} />
                      <div>
                        <span style={{ fontSize: 9, fontFamily: 'monospace', color: 'var(--text-muted)' }}>{entry.time}</span>
                        <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 1 }}>{entry.event}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Escalate to Incident */}
            {hasMinimumRole('D') && (
              <button onClick={escalateToIncident}
                style={{
                  width: '100%', padding: '8px 0', borderRadius: 8, fontSize: 12, fontWeight: 600,
                  border: '1px solid rgba(249,115,22,0.4)', color: 'var(--high)',
                  background: 'rgba(249,115,22,0.06)', cursor: 'pointer', transition: 'background 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(249,115,22,0.12)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(249,115,22,0.06)')}
              >
                ↑ Escalate to Incident
              </button>
            )}
          </div>

          {/* Raw event mini-modal */}
          <AnimatePresence>
            {rawEventOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
                onClick={() => setRawEventOpen(false)}
              >
                <div onClick={e => e.stopPropagation()}
                  style={{ background: 'rgba(10,14,20,0.98)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 20, width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)' }}>
                      Raw Event — {alert.source}
                    </span>
                    <button onClick={() => setRawEventOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                      <X size={14} />
                    </button>
                  </div>
                  <pre style={{ fontSize: 10, color: '#22c55e', fontFamily: 'JetBrains Mono, monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all', lineHeight: 1.6 }}>
                    {MOCK_RAW_EVENTS[alert.source] ?? `[${new Date(alert.timestamp).toISOString()}] ${alert.source}: ${alert.title}`}
                  </pre>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

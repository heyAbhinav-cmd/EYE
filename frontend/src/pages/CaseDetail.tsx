import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Plus, Trash2, ExternalLink } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { auditService } from '@/services/auditService';
import { getCurrentUser, hasMinimumRole } from '@/services/authService';
import { showConfirmDialog } from '@/components/ui/ConfirmDialog';
import { addExport } from '@/store/exportedFilesStore';
import { caseService } from '@/services/caseService';
import { apiFetch } from '@/utils/mockConfig';
import { extractArray } from '@/utils/stabiliser';

// ─── Page-local case structure ────────────────────────────────────────────────

interface PageCase {
  id: string;
  title: string;
  linkedIncident: string;
  leadAnalyst: string;
  team: string[];
  status: string;
  createdAt: string;
  lastActivity: string;
  description: string;
  hypothesis: string;
  mitre: string[];
}

interface EvidenceItem { name: string; type: string; source: string; analyst: string; ts: string; hash: string; hashVerified: boolean }
interface TimelineItem { ts: string; type: string; by: string; desc: string }
interface NoteItem { analyst: string; ts: string; text: string }
interface MalwareResult { sample: string; verdict: string; risk: number; date: string }
interface ForensicsResult { type: string; timeline: string; date: string }

const ANALYST_OPTIONS = ['Alice Morgan', 'James Wright', 'Sarah Chen', 'David Okafor', 'Emma Patel'];

type TabType = 'Summary' | 'Evidence' | 'Analysis' | 'Timeline' | 'Team' | 'Notes';

function timelineColor(type: string): string {
  if (type === 'Case Opened') return 'var(--accent)';
  if (type === 'Evidence Added') return 'var(--medium)';
  if (type === 'Analysis Requested') return '#a855f7';
  if (type === 'Status Changed') return 'var(--high)';
  if (type === 'Team Updated') return '#4a9eff';
  return 'var(--text-muted)';
}

function verdictColor(v: string): string {
  if (v === 'Malicious') return 'var(--critical)';
  if (v === 'Suspicious') return 'var(--high)';
  if (v === 'Clean') return '#22c55e';
  return 'var(--text-muted)';
}

function fmt(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
}

function initials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

export default function CaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = getCurrentUser();

  const [caseData, setCaseData] = useState<PageCase | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('Summary');
  const [status, setStatus] = useState('');
  const [description, setDescription] = useState('');
  const [hypothesis, setHypothesis] = useState('');
  const [conclusion, setConclusion] = useState('');
  const [keyFindings, setKeyFindings] = useState<string[]>([]);
  const [newFinding, setNewFinding] = useState('');
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [team, setTeam] = useState<string[]>([]);
  const [caseTimeline, setCaseTimeline] = useState<TimelineItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [malwareResults, setMalwareResults] = useState<MalwareResult[]>([]);
  const [forensicsResults, setForensicsResults] = useState<ForensicsResult[]>([]);
  const [newNote, setNewNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const safeId = id;
    let cancelled = false;

    async function load() {
      setPageLoading(true);
      try {
        const [apiCase, ev, tl, nt, ml, fr] = await Promise.allSettled([
          caseService.getById(safeId),
          apiFetch<EvidenceItem[]>('cases', `/api/v1/cases/${id}/evidence`),
          apiFetch<TimelineItem[]>('cases', `/api/v1/cases/${id}/timeline`),
          apiFetch<NoteItem[]>('cases', `/api/v1/cases/${id}/notes`),
          apiFetch<MalwareResult[]>('cases', `/api/v1/cases/${id}/malware-results`),
          apiFetch<ForensicsResult[]>('cases', `/api/v1/cases/${id}/forensics-results`),
        ]);

        if (cancelled) return;

        if (apiCase.status === 'fulfilled' && apiCase.value) {
          const c = apiCase.value;
          const pageCase: PageCase = {
            id: c.id,
            title: c.name,
            linkedIncident: c.incidentIds[0] ?? '',
            leadAnalyst: c.assignee,
            team: [],
            status: c.status,
            createdAt: c.createdAt,
            lastActivity: c.updatedAt,
            description: c.description,
            hypothesis: '',
            mitre: [],
          };
          setCaseData(pageCase);
          setStatus(c.status);
          setDescription(c.description);
        }

        if (ev.status === 'fulfilled') setEvidence(extractArray(ev.value) as EvidenceItem[]);
        if (tl.status === 'fulfilled') {
          setCaseTimeline(extractArray(tl.value).map((item) => {
            const raw = item as Record<string, unknown>;
            return {
              ts: String(raw?.timestamp || raw?.ts || ''),
              type: String(raw?.type || ''),
              by: String(raw?.actorId || raw?.by || ''),
              desc: String(raw?.detail || raw?.desc || ''),
            };
          }));
        }
        if (nt.status === 'fulfilled') {
          setNotes(extractArray(nt.value).map((item) => {
            const raw = item as Record<string, unknown>;
            return {
              analyst: String(raw?.authorId || raw?.analyst || ''),
              ts: String(raw?.createdAt || raw?.timestamp || raw?.ts || ''),
              text: String(raw?.content || raw?.text || ''),
            };
          }));
        }
        if (ml.status === 'fulfilled') {
          setMalwareResults(extractArray(ml.value).map((item) => {
            const raw = item as Record<string, unknown>;
            return {
              sample: String(raw?.filename || raw?.sample || ''),
              verdict: String(raw?.verdict || ''),
              risk: Number(raw?.riskScore || raw?.risk || 0),
              date: String(raw?.uploadedAt || raw?.date || ''),
            };
          }));
        }
        if (fr.status === 'fulfilled') {
          setForensicsResults(extractArray(fr.value).map((item) => {
            const raw = item as Record<string, unknown>;
            return {
              type: String(raw?.artifactType || raw?.type || ''),
              timeline: String(raw?.status || raw?.timeline || ''),
              date: String(raw?.uploadedAt || raw?.date || ''),
            };
          }));
        }
      } finally {
        if (!cancelled) setPageLoading(false);
      }
    }

    load();
    const handler = () => load();
    window.addEventListener('eye_mock_config_changed', handler);
    return () => { cancelled = true; window.removeEventListener('eye_mock_config_changed', handler); };
  }, [id]);

  useEffect(() => {
    if (caseData) setTeam(caseData.team);
  }, [caseData]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function emitAudit(action: string, detail?: Record<string, unknown>) {
    auditService.emit({
      actorId: user?.id ?? 'unknown',
      actorRole: user?.role ?? 'C',
      action,
      targetType: 'case',
      targetId: id ?? '',
      result: 'success',
      metadata: detail,
    });
  }

  async function handleClose() {
    if (!conclusion.trim()) {
      showToast('Please fill in the Conclusion before closing the case.');
      setActiveTab('Summary');
      return;
    }
    const ok = await showConfirmDialog({
      title: 'Close Case',
      message: `Close case ${id}? This action is logged and irreversible.`,
      confirmLabel: 'Close Case',
      variant: 'destructive',
    });
    if (!ok) return;
    setStatus('Closed');
    emitAudit('case.closed');
    showToast('Case closed.');
  }

  function handleGenerateReport() {
    addExport({
      name: `${id}-case-report.pdf`,
      category: 'forensics',
      source: 'Cases',
      uploadedBy: user?.name ?? 'Analyst',
      date: new Date().toISOString().slice(0, 10),
      size: '1.8 MB',
      clearance: 'B',
    });
    emitAudit('report.generated', { caseId: id });
    showToast('Case report saved to Files.');
  }

  async function handleRequestAnalysis() {
    const dest = await showConfirmDialog({
      title: 'Request Analysis',
      message: 'Send to MalwareLab? Click Cancel to send to Forensics instead.',
      confirmLabel: 'MalwareLab',
      variant: 'default',
    });
    if (dest) {
      navigate('/malwarelab');
    } else {
      navigate('/forensics');
    }
  }

  function removeEvidence(name: string) {
    setEvidence(prev => prev.filter(e => e.name !== name));
  }

  function removeTeamMember(name: string) {
    setTeam(prev => prev.filter(m => m !== name));
  }

  if (pageLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="space-y-2 w-64">
          {[1,2,3].map(i => <div key={i} className="h-4 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.06)', width: `${70 + i * 10}%` }} />)}
        </div>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Case not found: {id}</p>
        <button onClick={() => navigate('/cases')} className="text-xs px-3 py-2 rounded-lg hover:bg-white/10" style={{ color: 'var(--accent)' }}>
          Back to Cases
        </button>
      </div>
    );
  }

  const TABS: TabType[] = ['Summary', 'Evidence', 'Analysis', 'Timeline', 'Team', 'Notes'];

  return (
    <div className="flex flex-col h-full overflow-y-auto gap-4">
      {/* ── Header ── */}
      <div className="flex-shrink-0 space-y-3">
        <button
          onClick={() => navigate('/cases')}
          className="flex items-center gap-1.5 text-xs hover:opacity-80 transition-opacity"
          style={{ color: 'var(--text-muted)' }}
        >
          <ArrowLeft size={13} /> Cases
        </button>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{caseData.id}</span>
              <button
                onClick={() => navigate(`/incidents/${caseData.linkedIncident}`)}
                className="text-[10px] px-2 py-0.5 rounded font-mono hover:opacity-80"
                style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.2)' }}>
                {caseData.linkedIncident}
              </button>
              <select
                value={status}
                onChange={e => { setStatus(e.target.value); emitAudit('case.status_changed', { to: e.target.value }); }}
                className="bg-white/5 border border-white/[0.06] rounded-lg px-2 py-0.5 text-[10px] outline-none"
                style={{ color: 'var(--text-secondary)' }}
              >
                {['Open', 'Under Review', 'Closed'].map(s => (
                  <option key={s} value={s} style={{ background: '#0b0f15' }}>{s}</option>
                ))}
              </select>
            </div>
            <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>{caseData.title}</h1>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Lead: <span style={{ color: 'var(--text-secondary)' }}>{caseData.leadAnalyst}</span></span>
              <div className="flex gap-1">
                {caseData.team.map(m => (
                  <div key={m} title={m}
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[8px] font-bold"
                    style={{ background: 'rgba(0,191,255,0.15)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.3)' }}>
                    {initials(m)}
                  </div>
                ))}
              </div>
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Created: {fmt(caseData.createdAt)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => showToast('Evidence picker coming soon.')}
              className="px-3 py-2 rounded-lg text-xs font-semibold hover:opacity-90"
              style={{ background: 'rgba(0,191,255,0.1)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
              Add Evidence
            </button>
            <button onClick={handleRequestAnalysis}
              className="px-3 py-2 rounded-lg text-xs font-semibold hover:opacity-90"
              style={{ background: 'rgba(168,85,247,0.1)', color: '#a855f7', border: '1px solid rgba(168,85,247,0.2)' }}>
              Request Analysis
            </button>
            <button onClick={handleGenerateReport}
              className="px-3 py-2 rounded-lg text-xs font-semibold hover:opacity-90"
              style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.2)' }}>
              Generate Case Report
            </button>
            <button onClick={handleClose}
              className="px-3 py-2 rounded-lg text-xs font-semibold hover:opacity-90"
              style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.2)' }}>
              Close Case
            </button>
          </div>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-1 flex-shrink-0 flex-wrap">
        {TABS.map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{
              background: activeTab === t ? 'rgba(0,191,255,0.12)' : 'transparent',
              color: activeTab === t ? 'var(--accent)' : 'var(--text-muted)',
              border: activeTab === t ? '1px solid rgba(0,191,255,0.2)' : '1px solid transparent',
            }}>
            {t}
          </button>
        ))}
      </div>

      {/* ── Tab Content ── */}
      {activeTab === 'Summary' && (
        <div className="space-y-4">
          <GlassCard className="p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Case Description</p>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3}
              className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs resize-none outline-none focus:border-[var(--accent)]/40"
              style={{ color: 'var(--text-primary)' }} />
            <button onClick={() => showToast('Description saved.')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90"
              style={{ background: 'rgba(0,191,255,0.12)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
              Save
            </button>
          </GlassCard>

          <GlassCard className="p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Key Findings</p>
            {keyFindings.map((f, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-xs flex-1" style={{ color: 'var(--text-secondary)' }}>• {f}</span>
                <button onClick={() => setKeyFindings(prev => prev.filter((_, idx) => idx !== i))}
                  className="p-1 rounded hover:bg-white/10" style={{ color: 'var(--critical)' }}>
                  <Trash2 size={10} />
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <input value={newFinding} onChange={e => setNewFinding(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && newFinding.trim()) { setKeyFindings(p => [...p, newFinding.trim()]); setNewFinding(''); } }}
                placeholder="Add finding..."
                className="flex-1 bg-white/5 border border-white/[0.06] rounded-lg px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]/40"
                style={{ color: 'var(--text-primary)' }} />
              <button onClick={() => { if (newFinding.trim()) { setKeyFindings(p => [...p, newFinding.trim()]); setNewFinding(''); } }}
                className="px-2 py-1 rounded-lg text-xs hover:opacity-90"
                style={{ background: 'rgba(0,191,255,0.1)', color: 'var(--accent)' }}>
                <Plus size={12} />
              </button>
            </div>
          </GlassCard>

          <GlassCard className="p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Hypothesis</p>
            <textarea value={hypothesis} onChange={e => setHypothesis(e.target.value)} rows={3}
              className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs resize-none outline-none focus:border-[var(--accent)]/40"
              style={{ color: 'var(--text-primary)' }} />
            <button onClick={() => showToast('Hypothesis saved.')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90"
              style={{ background: 'rgba(0,191,255,0.12)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
              Save
            </button>
          </GlassCard>

          <GlassCard className="p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Conclusion</p>
            <p className="text-[9px]" style={{ color: 'var(--text-muted)' }}>Required before closing case.</p>
            <textarea value={conclusion} onChange={e => setConclusion(e.target.value)} rows={3}
              placeholder="Enter case conclusion..."
              className="w-full bg-white/5 rounded-lg px-3 py-2 text-xs resize-none outline-none focus:border-[var(--accent)]/40"
              style={{
                color: 'var(--text-primary)',
                border: conclusion.trim() ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(255,43,43,0.4)',
              }} />
            {!conclusion.trim() && (
              <p className="text-[9px]" style={{ color: 'var(--critical)' }}>Conclusion is required before the case can be closed.</p>
            )}
          </GlassCard>

          <GlassCard className="p-4 space-y-2">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>MITRE ATT&amp;CK Chain</p>
            <div className="flex flex-wrap gap-2">
              {caseData.mitre.map(tag => (
                <span key={tag} className="text-[10px] px-2 py-0.5 rounded font-mono"
                  style={{ background: 'rgba(0,191,255,0.08)', color: '#67e8f9', border: '1px solid rgba(0,191,255,0.2)' }}>
                  {tag}
                </span>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      {activeTab === 'Evidence' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Evidence ({evidence.length})</p>
            <button onClick={() => showToast('Evidence picker coming soon.')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90"
              style={{ background: 'rgba(0,191,255,0.1)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
              <Plus size={12} /> Add Evidence
            </button>
          </div>
          {evidence.map((e, i) => (
            <GlassCard key={i} className="p-3 space-y-2">
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-mono text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{e.name}</p>
                  <div className="flex flex-wrap gap-2 mt-1 text-[9px]" style={{ color: 'var(--text-muted)' }}>
                    <span className="px-1.5 py-0.5 rounded" style={{ background: 'rgba(0,191,255,0.08)', color: '#67e8f9' }}>{e.type}</span>
                    <span>From: {e.source}</span>
                    <span>By: {e.analyst}</span>
                    <span>{fmt(e.ts)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="font-mono text-[9px]" style={{ color: 'var(--text-muted)' }}>Hash: {e.hash}</span>
                    {e.hashVerified
                      ? <span className="text-[9px]" style={{ color: '#22c55e' }}>Verified</span>
                      : <span className="text-[9px]" style={{ color: 'var(--high)' }}>Unverified</span>
                    }
                  </div>
                </div>
                <button onClick={() => removeEvidence(e.name)} className="p-1 rounded hover:bg-white/10 flex-shrink-0" style={{ color: 'var(--critical)' }}>
                  <Trash2 size={11} />
                </button>
              </div>
              <div className="flex gap-2">
                <button onClick={() => navigate(`/malwarelab?sample=${encodeURIComponent(e.name)}`)}
                  className="px-2 py-1 rounded text-[9px] font-semibold hover:opacity-80"
                  style={{ background: 'rgba(168,85,247,0.1)', color: '#a855f7', border: '1px solid rgba(168,85,247,0.2)' }}>
                  Send to MalwareLab
                </button>
                <button onClick={() => navigate(`/forensics?sample=${encodeURIComponent(e.name)}`)}
                  className="px-2 py-1 rounded text-[9px] font-semibold hover:opacity-80"
                  style={{ background: 'rgba(249,115,22,0.1)', color: 'var(--high)', border: '1px solid rgba(249,115,22,0.2)' }}>
                  Send to Forensics
                </button>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {activeTab === 'Analysis' && (
        <div className="space-y-4">
          <GlassCard className="p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>MalwareLab Results</p>
            {malwareResults.length === 0 && <p className="text-xs py-1" style={{ color: 'var(--text-muted)' }}>No malware analysis results yet.</p>}
            {malwareResults.map((r, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="flex-1">
                  <p className="font-mono text-xs" style={{ color: 'var(--text-primary)' }}>{r.sample}</p>
                  <div className="flex gap-3 mt-1 text-[9px]" style={{ color: 'var(--text-muted)' }}>
                    <span className="px-1.5 py-0.5 rounded font-semibold" style={{ background: `${verdictColor(r.verdict)}22`, color: verdictColor(r.verdict) }}>{r.verdict}</span>
                    <span>Risk: <span style={{ color: 'var(--critical)', fontWeight: 700 }}>{r.risk}</span></span>
                    <span>{r.date}</span>
                  </div>
                </div>
                <button onClick={() => navigate('/malwarelab')} className="flex items-center gap-1 px-2 py-1 rounded text-[9px] hover:opacity-80"
                  style={{ background: 'rgba(168,85,247,0.1)', color: '#a855f7', border: '1px solid rgba(168,85,247,0.2)' }}>
                  <ExternalLink size={9} /> View Report
                </button>
              </div>
            ))}
            <button onClick={() => navigate('/malwarelab')}
              className="text-xs px-2.5 py-1.5 rounded-lg hover:opacity-80"
              style={{ background: 'rgba(168,85,247,0.1)', color: '#a855f7', border: '1px solid rgba(168,85,247,0.2)' }}>
              Request New Analysis
            </button>
          </GlassCard>

          <GlassCard className="p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Forensics Results</p>
            {forensicsResults.length === 0 && <p className="text-xs py-1" style={{ color: 'var(--text-muted)' }}>No forensics results yet.</p>}
            {forensicsResults.map((r, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="flex-1">
                  <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{r.type}</p>
                  <div className="flex gap-3 mt-1 text-[9px]" style={{ color: 'var(--text-muted)' }}>
                    <span>{r.timeline}</span>
                    <span>{r.date}</span>
                  </div>
                </div>
                <button onClick={() => navigate('/forensics')} className="flex items-center gap-1 px-2 py-1 rounded text-[9px] hover:opacity-80"
                  style={{ background: 'rgba(249,115,22,0.1)', color: 'var(--high)', border: '1px solid rgba(249,115,22,0.2)' }}>
                  <ExternalLink size={9} /> View Report
                </button>
              </div>
            ))}
            <button onClick={() => navigate('/forensics')}
              className="text-xs px-2.5 py-1.5 rounded-lg hover:opacity-80"
              style={{ background: 'rgba(249,115,22,0.1)', color: 'var(--high)', border: '1px solid rgba(249,115,22,0.2)' }}>
              Request New Analysis
            </button>
          </GlassCard>
        </div>
      )}

      {activeTab === 'Timeline' && (
        <GlassCard className="p-4 space-y-0">
          {caseTimeline.length === 0 && <p className="text-xs py-2" style={{ color: 'var(--text-muted)' }}>No timeline events.</p>}
          {caseTimeline.map((e, i) => (
            <div key={i} className="flex gap-3 relative pb-4">
              <div className="flex flex-col items-center flex-shrink-0">
                <div className="w-2.5 h-2.5 rounded-full mt-0.5"
                  style={{ background: timelineColor(e.type), boxShadow: `0 0 6px ${timelineColor(e.type)}` }} />
                {i < caseTimeline.length - 1 && (
                  <div className="w-px flex-1 mt-1" style={{ background: 'rgba(255,255,255,0.08)', minHeight: 20 }} />
                )}
              </div>
              <div className="flex-1 min-w-0 pb-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-semibold" style={{ color: timelineColor(e.type) }}>{e.type}</span>
                  <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>by {e.by}</span>
                  <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>{fmt(e.ts)}</span>
                </div>
                <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>{e.desc}</p>
              </div>
            </div>
          ))}
        </GlassCard>
      )}

      {activeTab === 'Team' && (
        <div className="space-y-4">
          <GlassCard className="p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Lead Analyst</p>
            <div className="flex items-center gap-3 p-3 rounded-lg" style={{ background: 'rgba(0,191,255,0.05)', border: '1px solid rgba(0,191,255,0.15)' }}>
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: 'rgba(0,191,255,0.2)', color: 'var(--accent)' }}>
                {initials(caseData.leadAnalyst)}
              </div>
              <div>
                <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{caseData.leadAnalyst}</p>
                <p className="text-[9px]" style={{ color: 'var(--text-muted)' }}>Lead Analyst</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Team Members</p>
              {hasMinimumRole('B') && (
                <select defaultValue="" onChange={e => {
                  if (e.target.value && !team.includes(e.target.value)) {
                    setTeam(prev => [...prev, e.target.value]);
                    showToast(`${e.target.value} added to team.`);
                  }
                  e.target.value = '';
                }}
                  className="bg-white/5 border border-white/[0.06] rounded-lg px-2 py-1 text-[10px] outline-none" style={{ color: 'var(--accent)' }}>
                  <option value="" disabled>Add Analyst</option>
                  {ANALYST_OPTIONS.filter(a => !team.includes(a)).map(a => (
                    <option key={a} value={a} style={{ background: '#0b0f15' }}>{a}</option>
                  ))}
                </select>
              )}
            </div>
            {team.map(m => (
              <div key={m}>
                <div className="flex items-center gap-3 p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)' }}>
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold"
                    style={{ background: 'rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}>
                    {initials(m)}
                  </div>
                  <span className="text-xs flex-1" style={{ color: 'var(--text-primary)' }}>{m}</span>
                  {m !== caseData.leadAnalyst && (
                    <button onClick={() => removeTeamMember(m)} className="p-0.5 rounded hover:bg-white/10" style={{ color: 'var(--critical)' }}>
                      <Trash2 size={10} />
                    </button>
                  )}
                </div>
                <div className="ml-9 mt-1 space-y-0.5">
                  {/* Activity entries not available in live mode */}
                </div>
              </div>
            ))}
          </GlassCard>
        </div>
      )}

      {activeTab === 'Notes' && (
        <div className="space-y-3">
          {hasMinimumRole('C') ? (
            <>
              <GlassCard className="p-4 space-y-2">
                <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Add Note</p>
                <textarea value={newNote} onChange={e => setNewNote(e.target.value)} placeholder="Add case note..." rows={3}
                  className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs resize-none outline-none focus:border-[var(--accent)]/40"
                  style={{ color: 'var(--text-primary)' }} />
                <button onClick={() => {
                  if (!newNote.trim()) return;
                  setNotes(p => [...p, { analyst: user?.name ?? 'Analyst', ts: new Date().toISOString(), text: newNote.trim() }]);
                  setNewNote('');
                  emitAudit('case.note_added');
                }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90"
                  style={{ background: 'rgba(0,191,255,0.12)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
                  Save Note
                </button>
              </GlassCard>
              {notes.map((n, i) => (
                <GlassCard key={i} className="p-3 space-y-1">
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="font-semibold" style={{ color: 'var(--accent)' }}>{n.analyst}</span>
                    <span style={{ color: 'var(--text-muted)' }}>{fmt(n.ts)}</span>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{n.text}</p>
                </GlassCard>
              ))}
            </>
          ) : (
            <GlassCard className="p-4 text-center">
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Notes are restricted to Level C and above.</p>
            </GlassCard>
          )}
        </div>
      )}

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[11500] flex items-center gap-3 px-5 py-3 rounded-2xl glass-card"
            style={{ border: '1px solid rgba(34,197,94,0.3)', boxShadow: '0 0 20px rgba(34,197,94,0.12)' }}>
            <CheckCircle2 size={14} style={{ color: '#22c55e' }} />
            <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Plus, Trash2, ExternalLink } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { auditService } from '@/services/auditService';
import { getCurrentUser } from '@/services/authService';
import { hasMinimumRole } from '@/services/authService';
import { incidentService } from '@/services/incidentService';
import { showConfirmDialog } from '@/components/ui/ConfirmDialog';
import { startWarRoom } from '@/store/warRoomStore';


const DEFAULT_TASKS = [
  'Verify alert source',
  'Identify affected assets',
  'Contain threat',
  'Collect evidence',
  'Notify stakeholders',
  'Document findings',
  'Close incident',
];

const MOCK_TASK_OWNERS = ['Alice Morgan', 'James Wright', 'Sarah Chen', 'David Okafor', 'Unassigned'];
const MOCK_LINK_ASSETS = [
  { id: 'AST-003', name: 'fw-border-01' },
  { id: 'AST-004', name: 'cloud-api-prod' },
];

type TabType = 'Overview' | 'Assets' | 'Evidence' | 'Timeline' | 'Notes' | 'Tasks';

function timelineColor(type: string): string {
  if (type === 'Alert Triggered' || type === 'Incident Created') return 'var(--critical)';
  if (type === 'Analyst Assigned') return '#4a9eff';
  if (type === 'Status Changed') return 'var(--accent)';
  if (type === 'Evidence Attached') return 'var(--medium)';
  if (type === 'War Room Started') return '#a855f7';
  if (type === 'Report Generated') return '#22c55e';
  return 'var(--text-muted)';
}

function severityColor(s: string): string {
  if (s === 'critical') return 'var(--critical)';
  if (s === 'high') return 'var(--high)';
  if (s === 'medium') return 'var(--medium)';
  return 'var(--low)';
}

function fmt(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
}

export default function IncidentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = getCurrentUser();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [incident, setIncident] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [assets, setAssets] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [evidence, setEvidence] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [notes, setNotes] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [tasks, setTasks] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    incidentService.getById(id).then(setIncident).catch(() => setIncident(null));
    incidentService.getAssets(id).then(setAssets).catch(() => setAssets([]));
    incidentService.getEvidence(id).then(setEvidence).catch(() => setEvidence([]));
    incidentService.getNotes(id).then(setNotes).catch(() => setNotes([]));
    incidentService.getTasks(id).then(setTasks).catch(() => setTasks([]));
  }, [id]);

  const [activeTab, setActiveTab] = useState<TabType>('Overview');
  const [status, setStatus] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (incident) {
      setStatus(incident.status ?? '');
      setDescription(incident.description ?? '');
    }
  }, [incident]);

  const [priorityNote, setPriorityNote] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newTask, setNewTask] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function emitAudit(action: string, detail?: Record<string, unknown>) {
    auditService.emit({
      actorId: user?.id ?? 'unknown',
      actorRole: user?.role ?? 'C',
      action,
      targetType: 'incident',
      targetId: id ?? '',
      result: 'success',
      metadata: detail,
    });
  }

  async function handleEscalate() {
    setStatus('Investigating');
    emitAudit('incident.status_changed', { from: status, to: 'Investigating' });
    showToast('Incident escalated to Investigating.');
  }

  async function handleContain() {
    const ok = await showConfirmDialog({
      title: 'Contain Incident',
      message: `Mark incident ${id} as Contained? This action will be logged.`,
      confirmLabel: 'Contain',
      variant: 'default',
    });
    if (!ok) return;
    setStatus('Contained');
    emitAudit('incident.status_changed', { from: status, to: 'Contained' });
    showToast('Incident marked as Contained.');
  }

  async function handleClose() {
    const ok = await showConfirmDialog({
      title: 'Close Incident',
      message: `Close incident ${id}? Provide reason in notes before closing. This action is logged and irreversible.`,
      confirmLabel: 'Close Incident',
      variant: 'destructive',
    });
    if (!ok) return;
    setStatus('Closed');
    emitAudit('incident.closed', { previousStatus: status });
    showToast('Incident closed.');
  }

  function handleWarRoom() {
    if (!incident) return;
    startWarRoom(incident.id, incident.title, 4);
    emitAudit('warroom.started');
    showToast('War Room started.');
  }

  function handleSaveDescription() {
    emitAudit('incident.updated', { field: 'description' });
    showToast('Description saved.');
  }

  function handleAddNote() {
    if (!newNote.trim()) return;
    setNotes(prev => [...prev, { analyst: user?.name ?? 'Analyst', ts: new Date().toISOString(), text: newNote.trim() }]);
    setNewNote('');
    emitAudit('incident.note_added');
  }

  function handleAddTask() {
    if (!newTask.trim()) return;
    setTasks(prev => [...prev, { id: Date.now(), name: newTask.trim(), done: false, assignedTo: 'Unassigned', dueDate: '2026-03-25' }]);
    setNewTask('');
  }

  function toggleTask(taskId: number) {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, done: !t.done } : t));
  }

  async function removeAsset(assetId: string) {
    const ok = await showConfirmDialog({ title: 'Remove Asset', message: 'Remove this asset from the incident?', confirmLabel: 'Remove', variant: 'destructive' });
    if (!ok) return;
    setAssets(prev => prev.filter(a => a.id !== assetId));
  }

  function removeEvidence(name: string) {
    setEvidence(prev => prev.filter(e => e.name !== name));
  }

  if (!incident) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Incident not found: {id}</p>
        <button onClick={() => navigate('/incidents')} className="text-xs px-3 py-2 rounded-lg hover:bg-white/10" style={{ color: 'var(--accent)' }}>
          Back to Incidents
        </button>
      </div>
    );
  }

  const TABS: TabType[] = ['Overview', 'Assets', 'Evidence', 'Timeline', 'Notes', 'Tasks'];

  return (
    <div className="flex flex-col h-full overflow-y-auto gap-4">
      {/* ── Header ── */}
      <div className="flex-shrink-0 space-y-3">
        <button
          onClick={() => navigate('/incidents')}
          className="flex items-center gap-1.5 text-xs hover:opacity-80 transition-opacity"
          style={{ color: 'var(--text-muted)' }}
        >
          <ArrowLeft size={13} /> Incidents
        </button>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{incident.id}</span>
              <span className="text-[10px] px-2 py-0.5 rounded font-bold"
                style={{ background: `${severityColor(incident.severity)}22`, color: severityColor(incident.severity), border: `1px solid ${severityColor(incident.severity)}44` }}>
                {incident.severity.toUpperCase()}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded font-semibold"
                style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.1)' }}>
                {status}
              </span>
            </div>
            <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>{incident.title}</h1>
            <div className="flex flex-wrap gap-3 text-[10px]" style={{ color: 'var(--text-muted)' }}>
              <span>Assigned: <span style={{ color: 'var(--text-secondary)' }}>{incident.assignedTo}</span></span>
              <button
                onClick={() => showToast('Reassignment requested.')}
                className="px-1.5 py-0.5 rounded text-[9px] hover:bg-white/10 transition-colors"
                style={{ color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.25)' }}
              >Reassign</button>
              <span>Created: {fmt(incident.createdAt)}</span>
              <span>Updated: {fmt(incident.updatedAt)}</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2">
            <button onClick={handleEscalate}
              className="px-3 py-2 rounded-lg text-xs font-semibold transition-all hover:opacity-90"
              style={{ background: 'rgba(249,115,22,0.12)', color: 'var(--high)', border: '1px solid rgba(249,115,22,0.25)' }}>
              Escalate
            </button>
            <button onClick={handleContain}
              className="px-3 py-2 rounded-lg text-xs font-semibold transition-all hover:opacity-90"
              style={{ background: 'rgba(234,179,8,0.12)', color: 'var(--medium)', border: '1px solid rgba(234,179,8,0.25)' }}>
              Contain
            </button>
            <button onClick={handleClose}
              className="px-3 py-2 rounded-lg text-xs font-semibold transition-all hover:opacity-90"
              style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.2)' }}>
              Close Incident
            </button>
            <button onClick={handleWarRoom}
              className="px-3 py-2 rounded-lg text-xs font-semibold transition-all hover:opacity-90"
              style={{ background: 'rgba(168,85,247,0.12)', color: '#a855f7', border: '1px solid rgba(168,85,247,0.25)' }}>
              Open War Room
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
      {activeTab === 'Overview' && (
        <div className="space-y-4">
          <GlassCard className="p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Description</p>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={4}
              className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs resize-none outline-none focus:border-[var(--accent)]/40"
              style={{ color: 'var(--text-primary)' }}
            />
            <button onClick={handleSaveDescription}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90"
              style={{ background: 'rgba(0,191,255,0.12)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
              Save Description
            </button>
          </GlassCard>

          <GlassCard className="p-4 space-y-2">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>MITRE ATT&amp;CK</p>
            <div className="flex flex-wrap gap-2">
              {incident.mitre.map(tag => (
                <span key={tag} className="text-[10px] px-2 py-0.5 rounded font-mono"
                  style={{ background: 'rgba(0,191,255,0.08)', color: '#67e8f9', border: '1px solid rgba(0,191,255,0.2)' }}>
                  {tag}
                </span>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Status History</p>
            {([] as { time: string; by: string; action: string }[]).map((e, i) => (
              <div key={i} className="flex gap-3 text-xs">
                <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>{fmt(e.time)}</span>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{e.by}</span>
                <span style={{ color: 'var(--text-primary)' }}>{e.action}</span>
              </div>
            ))}
          </GlassCard>

          <GlassCard className="p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Linked Alert</p>
            <button
              onClick={() => navigate(`/alerts?id=${incident.source}`)}
              className="text-xs px-2 py-0.5 rounded font-mono hover:opacity-80"
              style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.2)' }}>
              {incident.source}
            </button>
          </GlassCard>

          <GlassCard className="p-4 space-y-2">
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Priority Justification</p>
            <textarea
              value={priorityNote}
              onChange={e => setPriorityNote(e.target.value)}
              rows={2}
              placeholder="Enter priority justification..."
              className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs resize-none outline-none focus:border-[var(--accent)]/40"
              style={{ color: 'var(--text-primary)' }}
            />
          </GlassCard>
        </div>
      )}

      {activeTab === 'Assets' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Affected Assets ({assets.length})</p>
            <div className="relative">
              <select
                onChange={e => {
                  const asset = MOCK_LINK_ASSETS.find(a => a.id === e.target.value);
                  if (asset) {
                    setAssets(prev => [...prev, { id: asset.id, name: asset.name, ip: '—', type: 'Unknown', risk: 0, status: 'Online' }]);
                    showToast(`Asset ${asset.name} linked.`);
                  }
                  e.target.value = '';
                }}
                className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
                style={{ color: 'var(--accent)' }}
                defaultValue=""
              >
                <option value="" disabled>Link Asset</option>
                {MOCK_LINK_ASSETS.map(a => (
                  <option key={a.id} value={a.id} style={{ background: '#0b0f15' }}>{a.name}</option>
                ))}
              </select>
            </div>
          </div>
          {assets.map(asset => (
            <GlassCard key={asset.id} className="p-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{asset.name}</span>
                  <span className="text-[9px] font-mono" style={{ color: 'var(--text-muted)' }}>{asset.ip}</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' }}>{asset.type}</span>
                </div>
                <div className="flex gap-3 mt-1 text-[9px]" style={{ color: 'var(--text-muted)' }}>
                  <span>Risk: <span style={{ color: asset.risk > 70 ? 'var(--critical)' : asset.risk > 50 ? 'var(--high)' : 'var(--medium)', fontWeight: 700 }}>{asset.risk}</span></span>
                  <span>Status: {asset.status}</span>
                </div>
              </div>
              <button
                onClick={() => navigate(`/assets/${asset.id}`)}
                className="flex items-center gap-1 px-2 py-1 rounded text-[9px] hover:bg-white/10"
                style={{ color: 'var(--accent)' }}>
                <ExternalLink size={9} /> View
              </button>
              <button
                onClick={() => removeAsset(asset.id)}
                className="p-1 rounded hover:bg-white/10"
                style={{ color: 'var(--critical)' }}>
                <Trash2 size={12} />
              </button>
            </GlassCard>
          ))}
        </div>
      )}

      {activeTab === 'Evidence' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Evidence Files ({evidence.length})</p>
            <button
              onClick={() => showToast('Files picker coming soon.')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90"
              style={{ background: 'rgba(0,191,255,0.1)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
              <Plus size={12} /> Attach from Files
            </button>
          </div>
          {evidence.map((e, i) => (
            <GlassCard key={i} className="p-3 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{e.name}</p>
                  <div className="flex gap-3 mt-0.5 text-[9px]" style={{ color: 'var(--text-muted)' }}>
                    <span className="px-1.5 py-0.5 rounded" style={{ background: 'rgba(0,191,255,0.08)', color: '#67e8f9' }}>{e.type}</span>
                    <span>By {e.uploadedBy}</span>
                    <span>{fmt(e.ts)}</span>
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

      {activeTab === 'Timeline' && (
        <GlassCard className="p-4 space-y-0">
          {([] as { ts: string; type: string; by: string; desc: string }[]).map((e, i, arr) => (
            <div key={i} className="flex gap-3 relative pb-4">
              <div className="flex flex-col items-center flex-shrink-0">
                <div className="w-2.5 h-2.5 rounded-full mt-0.5 flex-shrink-0"
                  style={{ background: timelineColor(e.type), boxShadow: `0 0 6px ${timelineColor(e.type)}` }} />
                {i < arr.length - 1 && (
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

      {activeTab === 'Notes' && (
        <div className="space-y-3">
          {hasMinimumRole('B') ? (
            <>
              <GlassCard className="p-4 space-y-2">
                <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>Add Note</p>
                <textarea
                  value={newNote}
                  onChange={e => setNewNote(e.target.value)}
                  placeholder="Add investigation note..."
                  rows={3}
                  className="w-full bg-white/5 border border-white/[0.06] rounded-lg px-3 py-2 text-xs resize-none outline-none focus:border-[var(--accent)]/40"
                  style={{ color: 'var(--text-primary)' }}
                />
                <button onClick={handleAddNote}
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
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Notes are restricted to Level B and above.</p>
            </GlassCard>
          )}
        </div>
      )}

      {activeTab === 'Tasks' && (
        <div className="space-y-3">
          {tasks.map(task => (
            <GlassCard key={task.id} className="p-3 flex items-center gap-3">
              <button onClick={() => toggleTask(task.id)} className="flex-shrink-0">
                {task.done
                  ? <CheckCircle2 size={15} style={{ color: '#22c55e' }} />
                  : <div className="w-3.5 h-3.5 rounded border-2" style={{ borderColor: 'rgba(255,255,255,0.3)' }} />
                }
              </button>
              <div className="flex-1 min-w-0">
                <p className="text-xs" style={{ color: task.done ? 'var(--text-muted)' : 'var(--text-primary)', textDecoration: task.done ? 'line-through' : 'none' }}>
                  {task.name}
                </p>
                <div className="flex gap-3 mt-0.5 text-[9px]" style={{ color: 'var(--text-muted)' }}>
                  <span>{task.assignedTo}</span>
                  <span>Due: {task.dueDate}</span>
                </div>
              </div>
              <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold flex-shrink-0"
                style={{
                  background: task.done ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.06)',
                  color: task.done ? '#22c55e' : 'var(--text-muted)',
                }}>
                {task.done ? 'Done' : 'Pending'}
              </span>
            </GlassCard>
          ))}
          <GlassCard className="p-3 flex gap-2">
            <input
              value={newTask}
              onChange={e => setNewTask(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAddTask(); }}
              placeholder="Add custom task..."
              className="flex-1 bg-white/5 border border-white/[0.06] rounded-lg px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]/40"
              style={{ color: 'var(--text-primary)' }}
            />
            <button onClick={handleAddTask}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90"
              style={{ background: 'rgba(0,191,255,0.1)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
              <Plus size={12} /> Add
            </button>
          </GlassCard>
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

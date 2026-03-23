import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '@/utils/mockConfig';
import GlassCard from '@/components/GlassCard';
import MockToggle from '@/components/ui/MockToggle';
import GenerateReportButton from '@/components/ui/GenerateReportButton';
import { auditService } from '@/services/auditService';
import { showConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getCurrentUser } from '@/services/authService';
import { addForensicsExport } from '@/store/exportedFilesStore';
import { Key, Globe, File, FileText, User, Clock, Database, Shield, ChevronDown, ChevronRight, CheckCircle2, XCircle } from 'lucide-react';
import { extractArray } from '@/utils/stabiliser';

// ─── Types ───────────────────────────────────────────────────────────────────

type ArtifactTab = 'memory' | 'log' | 'disk' | 'network';
type ResultTab   = 'timeline' | 'artifacts' | 'detections' | 'custody' | 'ai';
type SevFilter   = 'all' | 'critical' | 'suspicious' | 'info';
type ForensicsTypeFilter = 'all' | 'Memory Dump' | 'Log File' | 'Disk Image' | 'Network Capture';

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_TIMELINE: {
  ts: string; type: string; source: string; desc: string; sev: string;
}[] = [
  { ts: '2026-03-15 08:12:03', type: 'System Boot',           source: 'Windows Event Log',  desc: 'System startup detected',                       sev: 'info'       },
  { ts: '2026-03-15 08:15:44', type: 'User Login',            source: 'Windows Event Log',  desc: 'User admin logged in from 192.168.1.104',       sev: 'info'       },
  { ts: '2026-03-15 09:02:17', type: 'Process Execution',     source: 'Prefetch',            desc: 'cmd.exe executed — unusual parent process',     sev: 'suspicious' },
  { ts: '2026-03-15 09:03:01', type: 'File Access',           source: 'MFT',                 desc: 'lsass.exe memory accessed',                     sev: 'critical'   },
  { ts: '2026-03-15 09:03:45', type: 'Network Connection',    source: 'Zeek',                desc: 'Outbound TCP to 185.234.219.77:4444',            sev: 'critical'   },
  { ts: '2026-03-15 09:05:12', type: 'Registry Modification', source: 'Registry Hive',       desc: 'HKCU Run key modified for persistence',         sev: 'suspicious' },
  { ts: '2026-03-15 09:07:33', type: 'File Created',          source: 'MFT',                 desc: 'srv32.dll dropped in Windows\\Temp',            sev: 'critical'   },
  { ts: '2026-03-15 09:08:01', type: 'Privilege Escalation',  source: 'Windows Event Log',  desc: 'Token impersonation via SeImpersonatePrivilege', sev: 'critical'   },
  { ts: '2026-03-15 09:15:22', type: 'Data Copy',             source: 'USN Journal',         desc: 'Large file copy to removable media',            sev: 'suspicious' },
  { ts: '2026-03-15 09:22:05', type: 'Process Execution',     source: 'Prefetch',            desc: 'vssadmin.exe delete shadows executed',          sev: 'critical'   },
  { ts: '2026-03-15 09:24:11', type: 'File Encryption',       source: 'MFT',                 desc: 'Mass file rename with .locked extension',       sev: 'critical'   },
  { ts: '2026-03-15 09:30:00', type: 'System Shutdown',       source: 'Windows Event Log',  desc: 'Unexpected system shutdown',                    sev: 'suspicious' },
];

const ARTIFACT_ICON_MAP: Record<string, React.ElementType> = {
  Key, Globe, File, FileText, User, Clock, Database, Shield,
};

const MOCK_ARTIFACTS: {
  icon: string; type: string; name: string; source: string; ts: string;
}[] = [
  { icon: 'Key',      type: 'Registry Key',    name: 'HKCU\\Run\\srv32',            source: 'Registry Hive',     ts: '09:05:12' },
  { icon: 'Globe',    type: 'Browser History', name: 'Chrome - 47 entries cleared',  source: 'SQLite DB',         ts: '09:18:44' },
  { icon: 'File',     type: 'Prefetch File',   name: 'CMD.EXE-XXXXXXXX.pf',         source: 'Prefetch',           ts: '09:02:17' },
  { icon: 'FileText', type: 'Event Log Entry', name: '4625 - Login Failure x47',    source: 'Windows Event Log',  ts: '08:58:01' },
  { icon: 'User',     type: 'User Account',    name: 'admin2 - created silently',   source: 'SAM Hive',           ts: '09:08:55' },
  { icon: 'Clock',    type: 'Scheduled Task',  name: 'SvcUpdate — runs at boot',    source: 'Task Scheduler',     ts: '09:06:30' },
  { icon: 'Database', type: 'Prefetch File',   name: 'POWERSHELL.EXE-XXXXXXXX.pf', source: 'Prefetch',           ts: '09:03:10' },
  { icon: 'Shield',   type: 'Event Log Entry', name: '4688 - Process Created x12', source: 'Windows Event Log',  ts: '09:02:55' },
];

const MOCK_DETECTIONS: {
  rule: string; cat: string; sev: string; desc: string; ids: string; log: string;
}[] = [
  { rule: 'Mimikatz Execution',       cat: 'Credential Access', sev: 'critical', desc: 'LSASS memory access pattern',                  ids: '4656, 4663', log: 'EventID 4656: Handle requested to lsass.exe from suspicious process' },
  { rule: 'Suspicious PowerShell',    cat: 'Execution',         sev: 'high',     desc: 'Encoded PowerShell with download cradle',       ids: '4104',       log: 'ScriptBlock: powershell.exe -enc JABjAG0AZAAg...' },
  { rule: 'Lateral Movement via SMB', cat: 'Lateral Movement',  sev: 'high',     desc: 'PsExec-like service creation over SMB',         ids: '7045, 4624', log: 'EventID 7045: Service SvcUpdate installed from \\\\192.168.1.x\\ADMIN$' },
  { rule: 'Shadow Copy Deletion',     cat: 'Defense Evasion',   sev: 'critical', desc: 'VSS shadow copies deleted via vssadmin',        ids: '4688',       log: 'EventID 4688: "vssadmin.exe" Delete Shadows /All /Quiet' },
  { rule: 'Persistence via Run Key',  cat: 'Persistence',       sev: 'medium',   desc: 'Registry Run key modification for persistence', ids: '4657',       log: 'EventID 4657: HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run modified' },
];

const MOCK_CUSTODY: {
  action: string; by: string; ts: string; verified: boolean;
}[] = [
  { action: 'Submitted', by: 'Alice Morgan',  ts: '2026-03-15 09:35:00', verified: true  },
  { action: 'Analysed',  by: 'System',         ts: '2026-03-15 09:35:42', verified: true  },
  { action: 'Reviewed',  by: 'James Wright',  ts: '2026-03-15 10:12:00', verified: true  },
  { action: 'Exported',  by: 'Sarah Chen',    ts: '2026-03-15 11:05:33', verified: false },
];

const MOCK_HISTORY: {
  caseId: string; type: string; analyst: string; status: string; risk: string; date: string;
}[] = [
  { caseId: 'FOR-001', type: 'Memory Dump',      analyst: 'Alice Morgan',  status: 'Complete',  risk: 'Critical', date: '2026-03-15' },
  { caseId: 'FOR-002', type: 'Log File',          analyst: 'James Wright',  status: 'In Review', risk: 'High',     date: '2026-03-14' },
  { caseId: 'FOR-003', type: 'Network Capture',  analyst: 'Sarah Chen',    status: 'Complete',  risk: 'Medium',   date: '2026-03-13' },
  { caseId: 'FOR-004', type: 'Disk Image',        analyst: 'David Okafor',  status: 'Pending',   risk: 'High',     date: '2026-03-12' },
  { caseId: 'FOR-005', type: 'Log File',          analyst: 'Emma Patel',    status: 'Complete',  risk: 'Low',      date: '2026-03-11' },
  { caseId: 'FOR-006', type: 'Memory Dump',      analyst: 'Alice Morgan',  status: 'In Review', risk: 'Critical', date: '2026-03-10' },
];


const AI_SUMMARY =
  'Forensic analysis indicates a coordinated ransomware attack beginning at 08:15 on 2026-03-15. ' +
  'The attacker gained initial access via credential theft (LSASS dumping), established persistence ' +
  'through registry Run key and a rogue scheduled task. Lateral movement occurred via SMB ' +
  'approximately 12 minutes after initial compromise. Shadow copies were deleted at 09:22 to ' +
  'prevent recovery, followed by mass file encryption at 09:24. MITRE ATT&CK mapping: Initial ' +
  'Access (T1078), Credential Dumping (T1003), Persistence (T1547), Lateral Movement (T1021), ' +
  'Impact (T1486).';

const MITRE_TAGS = ['T1078', 'T1003', 'T1547', 'T1021', 'T1486'];

const AI_DEEP =
  'Deep forensic analysis completed. Memory analysis reveals injected shellcode in svchost.exe ' +
  'at 0x7FFE0400. Volatility identifies 3 hidden processes via DKOM manipulation. ' +
  'Network traffic captured via Zeek shows encrypted C2 using TLS 1.2 with a self-signed cert. ' +
  'Timeline correlation confirms attacker dwell time of approximately 70 minutes before encryption. ' +
  'Recommend full disk reimaging and Active Directory reset.';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sevDot(sev: string) {
  const color = sev === 'critical' ? 'var(--critical)' : sev === 'suspicious' ? 'var(--high)' : '#4a9eff';
  return <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: color, marginRight: 8, flexShrink: 0 }} />;
}

function sevColor(sev: string): string {
  if (sev === 'critical') return 'var(--critical)';
  if (sev === 'suspicious' || sev === 'high') return 'var(--high)';
  if (sev === 'medium')   return 'var(--medium)';
  return 'var(--low)';
}

function riskColor(risk: string): string {
  if (risk === 'Critical') return 'var(--critical)';
  if (risk === 'High')     return 'var(--high)';
  if (risk === 'Medium')   return 'var(--medium)';
  return 'var(--low)';
}

function statusColor(s: string): string {
  if (s === 'Complete')  return 'var(--low)';
  if (s === 'In Review') return 'var(--medium)';
  if (s === 'Pending')   return 'var(--high)';
  return 'var(--text-muted)';
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ForensicsLab() {
  const user = getCurrentUser();
  const navigate = useNavigate();

  const [artifactTab,  setArtifactTab]  = useState<ArtifactTab>('memory');
  const [caseAssoc,    setCaseAssoc]    = useState('None');
  const [osSelect,     setOsSelect]     = useState('Windows');
  const [logType,      setLogType]      = useState('Windows Event Log');
  const [selectedFile, setSelectedFile] = useState<Record<ArtifactTab, string>>({ memory: '', log: '', disk: '', network: '' });
  const [logPaste,     setLogPaste]     = useState('');
  const [analysing,    setAnalysing]    = useState(false);
  const [showResults,  setShowResults]  = useState(false);
  const [resultTab,    setResultTab]    = useState<ResultTab>('timeline');
  const [sevFilter,    setSevFilter]    = useState<SevFilter>('all');
  const [typeFilter,   setTypeFilter]   = useState<ForensicsTypeFilter>('all');
  const [expandedDet,  setExpandedDet]  = useState<string | null>(null);
  const [aiOpen,          setAiOpen]          = useState(true);
  const [deepText,        setDeepText]        = useState<string | null>(null);
  const [caseAssocError,  setCaseAssocError]  = useState<string | null>(null);

  // API-loaded forensics data
  const [forensicsTimeline, setForensicsTimeline] = useState<typeof MOCK_TIMELINE>([]);
  const [forensicsArtifacts, setForensicsArtifacts] = useState<typeof MOCK_ARTIFACTS>([]);
  const [forensicsDetections, setForensicsDetections] = useState<typeof MOCK_DETECTIONS>([]);
  const [forensicsCustody, setForensicsCustody] = useState<typeof MOCK_CUSTODY>([]);
  const [forensicsHistory, setForensicsHistory] = useState<typeof MOCK_HISTORY>([]);
  const [caseOptions, setCaseOptions] = useState<string[]>(['None']);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [tl, art, det, cust, hist, cases] = await Promise.allSettled([
          apiFetch<typeof MOCK_TIMELINE>('forensics', '/api/v1/forensics/timeline'),
          apiFetch<typeof MOCK_ARTIFACTS>('forensics', '/api/v1/forensics/artifacts'),
          apiFetch<typeof MOCK_DETECTIONS>('forensics', '/api/v1/forensics/detections'),
          apiFetch<typeof MOCK_CUSTODY>('forensics', '/api/v1/forensics/custody'),
          apiFetch<typeof MOCK_HISTORY>('forensics', '/api/v1/forensics/history'),
          apiFetch<string[]>('forensics', '/api/v1/forensics/cases'),
        ]);
        if (cancelled) return;
        if (tl.status === 'fulfilled')   setForensicsTimeline(extractArray(tl.value) as typeof MOCK_TIMELINE);
        if (art.status === 'fulfilled')  setForensicsArtifacts(extractArray(art.value) as typeof MOCK_ARTIFACTS);
        if (det.status === 'fulfilled')  setForensicsDetections(extractArray(det.value) as typeof MOCK_DETECTIONS);
        if (cust.status === 'fulfilled') setForensicsCustody(extractArray(cust.value) as typeof MOCK_CUSTODY);
        if (hist.status === 'fulfilled') setForensicsHistory(extractArray(hist.value) as typeof MOCK_HISTORY);
        if (cases.status === 'fulfilled') setCaseOptions(['None', ...extractArray(cases.value).map((c: any) => c.id || c)]);
      } catch { /* keep empty state */ }
    }

    load();
    const handler = () => load();
    window.addEventListener('eye_mock_config_changed', handler);
    return () => { cancelled = true; window.removeEventListener('eye_mock_config_changed', handler); };
  }, []);

  async function runAnalysis() {
    if (!caseAssoc || caseAssoc === 'None') {
      setCaseAssocError('Please select a case to associate this analysis with.');
      return;
    }
    setCaseAssocError(null);
    setAnalysing(true);
    await new Promise(r => setTimeout(r, 2500));
    setShowResults(true);
    setAnalysing(false);
    setTimeout(() => document.getElementById('forensics-results')?.scrollIntoView({ behavior: 'smooth' }), 100);
  }

  async function handleDeepAnalysis() {
    const ok = await showConfirmDialog({
      title: 'Request Deep Analysis',
      message: 'This will use the cloud API. Confirm to proceed.',
      confirmLabel: 'Proceed',
      variant: 'default',
    });
    if (!ok) return;
    setDeepText(AI_DEEP);
  }

  function handleExportEvidence() {
    const filename = 'evidence-package-' + Date.now() + '.zip';
    addForensicsExport(filename);
    auditService.emit({
      actorId: user?.id ?? 'unknown', actorRole: user?.role ?? 'C',
      action: 'forensicslab.export_evidence', targetType: 'forensics',
      targetId: filename, result: 'success',
    });
  }

  function handleFileChange(tab: ArtifactTab, filename: string) {
    setSelectedFile(prev => ({ ...prev, [tab]: filename }));
  }

  const INPUT_STYLE: React.CSSProperties = {
    width: '100%', padding: '8px 12px', borderRadius: 8,
    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
    color: 'var(--text-primary)', fontSize: 12, outline: 'none', boxSizing: 'border-box',
  };

  const SELECT_STYLE: React.CSSProperties = {
    ...INPUT_STYLE, cursor: 'pointer', colorScheme: 'dark',
  };

  const filteredTimeline = sevFilter === 'all'
    ? forensicsTimeline
    : forensicsTimeline.filter(t =>
        sevFilter === 'critical' ? t.sev === 'critical' :
        sevFilter === 'suspicious' ? t.sev === 'suspicious' :
        t.sev === 'info'
      );

  const filteredHistory = typeFilter === 'all'
    ? forensicsHistory
    : forensicsHistory.filter(h => h.type === typeFilter);

  const RESULT_TABS: { key: ResultTab; label: string }[] = [
    { key: 'timeline',  label: 'Timeline'         },
    { key: 'artifacts', label: 'Artifacts'        },
    { key: 'detections',label: 'Detections'       },
    { key: 'custody',   label: 'Chain of Custody' },
    { key: 'ai',        label: 'AI Summary'       },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Forensics Lab</h1>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Digital forensic investigation and analysis</p>
        </div>
        <div className="flex items-center gap-2">
          <GenerateReportButton pageTitle="Forensics Lab" />
          <MockToggle page="forensics" />
        </div>
      </div>

      {/* ── SECTION 1 — Artifact Submission ─────────────────────────────────── */}
      <GlassCard className="p-5 space-y-4">
        <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          Artifact Submission
        </p>

        {/* Artifact type tabs */}
        <div className="flex gap-1 flex-wrap">
          {([
            { key: 'memory',  label: 'Memory Dump'      },
            { key: 'log',     label: 'Log File'          },
            { key: 'disk',    label: 'Disk Image'        },
            { key: 'network', label: 'Network Capture'  },
          ] as { key: ArtifactTab; label: string }[]).map(t => (
            <button
              key={t.key}
              onClick={() => setArtifactTab(t.key)}
              style={{
                padding: '5px 14px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                background: artifactTab === t.key ? 'rgba(0,191,255,0.15)' : 'rgba(255,255,255,0.05)',
                border: artifactTab === t.key ? '1px solid rgba(0,191,255,0.3)' : '1px solid rgba(255,255,255,0.08)',
                color: artifactTab === t.key ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Memory Dump */}
        {artifactTab === 'memory' && (
          <div className="space-y-3">
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Upload memory dump (.raw .mem .dmp)</label>
              <input
                type="file" accept=".raw,.mem,.dmp"
                onChange={e => handleFileChange('memory', e.target.files?.[0]?.name ?? '')}
                style={{ fontSize: 11, color: 'var(--text-secondary)', cursor: 'pointer' }}
              />
              {selectedFile.memory && <p style={{ fontSize: 10, color: 'var(--accent)', marginTop: 4 }}>{selectedFile.memory}</p>}
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>OS</label>
              <select value={osSelect} onChange={e => setOsSelect(e.target.value)} style={SELECT_STYLE}>
                {['Windows', 'Linux', 'macOS'].map(o => <option key={o} value={o} style={{ background: '#0b0f15' }}>{o}</option>)}
              </select>
            </div>
          </div>
        )}

        {/* Log File */}
        {artifactTab === 'log' && (
          <div className="space-y-3">
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Upload log file</label>
              <input
                type="file"
                onChange={e => handleFileChange('log', e.target.files?.[0]?.name ?? '')}
                style={{ fontSize: 11, color: 'var(--text-secondary)', cursor: 'pointer' }}
              />
              {selectedFile.log && <p style={{ fontSize: 10, color: 'var(--accent)', marginTop: 4 }}>{selectedFile.log}</p>}
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Or paste raw log text</label>
              <textarea
                value={logPaste}
                onChange={e => setLogPaste(e.target.value)}
                placeholder="Paste log content here..."
                rows={5}
                style={{ ...INPUT_STYLE, fontFamily: 'monospace', resize: 'vertical' }}
              />
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Log type</label>
              <select value={logType} onChange={e => setLogType(e.target.value)} style={SELECT_STYLE}>
                {['Windows Event Log', 'Syslog', 'Auth Log'].map(o => <option key={o} value={o} style={{ background: '#0b0f15' }}>{o}</option>)}
              </select>
            </div>
          </div>
        )}

        {/* Disk Image */}
        {artifactTab === 'disk' && (
          <div>
            <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Upload disk image (.dd .img .E01)</label>
            <input
              type="file" accept=".dd,.img,.E01"
              onChange={e => handleFileChange('disk', e.target.files?.[0]?.name ?? '')}
              style={{ fontSize: 11, color: 'var(--text-secondary)', cursor: 'pointer' }}
            />
            {selectedFile.disk && <p style={{ fontSize: 10, color: 'var(--accent)', marginTop: 4 }}>{selectedFile.disk}</p>}
          </div>
        )}

        {/* Network Capture */}
        {artifactTab === 'network' && (
          <div>
            <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Upload network capture (.pcap .pcapng)</label>
            <input
              type="file" accept=".pcap,.pcapng"
              onChange={e => handleFileChange('network', e.target.files?.[0]?.name ?? '')}
              style={{ fontSize: 11, color: 'var(--text-secondary)', cursor: 'pointer' }}
            />
            {selectedFile.network && <p style={{ fontSize: 10, color: 'var(--accent)', marginTop: 4 }}>{selectedFile.network}</p>}
          </div>
        )}

        {/* Case association */}
        <div>
          <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Case Association</label>
          <select value={caseAssoc} onChange={e => { setCaseAssoc(e.target.value); setCaseAssocError(null); }} style={{ ...SELECT_STYLE, border: caseAssocError ? '1px solid var(--critical)' : SELECT_STYLE.border }}>
            {caseOptions.map(c => <option key={c} value={c} style={{ background: '#0b0f15' }}>{c}</option>)}
          </select>
          {caseAssocError && (
            <p style={{ fontSize: 10, color: 'var(--critical)', marginTop: 4 }}>{caseAssocError}</p>
          )}
        </div>

        <div>
          <button
            onClick={runAnalysis}
            disabled={analysing}
            style={{
              padding: '9px 24px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: analysing ? 'not-allowed' : 'pointer',
              background: analysing ? 'rgba(0,191,255,0.06)' : 'rgba(0,191,255,0.15)',
              border: '1px solid rgba(0,191,255,0.3)', color: 'var(--accent)',
              opacity: analysing ? 0.7 : 1,
            }}
          >
            {analysing ? 'Analysing...' : 'Run Forensic Analysis'}
          </button>
        </div>
        <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>Analysis powered by Volatility 3, Sigma, and Plaso</p>
      </GlassCard>

      {/* ── SECTION 2 — Results ──────────────────────────────────────────────── */}
      {showResults && (
        <div id="forensics-results">
        <GlassCard className="p-5 space-y-4">
          <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Forensics Results
          </p>

          {/* Result tabs */}
          <div className="flex gap-1 flex-wrap">
            {RESULT_TABS.map(t => (
              <button
                key={t.key}
                onClick={() => setResultTab(t.key)}
                style={{
                  padding: '5px 12px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                  background: resultTab === t.key ? 'rgba(0,191,255,0.15)' : 'rgba(255,255,255,0.05)',
                  border: resultTab === t.key ? '1px solid rgba(0,191,255,0.3)' : '1px solid transparent',
                  color: resultTab === t.key ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* ── Timeline ── */}
          {resultTab === 'timeline' && (
            <div>
              <div className="flex gap-2 flex-wrap mb-3">
                {([
                  { key: 'all', label: 'All' },
                  { key: 'critical', label: 'Critical' },
                  { key: 'suspicious', label: 'Suspicious' },
                  { key: 'info', label: 'Informational' },
                ] as { key: SevFilter; label: string }[]).map(f => (
                  <button
                    key={f.key}
                    onClick={() => setSevFilter(f.key)}
                    style={{
                      padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 600, cursor: 'pointer',
                      background: sevFilter === f.key ? 'rgba(0,191,255,0.15)' : 'rgba(255,255,255,0.05)',
                      border: sevFilter === f.key ? '1px solid rgba(0,191,255,0.3)' : '1px solid rgba(255,255,255,0.07)',
                      color: sevFilter === f.key ? 'var(--accent)' : 'var(--text-muted)',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                {filteredTimeline.length === 0 && <p style={{ fontSize: 11, color: 'var(--text-muted)', padding: '8px 0' }}>No timeline events available.</p>}
                {filteredTimeline.map((entry, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <div style={{ paddingTop: 2, flexShrink: 0 }}>{sevDot(entry.sev)}</div>
                    <div style={{ fontFamily: 'monospace', fontSize: 10, color: 'var(--text-muted)', flexShrink: 0, width: 140 }}>{entry.ts}</div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-secondary)', flexShrink: 0, width: 130 }}>{entry.type}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0, width: 120 }}>{entry.source}</div>
                    <div style={{ fontSize: 11, color: entry.sev === 'critical' ? 'var(--critical)' : entry.sev === 'suspicious' ? 'var(--high)' : 'var(--text-secondary)', flex: 1 }}>{entry.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Artifacts ── */}
          {resultTab === 'artifacts' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
              {forensicsArtifacts.length === 0 && <p style={{ fontSize: 11, color: 'var(--text-muted)', padding: '8px 0' }}>No artifacts available.</p>}
              {forensicsArtifacts.map((a, i) => {
                const IconComp = ARTIFACT_ICON_MAP[a.icon] ?? File;
                return (
                  <GlassCard key={i} className="p-3">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <IconComp size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                      <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{a.type}</span>
                    </div>
                    <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4, wordBreak: 'break-all' }}>{a.name}</p>
                    <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>{a.source}</p>
                    <p style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: 2 }}>{a.ts}</p>
                  </GlassCard>
                );
              })}
            </div>
          )}

          {/* ── Detections ── */}
          {resultTab === 'detections' && (
            <div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                <thead>
                  <tr>
                    {['Rule Name', 'Category', 'Severity', 'Description', 'Event IDs', ''].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '5px 10px', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {forensicsDetections.length === 0 && <tr><td colSpan={5} style={{ padding: '8px', color: 'var(--text-muted)', fontSize: 11 }}>No detections available.</td></tr>}
                  {forensicsDetections.map((d) => (
                    <>
                      <tr
                        key={d.rule}
                        onClick={() => setExpandedDet(expandedDet === d.rule ? null : d.rule)}
                        style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }}
                        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                      >
                        <td style={{ padding: '7px 10px', fontWeight: 600, color: 'var(--text-primary)' }}>{d.rule}</td>
                        <td style={{ padding: '7px 10px', color: 'var(--text-secondary)' }}>{d.cat}</td>
                        <td style={{ padding: '7px 10px' }}>
                          <span style={{ padding: '2px 8px', borderRadius: 5, fontSize: 10, fontWeight: 700, color: sevColor(d.sev), background: `${sevColor(d.sev)}1a`, textTransform: 'uppercase' }}>{d.sev}</span>
                        </td>
                        <td style={{ padding: '7px 10px', color: 'var(--text-secondary)', fontSize: 10 }}>{d.desc}</td>
                        <td style={{ padding: '7px 10px', fontFamily: 'monospace', color: 'var(--text-muted)', fontSize: 10 }}>{d.ids}</td>
                        <td style={{ padding: '7px 10px', color: 'var(--text-muted)', width: 24 }}>
                          {expandedDet === d.rule ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                        </td>
                      </tr>
                      {expandedDet === d.rule && (
                        <tr key={`${d.rule}-exp`} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                          <td colSpan={6} style={{ padding: '8px 10px 12px', background: 'rgba(255,255,255,0.02)' }}>
                            <pre style={{ fontFamily: 'monospace', fontSize: 10, color: 'var(--text-secondary)', background: 'rgba(0,0,0,0.3)', padding: '8px 12px', borderRadius: 6, overflowX: 'auto', margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                              {d.log}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ── Chain of Custody ── */}
          {resultTab === 'custody' && (
            <div className="space-y-3">
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                <thead>
                  <tr>
                    {['Action', 'Performed By', 'Timestamp', 'Hash Verified'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '5px 10px', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {forensicsCustody.length === 0 && <tr><td colSpan={4} style={{ padding: '8px', color: 'var(--text-muted)', fontSize: 11 }}>No custody records available.</td></tr>}
                  {forensicsCustody.map((c, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '7px 10px', fontWeight: 600, color: 'var(--text-primary)' }}>{c.action}</td>
                      <td style={{ padding: '7px 10px', color: 'var(--text-secondary)' }}>{c.by}</td>
                      <td style={{ padding: '7px 10px', fontFamily: 'monospace', color: 'var(--text-muted)', fontSize: 10 }}>{c.ts}</td>
                      <td style={{ padding: '7px 10px' }}>
                        {c.verified
                          ? <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--low)', fontSize: 11 }}><CheckCircle2 size={12} /> Verified</span>
                          : <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--critical)', fontSize: 11 }}><XCircle size={12} /> Not Verified</span>
                        }
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button
                style={{ padding: '6px 14px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}
              >
                Export Chain of Custody
              </button>
            </div>
          )}

          {/* ── AI Summary ── */}
          {resultTab === 'ai' && (
            <div className="space-y-4">
              {/* Collapsible */}
              <div style={{ border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, overflow: 'hidden' }}>
                <button
                  onClick={() => setAiOpen(o => !o)}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: 'rgba(255,255,255,0.03)', cursor: 'pointer', border: 'none', color: 'inherit' }}
                >
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>AI Forensic Summary</span>
                  {aiOpen ? <ChevronDown size={13} style={{ color: 'var(--text-muted)' }} /> : <ChevronRight size={13} style={{ color: 'var(--text-muted)' }} />}
                </button>
                {aiOpen && (
                  <div style={{ padding: '12px 14px', background: 'rgba(255,255,255,0.01)' }}>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{AI_SUMMARY || 'No AI summary available — run analysis first.'}</p>

                    {/* MITRE tags */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                      {MITRE_TAGS.map(t => (
                        <span key={t} style={{ padding: '2px 10px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: 'rgba(168,85,247,0.12)', color: '#a855f7', border: '1px solid rgba(168,85,247,0.2)' }}>
                          {t}
                        </span>
                      ))}
                    </div>

                    {deepText && (
                      <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 8, background: 'rgba(0,191,255,0.05)', border: '1px solid rgba(0,191,255,0.15)' }}>
                        <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--accent)', marginBottom: 6 }}>Deep Analysis</p>
                        <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{deepText}</p>
                      </div>
                    )}

                    <p style={{ marginTop: 10, fontSize: 10, color: 'var(--text-muted)' }}>Generated by local AI model — Analyst confirms final verdict</p>
                  </div>
                )}
              </div>

              {/* Deep analysis button */}
              <button
                onClick={handleDeepAnalysis}
                style={{ padding: '7px 14px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.25)', color: '#a855f7' }}
              >
                Request Deep Analysis — Uses cloud API — confirm to proceed
              </button>

              {/* Analyst action buttons */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  style={{ padding: '7px 14px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', background: 'rgba(0,191,255,0.08)', border: '1px solid rgba(0,191,255,0.2)', color: 'var(--accent)' }}
                >
                  Accept Findings
                </button>
                <button
                  style={{ padding: '7px 14px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', background: 'rgba(255,196,0,0.08)', border: '1px solid rgba(255,196,0,0.2)', color: 'var(--medium)' }}
                >
                  Flag for Review
                </button>
                <button
                  onClick={() => navigate('/incidents?linkForensics=true')}
                  style={{ padding: '7px 14px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', background: 'rgba(255,106,0,0.08)', border: '1px solid rgba(255,106,0,0.2)', color: 'var(--high)' }}
                >
                  Link to Incident
                </button>
                <button
                  onClick={handleExportEvidence}
                  style={{ padding: '7px 14px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', background: 'rgba(255,43,43,0.08)', border: '1px solid rgba(255,43,43,0.2)', color: 'var(--critical)' }}
                >
                  Export Evidence Package
                </button>
              </div>
              <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>AI assists investigation. Analyst confirms final verdict.</p>
            </div>
          )}
        </GlassCard>
        </div>
      )}

      {/* ── SECTION 3 — Investigation History ───────────────────────────────── */}
      <GlassCard className="p-5 space-y-4">
        <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          Investigation History
        </p>

        <div className="flex gap-2 flex-wrap">
          {(['all', 'Memory Dump', 'Log File', 'Disk Image', 'Network Capture'] as ForensicsTypeFilter[]).map(f => (
            <button
              key={f}
              onClick={() => setTypeFilter(f)}
              style={{
                padding: '4px 12px', borderRadius: 20, fontSize: 10, fontWeight: 600, cursor: 'pointer',
                background: typeFilter === f ? 'rgba(0,191,255,0.15)' : 'rgba(255,255,255,0.05)',
                border: typeFilter === f ? '1px solid rgba(0,191,255,0.3)' : '1px solid rgba(255,255,255,0.08)',
                color: typeFilter === f ? 'var(--accent)' : 'var(--text-muted)',
              }}
            >
              {f === 'all' ? 'All' : f}
            </button>
          ))}
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
          <thead>
            <tr>
              {['Case ID', 'Type', 'Analyst', 'Status', 'Risk', 'Date'].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '5px 10px', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredHistory.length === 0 && <tr><td colSpan={6} style={{ padding: '12px', color: 'var(--text-muted)', fontSize: 11 }}>No analysis history available.</td></tr>}
            {filteredHistory.map((row) => (
              <tr
                key={row.caseId}
                style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <td style={{ padding: '7px 10px', fontFamily: 'monospace', color: 'var(--text-muted)', fontSize: 10 }}>{row.caseId}</td>
                <td style={{ padding: '7px 10px', color: 'var(--text-secondary)' }}>{row.type}</td>
                <td style={{ padding: '7px 10px', color: 'var(--text-secondary)' }}>{row.analyst}</td>
                <td style={{ padding: '7px 10px' }}>
                  <span style={{ padding: '2px 8px', borderRadius: 5, fontSize: 10, color: statusColor(row.status), background: 'rgba(255,255,255,0.05)' }}>{row.status}</span>
                </td>
                <td style={{ padding: '7px 10px', fontWeight: 700, color: riskColor(row.risk) }}>{row.risk}</td>
                <td style={{ padding: '7px 10px', color: 'var(--text-muted)' }}>{row.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
}

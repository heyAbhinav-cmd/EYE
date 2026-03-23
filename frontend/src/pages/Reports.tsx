import { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from '@/components/GlassCard';
import MockToggle from '@/components/ui/MockToggle';
import SendReportModal from '@/components/SendReportModal';
import { Printer, Send, CheckCircle2, ShieldOff, Brain, RefreshCw, Shield, Activity, Clock, FileText } from 'lucide-react';
import { hasMinimumRole } from '@/services/authService';
import { llmService } from '@/services/llmService';
import { apiFetch, mockConfig } from '@/utils/mockConfig';
import type { Alert } from '@/types/alert';
import type { Incident } from '@/types/incident';
import type { Case } from '@/types/case';

interface IOCSummaryItem { label: string; value: number; colour: string }
interface ThreatActor { name: string; confidence: number; campaign: string; country: string }
interface ReportHistoryItem { id: string; title: string; date: string; sentTo: string; status: string }

interface ReportData {
  alerts: Alert[];
  incidents: Incident[];
  cases: Case[];
  iocSummary: IOCSummaryItem[];
  threatActors: ThreatActor[];
  reportHistory: ReportHistoryItem[];
}

const EMPTY_DATA: ReportData = {
  alerts: [], incidents: [], cases: [], iocSummary: [], threatActors: [], reportHistory: [],
};

const SEVERITIES = ['critical', 'high', 'medium', 'low', 'info'] as const;
const SEV_COLOUR: Record<string, string> = {
  critical: '#ff2b2b', high: '#ff6a00', medium: '#ffc400', low: '#4da6ff', info: '#9aa3b2',
};
const INC_COLOUR: Record<string, string> = {
  open: '#ff2b2b', investigating: '#ff6a00', contained: '#ffc400', resolved: '#4da6ff', closed: '#555e6e',
};
const CASE_COLOUR: Record<string, string> = {
  open: '#ff2b2b', in_progress: '#ff6a00', pending_review: '#ffc400', closed: '#555e6e',
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function PieTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg px-3 py-2 text-xs" style={{ background: 'rgba(15,18,25,0.95)', border: '1px solid rgba(255,255,255,0.08)' }}>
      <p style={{ color: payload[0].payload.fill }}>{payload[0].name}: <b>{payload[0].value}</b></p>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function BarTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg px-3 py-2 text-xs" style={{ background: 'rgba(15,18,25,0.95)', border: '1px solid rgba(255,255,255,0.08)' }}>
      <p style={{ color: payload[0].fill }}>{label}: <b>{payload[0].value}</b></p>
    </div>
  );
}

export default function Reports() {
  if (!hasMinimumRole('B')) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <ShieldOff size={36} style={{ color: 'var(--critical)' }} />
        <div className="text-center">
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Access Denied</p>
          <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>Reports are restricted to Level B (SOC Senior Analyst) and above.</p>
        </div>
      </div>
    );
  }

  const today = new Date().toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' });
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'report' | 'history'>('report');
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [reportData, setReportData] = useState<ReportData>(EMPTY_DATA);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setDataLoading(true);
      try {
        const res = await apiFetch<ReportData>('reports', '/api/v1/reports/summary');
        if (!cancelled) setReportData({ ...EMPTY_DATA, ...(res as unknown as object) } as ReportData);
      } catch {
        if (!cancelled) setReportData(EMPTY_DATA);
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    }

    load();
    const handler = () => load();
    window.addEventListener('eye_mock_config_changed', handler);
    return () => { cancelled = true; window.removeEventListener('eye_mock_config_changed', handler); };
  }, []);

  const { alerts, incidents, cases, iocSummary, threatActors, reportHistory } = reportData;

  const alertBySeverity = SEVERITIES.map(s => ({
    name: s.charAt(0).toUpperCase() + s.slice(1),
    count: alerts.filter(a => a.severity === s).length,
    fill: SEV_COLOUR[s],
  }));

  const incByStatus = (['open', 'investigating', 'contained', 'resolved', 'closed'] as const)
    .map(s => ({ name: s.charAt(0).toUpperCase() + s.slice(1), value: incidents.filter(i => i.status === s).length, fill: INC_COLOUR[s] }))
    .filter(d => d.value > 0);

  const caseByStatus = (['open', 'in_progress', 'pending_review', 'closed'] as const)
    .map(s => ({ name: s.replace('_', ' '), value: cases.filter(c => c.status === s).length, fill: CASE_COLOUR[s] }))
    .filter(d => d.value > 0);

  const criticalAlerts = alerts.filter(a => a.severity === 'critical').length;
  const openIncidents  = incidents.filter(i => i.status === 'open' || i.status === 'investigating').length;
  const openCases      = cases.filter(c => c.status !== 'closed').length;
  const resolvedAlerts = alerts.filter(a => a.status === 'resolved').length;

  async function generateAiSummary() {
    if (!mockConfig.isEnabled('reports') && !llmService.canGenerateLive()) {
      setAiSummary('No live AI context available.');
      return;
    }
    setAiLoading(true);
    try {
      const prompt = `Generate an executive summary for a SOC threat posture report. Stats: ${alerts.length} total alerts (${criticalAlerts} critical), ${openIncidents} active incidents, ${openCases} open cases, ${resolvedAlerts} resolved alerts. Date: ${today}.`;
      const result = await llmService.generate(prompt, 'You are a CISO-level AI. Write a concise executive summary (3-4 paragraphs) covering: Current Threat Posture, Key Findings, Risk Assessment, and Recommended Actions.', 'reports');
      setAiSummary(result);
    } catch {
      setAiSummary('No live AI context available.');
    } finally {
      setAiLoading(false);
    }
  }

  function handleQueued(reportId: string) {
    setSendModalOpen(false);
    setToast('Report queued. Estimated delivery: 2–3 minutes.');
    setTimeout(() => setToast(null), 5000);
    void reportId;
  }

  const iocCols: IOCSummaryItem[] = iocSummary.length > 0 ? iocSummary : [
    { label: 'Total IOCs', value: 0, colour: 'var(--text-primary)' },
    { label: 'High Confidence', value: 0, colour: 'var(--critical)' },
    { label: 'Expiring < 7d', value: 0, colour: 'var(--medium)' },
    { label: 'New (24h)', value: 0, colour: 'var(--low)' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Threat Posture Report</h1>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Generated: {today}</p>
        </div>
        <div className="flex items-center gap-2">
          <MockToggle page="reports" />
          <button
            onClick={() => setSendModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all hover:opacity-90"
            style={{ background: 'rgba(77,166,255,0.15)', color: 'var(--low)', border: '1px solid rgba(77,166,255,0.25)' }}
          >
            <Send size={13} /> Send Report
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors hover:bg-white/10"
            style={{ border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}
          >
            <Printer size={13} /> Export / Print
          </button>
        </div>
      </div>

      <div className="flex gap-1 p-0.5 rounded-lg w-fit" style={{ background: 'rgba(255,255,255,0.06)' }}>
        {(['report', 'history'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="px-4 py-1.5 rounded-md text-xs font-medium capitalize transition-all"
            style={{
              background: activeTab === tab ? 'rgba(255,255,255,0.1)' : 'transparent',
              color: activeTab === tab ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            {tab === 'history' ? 'Report History' : 'Current Report'}
          </button>
        ))}
      </div>

      {activeTab === 'history' ? (
        <GlassCard className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={14} style={{ color: 'var(--text-muted)' }} />
            <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Report History</h2>
          </div>
          {dataLoading ? (
            <div className="space-y-2">
              {[1,2,3].map(i => <div key={i} className="h-12 rounded-lg animate-pulse" style={{ background: 'rgba(255,255,255,0.04)' }} />)}
            </div>
          ) : reportHistory.length === 0 ? (
            <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>No report history available.</p>
          ) : (
            <div className="space-y-2">
              {reportHistory.map(r => (
                <div key={r.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-white/[0.03] transition-colors" style={{ border: '1px solid rgba(255,255,255,0.06)' }}>
                  <FileText size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>{r.title}</p>
                    <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Sent to: {r.sentTo} · {r.date}</p>
                  </div>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(34,197,94,0.12)', color: '#22C55E' }}>DELIVERED</span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      ) : (
        <>
          {/* AI Executive Summary */}
          <GlassCard className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Brain size={14} style={{ color: '#a855f7' }} />
                <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>AI Executive Summary</h2>
              </div>
              <button
                onClick={generateAiSummary}
                disabled={aiLoading || dataLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold disabled:opacity-50 hover:opacity-90"
                style={{ background: 'rgba(168,85,247,0.15)', color: '#a855f7', border: '1px solid rgba(168,85,247,0.25)' }}
              >
                <RefreshCw size={11} />
                {aiLoading ? 'Generating…' : aiSummary ? 'Regenerate' : 'Generate Summary'}
              </button>
            </div>
            {aiLoading && (
              <div className="space-y-2 p-4 rounded-lg" style={{ background: 'rgba(168,85,247,0.04)', border: '1px solid rgba(168,85,247,0.12)' }}>
                {[90, 70, 85, 60, 75].map((w, i) => (
                  <div key={i} className="h-2.5 rounded animate-pulse" style={{ width: `${w}%`, background: 'rgba(168,85,247,0.2)' }} />
                ))}
              </div>
            )}
            {!aiLoading && aiSummary && (
              <div className="p-4 rounded-lg" style={{ background: 'rgba(168,85,247,0.04)', border: '1px solid rgba(168,85,247,0.12)' }}>
                <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>{aiSummary}</p>
              </div>
            )}
            {!aiLoading && !aiSummary && (
              <div className="p-4 rounded-lg text-center" style={{ background: 'rgba(168,85,247,0.03)', border: '1px dashed rgba(168,85,247,0.2)' }}>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Click Generate Summary for an AI-powered executive brief</p>
              </div>
            )}
          </GlassCard>

          {/* KPI summary row */}
          {dataLoading ? (
            <div className="grid grid-cols-4 gap-4">
              {[1,2,3,4].map(i => <div key={i} className="h-20 rounded-xl animate-pulse" style={{ background: 'rgba(255,255,255,0.04)' }} />)}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-4">
              {[
                { label: 'Total Alerts',    value: alerts.length,   colour: 'var(--text-primary)' },
                { label: 'Critical Alerts', value: criticalAlerts,  colour: 'var(--critical)' },
                { label: 'Active Incidents',value: openIncidents,   colour: 'var(--high)' },
                { label: 'Open Cases',      value: openCases,       colour: 'var(--medium)' },
              ].map(kpi => (
                <GlassCard key={kpi.label} className="p-4 text-center">
                  <p className="text-3xl font-bold tabular-nums" style={{ color: kpi.colour }}>{kpi.value}</p>
                  <p className="text-[10px] uppercase tracking-wider mt-1" style={{ color: 'var(--text-muted)' }}>{kpi.label}</p>
                </GlassCard>
              ))}
            </div>
          )}

          {/* Charts row */}
          {!dataLoading && (
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-1">
                <GlassCard className="p-5 flex flex-col gap-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Alerts by Severity
                  </h2>
                  {alerts.length === 0 ? (
                    <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>No alert data.</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={alertBySeverity} layout="vertical" margin={{ top: 0, right: 8, left: 8, bottom: 0 }}>
                        <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 9 }} tickLine={false} axisLine={false} />
                        <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 9 }} tickLine={false} axisLine={false} width={55} />
                        <Tooltip content={<BarTooltip />} />
                        <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                          {alertBySeverity.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                  <p className="text-[10px] text-right" style={{ color: 'var(--text-muted)' }}>
                    {resolvedAlerts} / {alerts.length} resolved
                  </p>
                </GlassCard>
              </div>

              <GlassCard className="p-5 flex flex-col gap-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Incident Status
                </h2>
                {incByStatus.length === 0 ? (
                  <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>No incident data.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={incByStatus} cx="50%" cy="45%" innerRadius={40} outerRadius={72} dataKey="value" paddingAngle={3}>
                        {incByStatus.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                      </Pie>
                      <Tooltip content={<PieTooltip />} />
                      <Legend iconType="circle" iconSize={8} formatter={(value) => <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{value}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </GlassCard>

              <GlassCard className="p-5 flex flex-col gap-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Case Status
                </h2>
                {caseByStatus.length === 0 ? (
                  <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>No case data.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={caseByStatus} cx="50%" cy="45%" innerRadius={40} outerRadius={72} dataKey="value" paddingAngle={3}>
                        {caseByStatus.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                      </Pie>
                      <Tooltip content={<PieTooltip />} />
                      <Legend iconType="circle" iconSize={8} formatter={(value) => <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{value}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </GlassCard>
            </div>
          )}

          {/* IOC Summary */}
          <div className="grid grid-cols-4 gap-4">
            {iocCols.map(ioc => (
              <GlassCard key={ioc.label} className="p-4 text-center">
                <Shield size={18} className="mx-auto mb-2" style={{ color: ioc.colour, opacity: 0.8 }} />
                <p className="text-2xl font-bold tabular-nums" style={{ color: ioc.colour }}>{ioc.value}</p>
                <p className="text-[10px] uppercase tracking-wider mt-1" style={{ color: 'var(--text-muted)' }}>{ioc.label}</p>
              </GlassCard>
            ))}
          </div>

          {/* Top Threat Actors */}
          <GlassCard className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <Activity size={14} style={{ color: 'var(--critical)' }} />
              <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Top Threat Actors</h2>
            </div>
            {dataLoading ? (
              <div className="space-y-2">
                {[1,2,3].map(i => <div key={i} className="h-14 rounded-lg animate-pulse" style={{ background: 'rgba(255,43,43,0.04)' }} />)}
              </div>
            ) : threatActors.length === 0 ? (
              <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>No threat actor data available.</p>
            ) : (
              <div className="space-y-2.5">
                {threatActors.map(actor => (
                  <div key={actor.name} className="flex items-center gap-4 p-3 rounded-lg" style={{ background: 'rgba(255,43,43,0.04)', border: '1px solid rgba(255,43,43,0.1)' }}>
                    <span className="text-lg">{actor.country}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{actor.name}</p>
                      <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{actor.campaign}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs font-bold" style={{ color: actor.confidence >= 90 ? 'var(--critical)' : actor.confidence >= 80 ? 'var(--high)' : 'var(--medium)' }}>
                        {actor.confidence}%
                      </p>
                      <p className="text-[9px]" style={{ color: 'var(--text-muted)' }}>confidence</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          <p className="text-right text-[10px]" style={{ color: 'rgba(255,255,255,0.06)' }}>Abhinav Kadam</p>
        </>
      )}

      <AnimatePresence>
        {sendModalOpen && (
          <SendReportModal onClose={() => setSendModalOpen(false)} onQueued={handleQueued} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl glass-card"
            style={{ border: '1px solid rgba(34,197,94,0.3)', boxShadow: '0 0 20px rgba(34,197,94,0.12)' }}
          >
            <CheckCircle2 size={16} style={{ color: '#22C55E', flexShrink: 0 }} />
            <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{toast}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

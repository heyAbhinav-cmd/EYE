import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Z } from '@/styles/zindex';
import type { CalendarEvent } from '@/types/messages';

const SEVERITY_COLORS: Record<string, string> = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#eab308',
  LOW: '#3b82f6',
};

const STATUS_CONFIG: Record<string, { label: string; colour: string; bg: string }> = {
  in_progress: { label: 'In Progress', colour: '#ff6b6b', bg: 'rgba(255,60,60,0.2)' },
  scheduled:   { label: 'Scheduled',   colour: '#6ea8ff', bg: 'rgba(80,120,255,0.2)' },
  completed:   { label: 'Completed',   colour: '#4ade80', bg: 'rgba(40,200,120,0.2)' },
};

const TABS = ['Timeline', 'Evidence', 'AI Analysis', 'Analyst Chat'] as const;
type Tab = typeof TABS[number];

// Mock data
const MOCK_TIMELINE = [
  { time: '14:00', actor: 'System', action: 'Brute force detected on WEB-02 — 847 failed logins in 3 minutes' },
  { time: '14:03', actor: 'SIEM', action: 'Alert INC-001 auto-created, severity escalated to CRITICAL' },
  { time: '14:07', actor: 'Marcus Rowe', action: 'Acknowledged incident. Initiated playbook PB-003.' },
  { time: '14:15', actor: 'Sarah Chen', action: 'Identified source IP 185.220.101.x — Tor exit node confirmed' },
  { time: '14:22', actor: 'System', action: 'IP blocklist updated. Firewall rule applied.' },
  { time: '14:30', actor: 'Abhinav Kadam', action: 'War Room Call initiated. Containment discussion in progress.' },
];

const WORKSPACE_EVIDENCE: { name: string; type: string; size: string }[] = [];

const FILE_ICON: Record<string, string> = {
  log: 'LOG', pcap: 'PCAP', csv: 'CSV', image: 'IMG', json: 'JSON',
};

const MOCK_AI = {
  severity: 'CRITICAL',
  confidence: 94,
  summary: 'Coordinated brute-force attack targeting WEB-02 administrative interface. Source IPs are Tor exit nodes — consistent with automated credential-stuffing tooling (Hydra/Medusa). No successful logins confirmed at this time.',
  actions: [
    'Block all Tor exit node ranges at perimeter firewall',
    'Enforce MFA on all admin interfaces immediately',
    'Rotate credentials for all accounts that received login attempts',
    'Scan WEB-02 for any persistence mechanisms in case of prior breach',
    'Review access logs for past 72 hours for anomalous patterns',
  ],
  attribution: 'Likely automated campaign — medium confidence on APT-29 tooling overlap (MITRE T1110.003)',
};

const MOCK_CHAT = [
  { author: 'Marcus Rowe', time: '14:07', message: 'INC-001 confirmed. I\'ve triggered PB-003 containment playbook.' },
  { author: 'Sarah Chen', time: '14:15', message: 'Source traced to 185.220.101.x subnet — all Tor exits. Seeing same pattern as the APT-29 campaign from last quarter.' },
  { author: 'Abhinav Kadam', time: '14:20', message: 'Patch the firewall now, worry about attribution later. Who is on the WEB-02 console?' },
  { author: 'Priya Sharma', time: '14:22', message: 'I\'m on it. Blocklist rule applied. WEB-02 traffic is clean now.' },
  { author: 'Marcus Rowe', time: '14:28', message: 'Good. Let\'s keep this call going until the post-incident scan is clean.' },
];

interface IncidentWorkspaceProps {
  event: CalendarEvent;
  onClose: () => void;
}

export default function IncidentWorkspace({ event, onClose }: IncidentWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<Tab>('Timeline');
  const status = STATUS_CONFIG[event.status] ?? STATUS_CONFIG['scheduled'];
  const severityColor = event.severity ? SEVERITY_COLORS[event.severity] : '#6ea8ff';

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: Z.MODALS,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(2, 4, 8, 0.85)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          width: '80vw',
          height: '90vh',
          borderRadius: '16px',
          border: '1px solid rgba(255,255,255,0.1)',
          background: 'rgba(10, 14, 22, 0.95)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 80px rgba(0,0,0,0.8)',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '20px 24px 16px',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          flexShrink: 0,
        }}>
          {event.severity && (
            <span style={{ color: severityColor, fontSize: 16, lineHeight: 1 }}>●</span>
          )}
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              {event.linkedIncidentId && (
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#6ea8ff', fontWeight: 700 }}>
                  {event.linkedIncidentId}
                </span>
              )}
              <span style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9' }}>{event.title}</span>
              <span style={{
                fontSize: 10,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 4,
                background: status.bg,
                color: status.colour,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}>
                {status.label}
              </span>
              {event.severity && (
                <span style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 4,
                  background: `${severityColor}22`,
                  color: severityColor,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}>
                  {event.severity}
                </span>
              )}
            </div>
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', margin: 0 }}>
              {event.date} · {event.startTime}–{event.endTime} · {event.durationMinutes} min
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 32, height: 32,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: 'rgba(255,255,255,0.6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
            aria-label="Close"
          >
            <X size={14} />
          </button>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex',
          gap: 2,
          padding: '0 24px',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          flexShrink: 0,
        }}>
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '10px 16px',
                fontSize: 12,
                fontWeight: activeTab === tab ? 600 : 400,
                color: activeTab === tab ? '#00E5FF' : 'rgba(255,255,255,0.4)',
                background: 'transparent',
                border: 'none',
                borderBottom: activeTab === tab ? '2px solid #00E5FF' : '2px solid transparent',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                marginBottom: -1,
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          {activeTab === 'Timeline' && (
            <div>
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginBottom: 20 }}>
                Incident timeline — chronological event log
              </p>
              {MOCK_TIMELINE.map((entry, i) => (
                <div key={i} style={{ display: 'flex', gap: 16, marginBottom: 16, alignItems: 'flex-start' }}>
                  <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#6ea8ff', flexShrink: 0, paddingTop: 2 }}>
                    {entry.time}
                  </span>
                  <div style={{ width: 1, background: 'rgba(255,255,255,0.08)', alignSelf: 'stretch', flexShrink: 0, margin: '0 8px' }} />
                  <div>
                    <p style={{ fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.5)', marginBottom: 2 }}>{entry.actor}</p>
                    <p style={{ fontSize: 12, color: '#e2e8f0', lineHeight: 1.5 }}>{entry.action}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'Evidence' && (
            <div>
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginBottom: 20 }}>
                {WORKSPACE_EVIDENCE.length} evidence files collected
              </p>
              {WORKSPACE_EVIDENCE.map((file, i) => (
                <div key={i} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 16px',
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  marginBottom: 8,
                  cursor: 'pointer',
                }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', fontFamily: 'monospace' }}>{FILE_ICON[file.type] ?? 'FILE'}</span>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 12, fontWeight: 500, color: '#e2e8f0', fontFamily: 'JetBrains Mono, monospace', marginBottom: 2 }}>{file.name}</p>
                    <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>{file.type.toUpperCase()} · {file.size}</p>
                  </div>
                  <span style={{ fontSize: 10, color: '#6ea8ff', cursor: 'pointer' }}>Download</span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'AI Analysis' && (
            <div>
              <div style={{
                padding: '16px 20px',
                borderRadius: 10,
                background: 'rgba(239,68,68,0.06)',
                border: '1px solid rgba(239,68,68,0.2)',
                marginBottom: 20,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span style={{ color: '#ef4444', fontSize: 12 }}>● {MOCK_AI.severity}</span>
                  <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>AI Confidence: {MOCK_AI.confidence}%</span>
                </div>
                <p style={{ fontSize: 13, color: '#e2e8f0', lineHeight: 1.6 }}>{MOCK_AI.summary}</p>
              </div>

              <p style={{ fontSize: 11, fontWeight: 700, color: '#6ea8ff', marginBottom: 12, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Recommended Actions
              </p>
              {MOCK_AI.actions.map((action, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 10, alignItems: 'flex-start' }}>
                  <span style={{ width: 18, height: 18, borderRadius: '50%', background: 'rgba(0,229,255,0.12)', color: '#00E5FF', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {i + 1}
                  </span>
                  <p style={{ fontSize: 12, color: '#e2e8f0', lineHeight: 1.5 }}>{action}</p>
                </div>
              ))}

              <div style={{ marginTop: 24, padding: '12px 16px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Attribution</p>
                <p style={{ fontSize: 12, color: '#94a3b8' }}>{MOCK_AI.attribution}</p>
              </div>
            </div>
          )}

          {activeTab === 'Analyst Chat' && (
            <div>
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginBottom: 20 }}>
                Live analyst discussion — {MOCK_CHAT.length} messages
              </p>
              {MOCK_CHAT.map((msg, i) => (
                <div key={i} style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>{msg.author}</span>
                    <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', fontFamily: 'JetBrains Mono, monospace' }}>{msg.time}</span>
                  </div>
                  <div style={{
                    padding: '10px 14px',
                    borderRadius: '0 8px 8px 8px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}>
                    <p style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5 }}>{msg.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

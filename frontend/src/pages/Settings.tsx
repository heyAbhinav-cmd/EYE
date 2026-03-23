import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon, User, Shield, Clock, Key, Bell, Globe, Users, Settings2, FileText, Database, AlertTriangle, X, Brain, CheckCircle2, Eye, EyeOff, Building2 } from 'lucide-react';
import { orgConfigService, type OrgConfig } from '@/services/orgConfigService';
import GlassCard from '@/components/GlassCard';
import MockToggle from '@/components/ui/MockToggle';
import { getCurrentUser } from '@/services/authService';
import { auditService } from '@/services/auditService';
import { showConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Z } from '@/styles/zindex';
import { useTheme } from '@/hooks/useTheme';

const ROLE_LABEL: Record<string, string> = {
  A: 'Level A — Admin / SOC Lead',
  B: 'Level B — Senior Analyst',
  C: 'Level C — Analyst',
  D: 'Level D — Read-Only',
  E: 'Level E — Guest',
};

const ROLE_COLOUR: Record<string, string> = {
  A: 'var(--critical)',
  B: 'var(--high)',
  C: 'var(--medium)',
  D: 'var(--low)',
  E: 'var(--info)',
};

// Role rank: A=5 (highest), E=1 (lowest)
const ROLE_RANK: Record<string, number> = { A: 5, B: 4, C: 3, D: 2, E: 1 };
function hasRole(current: string, required: string) {
  return (ROLE_RANK[current] ?? 0) >= (ROLE_RANK[required] ?? 99);
}

function SectionCard({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <GlassCard className="p-5 space-y-4">
      <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,43,43,0.1)' }}>
          {icon}
        </div>
        <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{title}</p>
      </div>
      {children}
    </GlassCard>
  );
}

function SettingRow({ label, value, action }: { label: string; value?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>{label}</p>
        {value && <p className="text-[10px] mt-0.5 font-mono truncate" style={{ color: 'var(--text-muted)' }}>{value}</p>}
      </div>
      {action}
    </div>
  );
}

function ActionButton({ label, variant = 'default', onClick }: { label: string; variant?: 'default' | 'danger' | 'accent'; onClick?: () => void }) {
  const styles: Record<string, React.CSSProperties> = {
    default: { background: 'rgba(255,255,255,0.07)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.1)' },
    danger:  { background: 'rgba(255,43,43,0.1)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.2)' },
    accent:  { background: 'rgba(255,43,43,0.15)', color: 'var(--accent)', border: '1px solid rgba(255,43,43,0.3)' },
  };
  return (
    <button
      className="px-3 py-1.5 rounded-lg text-[10px] font-semibold flex-shrink-0 hover:opacity-80 transition-opacity"
      style={styles[variant]}
      onClick={onClick ?? (() => {})}
    >
      {label}
    </button>
  );
}

function SimpleModal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.75)', zIndex: Z.MODALS }} onClick={onClose}>
      <div className="glass-card rounded-xl p-6 w-80 space-y-4" style={{ border: '1px solid rgba(255,255,255,0.1)' }} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{title}</p>
          <button onClick={onClose} className="p-1 rounded hover:bg-white/10" style={{ color: 'var(--text-muted)' }}><X size={14} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function Settings() {
  const user    = getCurrentUser();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const loginAt = sessionStorage.getItem('eye_login_at') ?? new Date().toISOString();
  const role = user?.role ?? 'E';

  const [notifAlerts, setNotifAlerts]   = useState(true);
  const [notifReports, setNotifReports] = useState(false);
  const [activeModal, setActiveModal]   = useState<string | null>(null);

  // ── Org config state ──────────────────────────────────────────────────────
  const [orgConfig, setOrgConfigState] = useState(orgConfigService.get());
  const [nerdApiKey, setNerdApiKey] = useState(localStorage.getItem('eye_nerd_api_key') ?? '');
  const [editOrgForm, setEditOrgForm] = useState<Partial<OrgConfig>>({});

  useEffect(() => {
    const handler = () => setOrgConfigState(orgConfigService.get());
    window.addEventListener('eye_org_config_changed', handler);
    return () => window.removeEventListener('eye_org_config_changed', handler);
  }, []);
  const [toast, setToast]               = useState<string | null>(null);
  const [displayName, setDisplayName]   = useState(user?.name ?? '');
  const [email, setEmail]               = useState(user?.email ?? '');
  const [modalInput, setModalInput]     = useState('');
  const [backupLoading, setBackupLoading] = useState(false);
  const [dangerPhase, setDangerPhase]   = useState(0); // 0=initial, 1=first confirm, 2=done

  // ── Modal-specific state ─────────────────────────────────────────────────
  const [criticalThreshold, setCriticalThreshold] = useState(90);
  const [highThreshold, setHighThreshold] = useState(75);
  const [sessions, setSessions] = useState([
    { id: 's1', device: 'Chrome / macOS', ip: '10.0.1.5',  location: 'London, UK',      lastActive: 'Now',      current: true  },
    { id: 's2', device: 'Safari / iPhone', ip: '82.4.12.9', location: 'London, UK',     lastActive: '2h ago',   current: false },
    { id: 's3', device: 'Firefox / Windows', ip: '10.0.2.18', location: 'Manchester, UK', lastActive: '1d ago', current: false },
  ]);
  const [apiKeys, setApiKeys] = useState([
    { id: 'k1', name: 'SIEM Integration', suffix: '4a2f', created: '2026-01-12', lastUsed: '2h ago',  active: true },
    { id: 'k2', name: 'Export Script',     suffix: '9c1e', created: '2025-12-01', lastUsed: '5d ago', active: true },
  ]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteClearance, setInviteClearance] = useState('E');
  const [inviteDept, setInviteDept] = useState('');
  const [retentionDays, setRetentionDays] = useState(90);
  const [language, setLanguage] = useState('en-GB');

  // ── AI Config state ──────────────────────────────────────────────────────
  type AIProvider = 'local_llama' | 'openai' | 'anthropic' | 'gemini' | 'mistral';
  const savedAIConfig = (() => {
    try { return JSON.parse(localStorage.getItem('eye_ai_config') ?? 'null'); } catch { return null; }
  })();
  const [aiProvider, setAIProvider]     = useState<AIProvider>(savedAIConfig?.provider ?? 'local_llama');
  const [aiEndpoint, setAIEndpoint]     = useState(savedAIConfig?.endpoint ?? 'http://localhost:11434');
  const [aiLocalModel, setAILocalModel] = useState(savedAIConfig?.localModel ?? 'llama3.1:8b');
  const [aiCtxWindow, setAICtxWindow]   = useState<number>(savedAIConfig?.contextWindow ?? 4096);
  const [aiApiKey,    setAIApiKey]      = useState(savedAIConfig?.apiKey ?? '');
  const [aiModel,     setAIModel]       = useState(savedAIConfig?.model ?? 'gpt-4o');
  const [aiOrgId,     setAIOrgId]       = useState(savedAIConfig?.orgId ?? '');
  const [aiMaxTokens, setAIMaxTokens]   = useState<number>(savedAIConfig?.maxTokens ?? 1000);
  const [aiTemp,      setAITemp]        = useState<number>(savedAIConfig?.temperature ?? 0.3);
  const [aiAssistLevel, setAIAssistLevel] = useState(savedAIConfig?.assistLevel ?? 'Standard');
  const [showKey,     setShowKey]       = useState(false);
  const [aiTestStatus, setAITestStatus] = useState<'idle' | 'testing' | 'ok'>('idle');

  function saveAIConfig() {
    const config = {
      provider: aiProvider, endpoint: aiEndpoint, localModel: aiLocalModel,
      contextWindow: aiCtxWindow, apiKey: aiApiKey, model: aiModel, orgId: aiOrgId,
      maxTokens: aiMaxTokens, temperature: aiTemp, assistLevel: aiAssistLevel,
    };
    localStorage.setItem('eye_ai_config', JSON.stringify(config));
    showToast('EYE AI configuration saved.');
  }

  async function testAIConnection() {
    setAITestStatus('testing');
    await new Promise(r => setTimeout(r, 1500));
    setAITestStatus('ok');
    setTimeout(() => setAITestStatus('idle'), 4000);
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  function openModal(name: string) {
    if (name === 'editOrg') {
      setEditOrgForm({
        orgName: orgConfig.orgName,
        industry: orgConfig.industry,
        primaryDomain: orgConfig.primaryDomain,
        socialHandles: { ...orgConfig.socialHandles },
      });
    }
    setActiveModal(name);
    setModalInput('');
  }
  function closeModal() { setActiveModal(null); setModalInput(''); }

  function saveEditOrg() {
    orgConfigService.set(editOrgForm);
    closeModal();
    showToast('Organisation configuration saved.');
  }

  function saveName() {
    if (!modalInput.trim()) return;
    localStorage.setItem('eye_display_name', modalInput);
    setDisplayName(modalInput);
    closeModal();
    showToast('Display name updated.');
  }

  function saveEmail() {
    if (!modalInput.trim()) return;
    localStorage.setItem('ts_display_email', modalInput);
    setEmail(modalInput);
    closeModal();
    showToast('Email address updated.');
  }

  function handleUploadPhoto() {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/*';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = e => {
        localStorage.setItem('eye_avatar_b64', e.target?.result as string);
        showToast('Profile photo updated.');
      };
      reader.readAsDataURL(file);
    };
    input.click();
  }

  async function exportAuditCSV() {
    const { data } = await auditService.list({ pageSize: 9999 });
    const header = 'id,timestamp,actorId,action,result';
    const rows2 = data.map(r => [r.id, r.timestamp, r.actorId, r.action, r.result].join(','));
    const csv = [header, ...rows2].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'audit-export.csv'; a.click();
    URL.revokeObjectURL(url);
    showToast('Audit logs exported.');
  }

  async function handleBackupNow() {
    setBackupLoading(true);
    setTimeout(() => {
      setBackupLoading(false);
      showToast('Backup complete. Stored securely.');
    }, 2000);
  }

  async function handleDangerZone(action: string) {
    if (dangerPhase === 0) {
      setDangerPhase(1);
      return;
    }
    const confirmed = await showConfirmDialog({
      title: action === 'reset' ? 'Reset Platform' : 'Purge All Data',
      message: `This action is irreversible. All ${action === 'purge' ? 'data, logs, alerts, and cases' : 'configuration'} will be permanently deleted.`,
      confirmLabel: action === 'reset' ? 'Reset Platform' : 'Purge Data',
      variant: 'destructive',
    });
    if (!confirmed) { setDangerPhase(0); return; }
    localStorage.clear();
    setDangerPhase(0);
    showToast(action === 'reset' ? 'Platform reset. Reloading…' : 'Data purged.');
    setTimeout(() => window.location.reload(), 2000);
    auditService.emit({ actorId: user?.id ?? 'unknown', actorRole: role, action: `settings.${action}`, targetType: 'platform', targetId: 'all', result: 'success' });
  }

  return (
    <div className="space-y-4 max-w-2xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Settings</h1>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Profile &amp; preferences for this session</p>
        </div>
        <div className="flex items-center gap-2">
          <MockToggle page="settings" />
          <span
            className="text-[10px] font-bold px-2.5 py-1 rounded-lg"
            style={{ background: `rgba(255,43,43,0.1)`, color: ROLE_COLOUR[role] }}
          >
            Clearance: {role}
          </span>
        </div>
      </div>

      {/* ── PROFILE ─────────────────────────────── always visible */}
      <SectionCard icon={<User size={14} style={{ color: 'var(--critical)' }} />} title="Profile">
        <div className="flex items-start gap-4">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            {user?.name.split(' ').map(n => n[0]).join('') ?? '?'}
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            {hasRole(role, 'E') && !hasRole(role, 'D') ? (
              // Level E: view only
              <>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{user?.name ?? '—'}</p>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{user?.email ?? '—'}</p>
                <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Login ID: {user?.id ?? '—'}</p>
                <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded" style={{ background: 'rgba(255,43,43,0.1)', color: ROLE_COLOUR[role] }}>
                  {ROLE_LABEL[role]}
                </span>
                <p className="text-[10px]" style={{ color: 'var(--info)' }}>View-only access — contact Level A to update profile.</p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{user?.name ?? '—'}</p>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{user?.email ?? '—'}</p>
                <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Login ID: <span className="font-mono">{user?.id ?? '—'}</span></p>
                <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded" style={{ background: 'rgba(255,43,43,0.1)', color: ROLE_COLOUR[role] }}>
                  {ROLE_LABEL[role]}
                </span>
              </>
            )}
          </div>
          {hasRole(role, 'D') && (
            <ActionButton label="Edit Profile" onClick={() => openModal('name')} />
          )}
        </div>
        {hasRole(role, 'D') && (
          <div className="grid grid-cols-1 gap-2 pt-1">
            <SettingRow label="Display Name" value={displayName || user?.name || '—'} action={<ActionButton label="Change" onClick={() => openModal('name')} />} />
            <SettingRow label="Email Address" value={email || user?.email || '—'} action={<ActionButton label="Update" onClick={() => openModal('email')} />} />
            {hasRole(role, 'A') && (
              <SettingRow label="Avatar" value="Initials (auto-generated)" action={<ActionButton label="Upload Photo" onClick={handleUploadPhoto} />} />
            )}
          </div>
        )}
      </SectionCard>

      {/* ── SECURITY ──────────────────────────── Level D+ */}
      {hasRole(role, 'D') && (
        <SectionCard icon={<Shield size={14} style={{ color: 'var(--critical)' }} />} title="Security">
          <SettingRow label="Change Password" value="Last changed 30 days ago" action={<ActionButton label="Change" onClick={() => openModal('password')} />} />
          {hasRole(role, 'C') && (
            <SettingRow
              label="Multi-Factor Authentication"
              value="TOTP app enabled"
              action={<ActionButton label="Manage MFA" onClick={() => openModal('mfa')} />}
            />
          )}
          {hasRole(role, 'B') && (
            <>
              <SettingRow label="Active Sessions" value="1 active session" action={<ActionButton label="View Sessions" onClick={() => openModal('sessions')} />} />
              <SettingRow label="API Keys" value="2 keys active" action={<ActionButton label="Manage Keys" onClick={() => openModal('apikeys')} />} />
            </>
          )}
          <div className="flex items-center justify-between pt-1 border-t border-white/[0.06]">
            <div>
              <p className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>Session Token</p>
              <p className="text-[10px] font-mono truncate max-w-[260px]" style={{ color: 'var(--text-muted)' }}>
                {localStorage.getItem('eye_jwt') ?? '—'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
            <Clock size={10} />
            <span className="text-[10px]">
              Session started: {new Date(loginAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
            </span>
          </div>
        </SectionCard>
      )}

      {/* ── PLATFORM ──────────────────────────── Level D+ */}
      {hasRole(role, 'D') && (
        <SectionCard icon={<Globe size={14} style={{ color: 'var(--critical)' }} />} title="Platform">
          {/* Theme toggle — always in Platform */}
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                {theme === 'dark'
                  ? <Moon size={14} style={{ color: 'var(--text-secondary)' }} />
                  : <Sun size={14} style={{ color: 'var(--medium)' }} />}
                <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                </p>
              </div>
              <p className="text-[11px] mt-0.5 ml-5" style={{ color: 'var(--text-muted)' }}>
                Toggle between dark and light interface theme
              </p>
            </div>
            <button
              onClick={toggle}
              aria-label="Toggle theme"
              className="relative w-11 h-6 rounded-full transition-colors flex-shrink-0"
              style={{ background: theme === 'light' ? 'var(--accent)' : 'rgba(255,255,255,0.15)' }}
            >
              <span
                className="absolute top-0.5 w-5 h-5 rounded-full transition-all"
                style={{
                  background: '#fff',
                  left: theme === 'light' ? 'calc(100% - 22px)' : '2px',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
                }}
              />
            </button>
          </div>

          {/* Notifications — Level C+ */}
          {hasRole(role, 'C') && (
            <div className="space-y-2 pt-1 border-t border-white/[0.06]">
              <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Notification Preferences
              </p>
              {[
                { label: 'Critical alert notifications', value: notifAlerts, set: setNotifAlerts },
                { label: 'Report ready notifications', value: notifReports, set: setNotifReports },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                  <button
                    onClick={() => item.set(!item.value)}
                    className="relative w-9 h-5 rounded-full transition-colors flex-shrink-0"
                    style={{ background: item.value ? 'var(--accent)' : 'rgba(255,255,255,0.15)' }}
                  >
                    <span
                      className="absolute top-0.5 w-4 h-4 rounded-full transition-all"
                      style={{ background: '#fff', left: item.value ? 'calc(100% - 18px)' : '2px', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Language — Level B+ */}
          {hasRole(role, 'B') && (
            <SettingRow label="Language" value="English (UK)" action={<ActionButton label="Change" onClick={() => openModal('language')} />} />
          )}
        </SectionCard>
      )}

      {/* ── PLATFORM (Level E — theme only) ────── */}
      {!hasRole(role, 'D') && hasRole(role, 'E') && (
        <SectionCard icon={<Globe size={14} style={{ color: 'var(--critical)' }} />} title="Platform">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                {theme === 'dark'
                  ? <Moon size={14} style={{ color: 'var(--text-secondary)' }} />
                  : <Sun size={14} style={{ color: 'var(--medium)' }} />}
                <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                </p>
              </div>
              <p className="text-[11px] mt-0.5 ml-5" style={{ color: 'var(--text-muted)' }}>
                Toggle between dark and light interface theme
              </p>
            </div>
            <button
              onClick={toggle}
              aria-label="Toggle theme"
              className="relative w-11 h-6 rounded-full transition-colors flex-shrink-0"
              style={{ background: theme === 'light' ? 'var(--accent)' : 'rgba(255,255,255,0.15)' }}
            >
              <span
                className="absolute top-0.5 w-5 h-5 rounded-full transition-all"
                style={{
                  background: '#fff',
                  left: theme === 'light' ? 'calc(100% - 22px)' : '2px',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
                }}
              />
            </button>
          </div>
        </SectionCard>
      )}

      {/* ── USER MANAGEMENT ───────────────────── Level B+ */}
      {hasRole(role, 'B') && (
        <SectionCard icon={<Users size={14} style={{ color: 'var(--critical)' }} />} title="User Management">
          {hasRole(role, 'A') && (
            <>
              <SettingRow label="Invite Users" value="Send onboarding invites to new analysts" action={<ActionButton label="Invite" variant="accent" onClick={() => openModal('invite')} />} />
              <SettingRow label="Manage Roles" value="Assign or change clearance levels" action={<ActionButton label="Open" onClick={() => navigate('/identity')} />} />
              <SettingRow label="Bulk Actions" value="Suspend, export, or audit multiple users" action={<ActionButton label="Manage" onClick={() => openModal('bulk')} />} />
            </>
          )}
          {!hasRole(role, 'A') && (
            <SettingRow label="View Team Members" value="See active users and their roles" action={<ActionButton label="View" onClick={() => navigate('/identity')} />} />
          )}
        </SectionCard>
      )}

      {/* ── SYSTEM CONFIG ─────────────────────── Level B+ */}
      {hasRole(role, 'B') && (
        <SectionCard icon={<Settings2 size={14} style={{ color: 'var(--critical)' }} />} title="System Configuration">
          <SettingRow
            label="Alert Thresholds"
            value={hasRole(role, 'A') ? 'Critical: 90%, High: 75%' : 'View only'}
            action={hasRole(role, 'A') ? <ActionButton label="Edit" onClick={() => openModal('thresholds')} /> : <span className="text-[10px]" style={{ color: 'var(--info)' }}>Read-only</span>}
          />
          <SettingRow
            label="Integration Settings"
            value={hasRole(role, 'A') ? 'SIEM, Firewall, MISP connected' : 'View only'}
            action={hasRole(role, 'A') ? <ActionButton label="Configure" onClick={() => openModal('integrations')} /> : <span className="text-[10px]" style={{ color: 'var(--info)' }}>Read-only</span>}
          />
          {hasRole(role, 'A') && (
            <SettingRow label="Log Retention" value="90 days (default)" action={<ActionButton label="Change" onClick={() => openModal('retention')} />} />
          )}
          <SettingRow
            label="NERD API Key"
            value="CESNET NERD IP reputation database — leave blank for mock mode"
            action={
              <div className="flex items-center gap-1">
                <input
                  type="password"
                  value={nerdApiKey}
                  onChange={e => {
                    setNerdApiKey(e.target.value);
                    localStorage.setItem('eye_nerd_api_key', e.target.value);
                  }}
                  placeholder="NERD API key from nerd.cesnet.cz"
                  className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none w-52 font-mono"
                  style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }}
                />
              </div>
            }
          />
        </SectionCard>
      )}

      {/* ── AUDIT SETTINGS ────────────────────── Level B+ */}
      {hasRole(role, 'B') && (
        <SectionCard icon={<FileText size={14} style={{ color: 'var(--critical)' }} />} title="Audit Settings">
          {hasRole(role, 'A') ? (
            <>
              <SettingRow label="Export Audit Logs" value="Download full audit trail as CSV/JSON" action={
                <ActionButton label="Export CSV" onClick={exportAuditCSV} />
              } />
              <SettingRow label="Retention Policy" value="90 days — purge on schedule" action={<ActionButton label="Edit" onClick={() => openModal('retention')} />} />
              <SettingRow label="Compliance Mode" value="GDPR + ISO 27001 enabled" action={<ActionButton label="Configure" onClick={() => openModal('compliance')} />} />
            </>
          ) : (
            <>
              <SettingRow label="Audit Log Access" value="View-only access to audit trail" action={<span className="text-[10px]" style={{ color: 'var(--info)' }}>View only</span>} />
              <SettingRow label="Retention Policy" value="90 days" action={<span className="text-[10px]" style={{ color: 'var(--info)' }}>Read-only</span>} />
            </>
          )}
        </SectionCard>
      )}

      {/* ── ORGANISATION & MONITORING ─────────── Level B+ */}
      {hasRole(role, 'B') && (
        <SectionCard icon={<Building2 size={14} style={{ color: 'var(--accent)' }} />} title="Organisation &amp; Monitoring">
          <SettingRow
            label="Organisation Name"
            value={orgConfig.orgName}
            action={<ActionButton label="Edit" onClick={() => openModal('editOrg')} />}
          />
          <SettingRow
            label="Industry"
            value={orgConfig.industry}
          />
          <SettingRow
            label="Primary Domain"
            value={orgConfig.primaryDomain}
          />
          <SettingRow label="Brand Keywords">
            {/* Rendered separately below */}
          </SettingRow>
          <div className="flex flex-wrap gap-1 mt-1">
            {orgConfig.brandKeywords.map(kw => (
              <span key={kw} className="text-[10px] px-2 py-0.5 rounded"
                style={{ background: 'rgba(255,255,255,0.07)', color: 'var(--text-muted)' }}>
                {kw}
              </span>
            ))}
            {orgConfig.brandKeywords.length === 0 && (
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>None configured</span>
            )}
          </div>
          <div className="space-y-1 pt-1 border-t border-white/[0.06]">
            <p className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Social Handles
            </p>
            {orgConfig.socialHandles.twitter && (
              <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>X: {orgConfig.socialHandles.twitter}</p>
            )}
            {orgConfig.socialHandles.linkedin && (
              <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>LinkedIn: {orgConfig.socialHandles.linkedin}</p>
            )}
            {orgConfig.socialHandles.reddit && (
              <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Reddit: {orgConfig.socialHandles.reddit}</p>
            )}
          </div>
          <div className="space-y-1 pt-1 border-t border-white/[0.06]">
            <p className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Monitored IP Ranges
            </p>
            <div className="flex flex-wrap gap-1">
              {orgConfig.operationalIPRanges.map(ip => (
                <span key={ip} className="text-[10px] font-mono px-2 py-0.5 rounded"
                  style={{ background: 'rgba(255,255,255,0.07)', color: 'var(--text-muted)' }}>
                  {ip}
                </span>
              ))}
              {orgConfig.operationalIPRanges.length === 0 && (
                <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>None configured</span>
              )}
            </div>
          </div>
          <div className="flex gap-2 pt-1 border-t border-white/[0.06]">
            <ActionButton label="Re-run Setup Wizard" onClick={() => navigate('/setup')} />
            <ActionButton label="Edit Configuration" variant="accent" onClick={() => openModal('editOrg')} />
          </div>
        </SectionCard>
      )}

      {/* ── AI CONFIGURATION ──────────────────── Level B+ */}
      {hasRole(role, 'B') && (
        <SectionCard icon={<Brain size={14} style={{ color: '#a855f7' }} />} title="EYE AI Configuration">
          {/* Active model indicator */}
          {(() => {
            const cfg = (() => { try { return JSON.parse(localStorage.getItem('eye_ai_config') ?? 'null'); } catch { return null; } })();
            return (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: cfg ? '#22c55e' : 'var(--critical)', display: 'inline-block', flexShrink: 0 }} />
                <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {cfg ? `Active: ${({ local_llama: 'EYE Local Engine', openai: 'OpenAI', anthropic: 'Anthropic', mistral: 'Mistral', groq: 'Groq', gemini: 'Google Gemini' } as Record<string,string>)[cfg.provider] ?? cfg.provider} — ${cfg.model ?? cfg.localModel ?? '—'}` : 'Not configured'}
                </span>
              </div>
            );
          })()}

          {/* Provider selector */}
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Provider</p>
            <div className="flex flex-wrap gap-1">
              {([
                { key: 'local_llama', label: 'EYE Local Engine' },
                { key: 'openai',      label: 'OpenAI'         },
                { key: 'anthropic',   label: 'Anthropic'      },
                { key: 'gemini',      label: 'Google Gemini'  },
                { key: 'mistral',     label: 'Mistral'        },
              ] as { key: AIProvider; label: string }[]).map(p => (
                <button
                  key={p.key}
                  onClick={() => setAIProvider(p.key)}
                  className="px-3 py-1.5 rounded-lg text-[10px] font-semibold transition-all"
                  style={{
                    background: aiProvider === p.key ? 'rgba(168,85,247,0.15)' : 'rgba(255,255,255,0.05)',
                    border: aiProvider === p.key ? '1px solid rgba(168,85,247,0.35)' : '1px solid rgba(255,255,255,0.08)',
                    color: aiProvider === p.key ? '#a855f7' : 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Per-provider fields */}
          {aiProvider === 'local_llama' && (
            <div className="space-y-2">
              <SettingRow label="Endpoint URL" action={
                <input value={aiEndpoint} onChange={e => setAIEndpoint(e.target.value)}
                  className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none w-52 font-mono"
                  style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }} />
              } />
              <SettingRow label="Model name" action={
                <input value={aiLocalModel} onChange={e => setAILocalModel(e.target.value)}
                  className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none w-52 font-mono"
                  style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }} />
              } />
              <SettingRow label="Context window" action={
                <input type="number" value={aiCtxWindow} onChange={e => setAICtxWindow(Number(e.target.value))}
                  className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none w-24"
                  style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }} />
              } />
            </div>
          )}

          {aiProvider === 'openai' && (
            <div className="space-y-2">
              <SettingRow label="API Key" action={
                <div className="flex items-center gap-1">
                  <input type={showKey ? 'text' : 'password'} value={aiApiKey} onChange={e => setAIApiKey(e.target.value)}
                    placeholder="sk-..."
                    className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none w-44 font-mono"
                    style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }} />
                  <button onClick={() => setShowKey(v => !v)} className="p-1 rounded hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
                    {showKey ? <EyeOff size={12} /> : <Eye size={12} />}
                  </button>
                </div>
              } />
              <SettingRow label="Model" action={
                <select value={aiModel} onChange={e => setAIModel(e.target.value)}
                  className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
                  style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }}>
                  {['gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo'].map(m => <option key={m} value={m} style={{ background: '#0b0f15' }}>{m}</option>)}
                </select>
              } />
              <SettingRow label="Organisation ID (optional)" action={
                <input value={aiOrgId} onChange={e => setAIOrgId(e.target.value)}
                  placeholder="org-..."
                  className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none w-40 font-mono"
                  style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }} />
              } />
            </div>
          )}

          {aiProvider === 'anthropic' && (
            <div className="space-y-2">
              <SettingRow label="API Key" action={
                <div className="flex items-center gap-1">
                  <input type={showKey ? 'text' : 'password'} value={aiApiKey} onChange={e => setAIApiKey(e.target.value)}
                    placeholder="sk-ant-..."
                    className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none w-44 font-mono"
                    style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }} />
                  <button onClick={() => setShowKey(v => !v)} className="p-1 rounded hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
                    {showKey ? <EyeOff size={12} /> : <Eye size={12} />}
                  </button>
                </div>
              } />
              <SettingRow label="Model" action={
                <select value={aiModel} onChange={e => setAIModel(e.target.value)}
                  className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
                  style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }}>
                  {['claude-opus-4-6', 'claude-sonnet-4-6', 'claude-haiku-4-5'].map(m => <option key={m} value={m} style={{ background: '#0b0f15' }}>{m}</option>)}
                </select>
              } />
              <p className="text-[10px] px-1" style={{ color: '#a855f7' }}>Recommended for deep research and advanced analysis only</p>
            </div>
          )}

          {aiProvider === 'gemini' && (
            <div className="space-y-2">
              <SettingRow label="API Key" action={
                <div className="flex items-center gap-1">
                  <input type={showKey ? 'text' : 'password'} value={aiApiKey} onChange={e => setAIApiKey(e.target.value)}
                    placeholder="AIza..."
                    className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none w-44 font-mono"
                    style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }} />
                  <button onClick={() => setShowKey(v => !v)} className="p-1 rounded hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
                    {showKey ? <EyeOff size={12} /> : <Eye size={12} />}
                  </button>
                </div>
              } />
              <SettingRow label="Model" action={
                <select value={aiModel} onChange={e => setAIModel(e.target.value)}
                  className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
                  style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }}>
                  {['gemini-1.5-pro', 'gemini-1.5-flash'].map(m => <option key={m} value={m} style={{ background: '#0b0f15' }}>{m}</option>)}
                </select>
              } />
            </div>
          )}

          {aiProvider === 'mistral' && (
            <div className="space-y-2">
              <SettingRow label="API Key" action={
                <div className="flex items-center gap-1">
                  <input type={showKey ? 'text' : 'password'} value={aiApiKey} onChange={e => setAIApiKey(e.target.value)}
                    placeholder="..."
                    className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none w-44 font-mono"
                    style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }} />
                  <button onClick={() => setShowKey(v => !v)} className="p-1 rounded hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
                    {showKey ? <EyeOff size={12} /> : <Eye size={12} />}
                  </button>
                </div>
              } />
              <SettingRow label="Model" action={
                <select value={aiModel} onChange={e => setAIModel(e.target.value)}
                  className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
                  style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }}>
                  {['mistral-large', 'mistral-medium', 'mixtral-8x7b'].map(m => <option key={m} value={m} style={{ background: '#0b0f15' }}>{m}</option>)}
                </select>
              } />
            </div>
          )}

          {/* Common fields */}
          <div className="space-y-2 pt-1 border-t border-white/[0.06]">
            <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Common Settings</p>
            <SettingRow label="Max tokens" action={
              <input type="number" value={aiMaxTokens} onChange={e => setAIMaxTokens(Number(e.target.value))}
                className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none w-24"
                style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }} />
            } />
            <SettingRow
              label={`Temperature: ${aiTemp.toFixed(1)} (${aiTemp <= 0.3 ? 'Precise' : aiTemp <= 0.6 ? 'Balanced' : 'Creative'})`}
              action={
                <input type="range" min="0" max="1" step="0.1"
                  value={aiTemp}
                  onChange={e => setAITemp(parseFloat(e.target.value))}
                  className="w-24 accent-purple-500"
                  style={{ cursor: 'pointer' }} />
              }
            />
            <SettingRow label="AI assist level" action={
              <select value={aiAssistLevel} onChange={e => setAIAssistLevel(e.target.value)}
                className="bg-white/5 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
                style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }}>
                {['Minimal', 'Standard', 'Active'].map(m => <option key={m} value={m} style={{ background: '#0b0f15' }}>{m}</option>)}
              </select>
            } />
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={testAIConnection}
              disabled={aiTestStatus === 'testing'}
              className="px-3 py-1.5 rounded-lg text-[10px] font-semibold hover:opacity-80 transition-opacity disabled:opacity-50"
              style={{ background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.25)', color: '#a855f7', cursor: aiTestStatus === 'testing' ? 'not-allowed' : 'pointer' }}
            >
              {aiTestStatus === 'testing' ? 'Testing...' : 'Test Connection'}
            </button>
            <button
              onClick={saveAIConfig}
              className="px-3 py-1.5 rounded-lg text-[10px] font-semibold hover:opacity-80 transition-opacity"
              style={{ background: 'rgba(168,85,247,0.15)', border: '1px solid rgba(168,85,247,0.35)', color: '#a855f7', cursor: 'pointer' }}
            >
              Save Configuration
            </button>
            {aiTestStatus === 'ok' && (
              <span className="text-[10px] font-semibold flex items-center gap-1" style={{ color: '#22c55e' }}>
                <CheckCircle2 size={11} /> Connection successful — Model responding
              </span>
            )}
          </div>
        </SectionCard>
      )}

      {/* ── BACKUP & RECOVERY ─────────────────── Level A only */}
      {hasRole(role, 'A') && (
        <SectionCard icon={<Database size={14} style={{ color: 'var(--critical)' }} />} title="Backup &amp; Recovery">
          <SettingRow label="Manual Backup" value={backupLoading ? 'Backing up…' : 'Last backup: 2 hours ago'} action={
            <ActionButton label={backupLoading ? 'Backing up…' : 'Backup Now'} variant="accent" onClick={handleBackupNow} />
          } />
          <SettingRow label="Restore Point" value="3 restore points available" action={<ActionButton label="Restore" onClick={() => openModal('restore')} />} />
          <SettingRow label="Export Platform Data" value="Export all data as encrypted archive" action={<ActionButton label="Export" onClick={() => showToast('Export queued. Download will start shortly.')} />} />
        </SectionCard>
      )}

      {/* ── DANGER ZONE ───────────────────────── Level A only */}
      {hasRole(role, 'A') && (
        <div style={{ border: '1px solid rgba(255,43,43,0.2)', borderRadius: 14 }}>
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,43,43,0.15)' }}>
              <AlertTriangle size={14} style={{ color: 'var(--critical)' }} />
            </div>
            <p className="text-xs font-semibold" style={{ color: 'var(--critical)' }}>Danger Zone</p>
          </div>
          <SettingRow
            label="Reset Platform"
            value="Wipe all configuration and return to defaults"
            action={<ActionButton label="Reset Platform" variant="danger" onClick={() => handleDangerZone('reset')} />}
          />
          <SettingRow
            label="Purge All Data"
            value="Permanently delete all logs, alerts, and cases"
            action={<ActionButton label="Purge Data" variant="danger" onClick={() => handleDangerZone('purge')} />}
          />
          {dangerPhase === 1 && (
            <div className="p-3 rounded-lg" style={{ background: 'rgba(255,43,43,0.08)', border: '1px solid rgba(255,43,43,0.2)' }}>
              <p className="text-[11px] mb-2" style={{ color: 'var(--critical)' }}>
                Click the button again to confirm. This action cannot be undone.
              </p>
              <button
                onClick={() => setDangerPhase(0)}
                className="text-[10px] px-2 py-1 rounded hover:bg-white/10"
                style={{ color: 'var(--text-muted)' }}
              >
                Cancel
              </button>
            </div>
          )}
        </GlassCard>
        </div>
      )}

      {/* Key icon hint for security section */}
      {hasRole(role, 'B') && (
        <div className="flex items-center gap-2 px-1">
          <Key size={10} style={{ color: 'var(--text-muted)' }} />
          <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
            Some actions require re-authentication. API tokens expire after 24h.
          </span>
        </div>
      )}

      {/* Notification bell reminder */}
      {hasRole(role, 'C') && (
        <div className="flex items-center gap-2 px-1">
          <Bell size={10} style={{ color: 'var(--text-muted)' }} />
          <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
            Authentication is mock-only — no real tokens are stored.
          </span>
        </div>
      )}

      {/* Watermark */}
      <p className="text-right text-[10px]" style={{ color: 'rgba(255,255,255,0.06)' }}>Abhinav Kadam</p>

      {/* Modals */}
      {activeModal === 'editOrg' && (
        <SimpleModal title="Edit Organisation Configuration" onClose={closeModal}>
          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Organisation Name</label>
              <input
                className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--accent)]/40"
                style={{ color: 'var(--text-primary)' }}
                value={editOrgForm.orgName ?? ''}
                onChange={e => setEditOrgForm(f => ({ ...f, orgName: e.target.value }))}
                placeholder="Organisation name"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Primary Domain</label>
              <input
                className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--accent)]/40"
                style={{ color: 'var(--text-primary)' }}
                value={editOrgForm.primaryDomain ?? ''}
                onChange={e => setEditOrgForm(f => ({ ...f, primaryDomain: e.target.value }))}
                placeholder="yourcompany.com"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Twitter / X Handle</label>
              <input
                className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--accent)]/40"
                style={{ color: 'var(--text-primary)' }}
                value={editOrgForm.socialHandles?.twitter ?? ''}
                onChange={e => setEditOrgForm(f => ({ ...f, socialHandles: { ...f.socialHandles, twitter: e.target.value } }))}
                placeholder="@YourBrand"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>LinkedIn</label>
              <input
                className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--accent)]/40"
                style={{ color: 'var(--text-primary)' }}
                value={editOrgForm.socialHandles?.linkedin ?? ''}
                onChange={e => setEditOrgForm(f => ({ ...f, socialHandles: { ...f.socialHandles, linkedin: e.target.value } }))}
                placeholder="your-company"
              />
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={closeModal} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Cancel</button>
            <button onClick={saveEditOrg} className="flex-1 py-2 rounded-lg text-xs font-semibold" style={{ background: 'rgba(0,229,255,0.15)', color: 'var(--accent)' }}>Save</button>
          </div>
        </SimpleModal>
      )}

      {activeModal === 'name' && (
        <SimpleModal title="Change Display Name" onClose={closeModal}>
          <input className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--accent)]/40" style={{ color: 'var(--text-primary)' }} value={modalInput} onChange={e => setModalInput(e.target.value)} placeholder="New display name" />
          <div className="flex gap-2">
            <button onClick={closeModal} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Cancel</button>
            <button onClick={saveName} disabled={!modalInput.trim()} className="flex-1 py-2 rounded-lg text-xs font-semibold disabled:opacity-40" style={{ background: 'var(--accent)', color: '#fff' }}>Save</button>
          </div>
        </SimpleModal>
      )}
      {activeModal === 'email' && (
        <SimpleModal title="Update Email Address" onClose={closeModal}>
          <input type="email" className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--accent)]/40" style={{ color: 'var(--text-primary)' }} value={modalInput} onChange={e => setModalInput(e.target.value)} placeholder="new@email.com" />
          <div className="flex gap-2">
            <button onClick={closeModal} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Cancel</button>
            <button onClick={saveEmail} disabled={!modalInput.trim()} className="flex-1 py-2 rounded-lg text-xs font-semibold disabled:opacity-40" style={{ background: 'var(--accent)', color: '#fff' }}>Update</button>
          </div>
        </SimpleModal>
      )}
      {activeModal === 'password' && (
        <SimpleModal title="Change Password" onClose={closeModal}>
          <div className="space-y-2">
            <input type="password" className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-xs outline-none" style={{ color: 'var(--text-primary)' }} placeholder="Current password" />
            <input type="password" className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-xs outline-none" style={{ color: 'var(--text-primary)' }} value={modalInput} onChange={e => setModalInput(e.target.value)} placeholder="New password" />
            <input type="password" className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-xs outline-none" style={{ color: 'var(--text-primary)' }} placeholder="Confirm new password" />
          </div>
          <div className="flex gap-2">
            <button onClick={closeModal} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Cancel</button>
            <button onClick={() => { closeModal(); showToast('Password updated successfully.'); }} className="flex-1 py-2 rounded-lg text-xs font-semibold" style={{ background: 'var(--accent)', color: '#fff' }}>Change</button>
          </div>
        </SimpleModal>
      )}
      {/* MFA Modal */}
      {activeModal === 'mfa' && (
        <SimpleModal title="Manage MFA" onClose={closeModal}>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)' }}>
              <div>
                <p className="text-xs font-semibold" style={{ color: '#22c55e' }}>TOTP Authenticator</p>
                <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Google Authenticator / Authy — Active</p>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded font-bold" style={{ background: 'rgba(34,197,94,0.15)', color: '#22c55e' }}>ENABLED</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div>
                <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Backup Codes</p>
                <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>8 codes remaining</p>
              </div>
              <button onClick={() => showToast('Backup codes regenerated.')} className="text-[10px] px-2 py-1 rounded hover:bg-white/10" style={{ color: 'var(--accent)' }}>Regenerate</button>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div>
                <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Hardware Key (YubiKey)</p>
                <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Not registered</p>
              </div>
              <button onClick={() => showToast('Hardware key registration not available in mock mode.')} className="text-[10px] px-2 py-1 rounded hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>Register</button>
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={closeModal} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Close</button>
            <button onClick={() => { closeModal(); showToast('MFA settings saved.'); }} className="flex-1 py-2 rounded-lg text-xs font-semibold" style={{ background: 'rgba(34,197,94,0.15)', color: '#22c55e' }}>Save</button>
          </div>
        </SimpleModal>
      )}

      {/* Sessions Modal */}
      {activeModal === 'sessions' && (
        <SimpleModal title="Active Sessions" onClose={closeModal}>
          <div className="space-y-2">
            {sessions.map(s => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${s.current ? 'rgba(0,191,255,0.2)' : 'rgba(255,255,255,0.07)'}` }}>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>{s.device}</p>
                    {s.current && <span className="text-[9px] px-1.5 rounded font-bold" style={{ background: 'rgba(0,191,255,0.12)', color: 'var(--accent)' }}>This session</span>}
                  </div>
                  <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{s.ip} · {s.location} · {s.lastActive}</p>
                </div>
                {!s.current && (
                  <button onClick={() => { setSessions(prev => prev.filter(x => x.id !== s.id)); showToast('Session revoked.'); }}
                    className="text-[10px] px-2 py-1 rounded hover:opacity-80"
                    style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.2)' }}>
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
          <button onClick={closeModal} className="w-full py-2 rounded-lg text-xs hover:bg-white/10 mt-1" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Close</button>
        </SimpleModal>
      )}

      {/* API Keys Modal */}
      {activeModal === 'apikeys' && (
        <SimpleModal title="API Keys" onClose={closeModal}>
          <div className="space-y-2">
            {apiKeys.map(k => (
              <div key={k.id} className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div>
                  <p className="text-[11px] font-semibold font-mono" style={{ color: 'var(--text-secondary)' }}>{k.name}: ts_****{k.suffix}</p>
                  <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Created {k.created} · Last used {k.lastUsed}</p>
                </div>
                <button onClick={() => { setApiKeys(prev => prev.filter(x => x.id !== k.id)); showToast(`Key "${k.name}" revoked.`); }}
                  className="text-[10px] px-2 py-1 rounded hover:opacity-80"
                  style={{ background: 'rgba(255,43,43,0.1)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.2)' }}>
                  Revoke
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={() => { setApiKeys(prev => [...prev, { id: `k${Date.now()}`, name: 'New API Key', suffix: Math.random().toString(36).slice(-4), created: new Date().toISOString().slice(0,10), lastUsed: 'Never', active: true }]); showToast('New API key generated.'); }}
            className="w-full py-2 rounded-lg text-xs font-semibold mt-1"
            style={{ background: 'rgba(0,191,255,0.1)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
            + Generate New Key
          </button>
          <button onClick={closeModal} className="w-full py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Close</button>
        </SimpleModal>
      )}

      {/* Language Modal */}
      {activeModal === 'language' && (
        <SimpleModal title="Language Settings" onClose={closeModal}>
          <div className="space-y-2">
            {[['en-GB', 'English (UK)'], ['en-US', 'English (US)'], ['fr-FR', 'French'], ['de-DE', 'German'], ['es-ES', 'Spanish']].map(([code, label]) => (
              <label key={code} className="flex items-center gap-3 p-2.5 rounded-lg cursor-pointer hover:bg-white/[0.04]">
                <input type="radio" name="lang" value={code} checked={language === code} onChange={() => setLanguage(code)} className="accent-cyan-400" />
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{label}</span>
              </label>
            ))}
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={closeModal} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Cancel</button>
            <button onClick={() => { closeModal(); showToast(`Language set to ${language}.`); }} className="flex-1 py-2 rounded-lg text-xs font-semibold" style={{ background: 'var(--accent)', color: '#fff' }}>Save</button>
          </div>
        </SimpleModal>
      )}

      {/* Invite Users Modal */}
      {activeModal === 'invite' && (
        <SimpleModal title="Invite User" onClose={closeModal}>
          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Email Address *</label>
              <input type="email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="analyst@company.com"
                className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--accent)]/40"
                style={{ color: 'var(--text-primary)' }} />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Clearance Level</label>
              <select value={inviteClearance} onChange={e => setInviteClearance(e.target.value)}
                className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-xs outline-none"
                style={{ color: 'var(--text-secondary)', colorScheme: 'dark' }}>
                <option value="E" style={{ background: '#0b0f15' }}>Level E — Guest</option>
                <option value="D" style={{ background: '#0b0f15' }}>Level D — Read-Only</option>
                <option value="C" style={{ background: '#0b0f15' }}>Level C — Analyst</option>
                <option value="B" style={{ background: '#0b0f15' }}>Level B — Senior Analyst</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Department</label>
              <input value={inviteDept} onChange={e => setInviteDept(e.target.value)} placeholder="SOC, IT, Compliance…"
                className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--accent)]/40"
                style={{ color: 'var(--text-primary)' }} />
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={closeModal} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Cancel</button>
            <button onClick={() => { if (!inviteEmail.trim()) return; auditService.emit({ actorId: user?.id ?? 'unknown', actorRole: role, action: 'identity.user_invited', targetType: 'user', targetId: inviteEmail, result: 'success' }); setInviteEmail(''); setInviteDept(''); closeModal(); showToast('Invitation sent.'); }}
              disabled={!inviteEmail.trim()}
              className="flex-1 py-2 rounded-lg text-xs font-semibold disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, var(--accent), #a00)', color: '#fff' }}>
              Send Invite
            </button>
          </div>
        </SimpleModal>
      )}

      {/* Bulk Actions Modal */}
      {activeModal === 'bulk' && (
        <SimpleModal title="Bulk User Actions" onClose={closeModal}>
          <div className="space-y-2">
            {[
              { label: 'Suspend all Level E users', action: 'suspend_guest', desc: 'Temporarily revoke guest access' },
              { label: 'Export user roster', action: 'export_users', desc: 'Download CSV of all users and roles' },
              { label: 'Force MFA for all', action: 'enforce_mfa', desc: 'Require MFA on next login for all users' },
              { label: 'Audit all recent logins', action: 'audit_logins', desc: 'Emit audit event for all sessions' },
            ].map(item => (
              <div key={item.action} className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div>
                  <p className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>{item.label}</p>
                  <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{item.desc}</p>
                </div>
                <button onClick={() => { closeModal(); showToast(`${item.label} complete.`); }}
                  className="text-[10px] px-2 py-1 rounded hover:opacity-80 flex-shrink-0"
                  style={{ background: 'rgba(255,255,255,0.07)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.1)' }}>
                  Run
                </button>
              </div>
            ))}
          </div>
          <button onClick={closeModal} className="w-full py-2 rounded-lg text-xs hover:bg-white/10 mt-1" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Close</button>
        </SimpleModal>
      )}

      {/* Alert Thresholds Modal */}
      {activeModal === 'thresholds' && (
        <SimpleModal title="Alert Thresholds" onClose={closeModal}>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-[10px]">
                <span style={{ color: 'var(--text-secondary)' }}>Critical threshold</span>
                <span style={{ color: 'var(--critical)', fontWeight: 700 }}>{criticalThreshold}%</span>
              </div>
              <input type="range" min={50} max={100} value={criticalThreshold} onChange={e => setCriticalThreshold(Number(e.target.value))}
                className="w-full accent-red-500" style={{ cursor: 'pointer' }} />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-[10px]">
                <span style={{ color: 'var(--text-secondary)' }}>High threshold</span>
                <span style={{ color: 'var(--high)', fontWeight: 700 }}>{highThreshold}%</span>
              </div>
              <input type="range" min={50} max={100} value={highThreshold} onChange={e => setHighThreshold(Number(e.target.value))}
                className="w-full accent-orange-500" style={{ cursor: 'pointer' }} />
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={closeModal} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Cancel</button>
            <button onClick={() => { localStorage.setItem('eye_alert_thresholds', JSON.stringify({ critical: criticalThreshold, high: highThreshold })); closeModal(); showToast('Thresholds saved.'); }}
              className="flex-1 py-2 rounded-lg text-xs font-semibold" style={{ background: 'var(--accent)', color: '#fff' }}>
              Save
            </button>
          </div>
        </SimpleModal>
      )}

      {/* Integration Settings Modal */}
      {activeModal === 'integrations' && (
        <SimpleModal title="Integration Settings" onClose={closeModal}>
          <div className="space-y-2">
            {[
              { name: 'SIEM (OpenSearch)', status: 'Connected', host: 'opensearch.internal:9200' },
              { name: 'Perimeter Firewall', status: 'Connected', host: 'fw-01.internal:443' },
              { name: 'MISP Threat Intel', status: 'Connected', host: 'misp.internal/api/v1' },
              { name: 'Slack Notifications', status: 'Disconnected', host: '—' },
            ].map(int => (
              <div key={int.name} className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div>
                  <p className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>{int.name}</p>
                  <p className="text-[10px] font-mono mt-0.5" style={{ color: 'var(--text-muted)' }}>{int.host}</p>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded" style={{
                  background: int.status === 'Connected' ? 'rgba(34,197,94,0.12)' : 'rgba(255,43,43,0.1)',
                  color: int.status === 'Connected' ? '#22c55e' : 'var(--critical)',
                }}>
                  {int.status}
                </span>
              </div>
            ))}
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={closeModal} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Close</button>
            <button onClick={() => { closeModal(); showToast('Integration settings saved.'); }} className="flex-1 py-2 rounded-lg text-xs font-semibold" style={{ background: 'var(--accent)', color: '#fff' }}>Save</button>
          </div>
        </SimpleModal>
      )}

      {/* Retention Policy Modal */}
      {activeModal === 'retention' && (
        <SimpleModal title="Retention Policy" onClose={closeModal}>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-[10px]">
                <span style={{ color: 'var(--text-secondary)' }}>Log retention period</span>
                <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{retentionDays} days</span>
              </div>
              <input type="range" min={30} max={365} step={30} value={retentionDays} onChange={e => setRetentionDays(Number(e.target.value))}
                className="w-full accent-cyan-500" style={{ cursor: 'pointer' }} />
              <div className="flex justify-between text-[9px]" style={{ color: 'var(--text-muted)' }}>
                <span>30 days</span><span>90 days</span><span>180 days</span><span>365 days</span>
              </div>
            </div>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              Logs older than {retentionDays} days will be purged automatically. Ensure this aligns with your compliance requirements.
            </p>
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={closeModal} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Cancel</button>
            <button onClick={() => { localStorage.setItem('ts_log_retention', String(retentionDays)); closeModal(); showToast(`Retention policy set to ${retentionDays} days.`); }}
              className="flex-1 py-2 rounded-lg text-xs font-semibold" style={{ background: 'var(--accent)', color: '#fff' }}>
              Save
            </button>
          </div>
        </SimpleModal>
      )}

      {/* Compliance Mode Modal */}
      {activeModal === 'compliance' && (
        <SimpleModal title="Compliance Mode" onClose={closeModal}>
          <div className="space-y-2">
            {[
              { id: 'gdpr', label: 'GDPR', desc: 'EU General Data Protection Regulation', active: true },
              { id: 'iso27001', label: 'ISO 27001', desc: 'Information security management standard', active: true },
              { id: 'soc2', label: 'SOC 2 Type II', desc: 'Service organisation security criteria', active: false },
              { id: 'pci', label: 'PCI DSS', desc: 'Payment card industry data security standard', active: false },
            ].map(mode => (
              <label key={mode.id} className="flex items-center justify-between p-3 rounded-lg cursor-pointer hover:bg-white/[0.04]" style={{ border: '1px solid rgba(255,255,255,0.07)' }}>
                <div>
                  <p className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>{mode.label}</p>
                  <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{mode.desc}</p>
                </div>
                <input type="checkbox" defaultChecked={mode.active} className="accent-cyan-400 w-4 h-4" />
              </label>
            ))}
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={closeModal} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Cancel</button>
            <button onClick={() => { closeModal(); showToast('Compliance mode updated.'); }} className="flex-1 py-2 rounded-lg text-xs font-semibold" style={{ background: 'var(--accent)', color: '#fff' }}>Save</button>
          </div>
        </SimpleModal>
      )}

      {/* Restore Point Modal */}
      {activeModal === 'restore' && (
        <SimpleModal title="Restore Point" onClose={closeModal}>
          <div className="space-y-2">
            {[
              { id: 'r1', label: 'Restore Point 1', ts: '2026-03-20 02:00 UTC', size: '1.4 GB' },
              { id: 'r2', label: 'Restore Point 2', ts: '2026-03-19 02:00 UTC', size: '1.3 GB' },
              { id: 'r3', label: 'Restore Point 3', ts: '2026-03-18 02:00 UTC', size: '1.3 GB' },
            ].map(r => (
              <div key={r.id} className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div>
                  <p className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>{r.label}</p>
                  <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{r.ts} · {r.size}</p>
                </div>
                <button onClick={() => { closeModal(); showToast(`Restoring from ${r.label}…`); }}
                  className="text-[10px] px-2 py-1 rounded hover:opacity-80"
                  style={{ background: 'rgba(0,191,255,0.1)', color: 'var(--accent)', border: '1px solid rgba(0,191,255,0.2)' }}>
                  Restore
                </button>
              </div>
            ))}
          </div>
          <button onClick={closeModal} className="w-full py-2 rounded-lg text-xs hover:bg-white/10 mt-1" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>Cancel</button>
        </SimpleModal>
      )}

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-6 right-6 flex items-center gap-2 px-4 py-3 rounded-xl"
            style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)', color: '#22C55E', zIndex: Z.TOASTS, backdropFilter: 'blur(12px)' }}
          >
            <CheckCircle2 size={13} /> <span className="text-xs font-semibold">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

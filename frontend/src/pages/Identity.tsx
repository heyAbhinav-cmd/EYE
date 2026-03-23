import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ShieldOff, Lock, Unlock, CheckCircle, XCircle, MessageSquare, UserX, KeyRound, RefreshCw, ChevronDown, Copy, Check, Brain, AlertTriangle } from 'lucide-react';
import { Z } from '@/styles/zindex';
import GlassCard from '@/components/GlassCard';
import DataTable, { type Column } from '@/components/DataTable';
import MockToggle from '@/components/ui/MockToggle';
import GenerateReportButton from '@/components/ui/GenerateReportButton';
import { identityService } from '@/services/identityService';
import { hasMinimumRole, getCurrentUser, getCurrentRole } from '@/services/authService';
import { auditService } from '@/services/auditService';
import { showConfirmDialog } from '@/components/ui/ConfirmDialog';
import { llmService } from '@/services/llmService';
import PromotionTimer from '@/components/PromotionTimer';
import type { UserAccount, IdentityFilters, AccountStatus, UserRole } from '@/types/identity';
import { mockConfig } from '@/utils/mockConfig';

const STATUS_COLOUR: Record<AccountStatus, string> = {
  active:   'var(--low)',
  locked:   'var(--critical)',
  disabled: 'var(--text-muted)',
};

const ROLE_COLOUR: Record<UserRole, string> = {
  A: 'var(--critical)', B: 'var(--high)', C: 'var(--medium)', D: 'var(--low)', E: 'var(--info)',
};

const STATUS_OPTIONS: Array<{ value: AccountStatus | ''; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'active',   label: 'Active' },
  { value: 'locked',   label: 'Locked' },
  { value: 'disabled', label: 'Disabled' },
];

const ROLE_OPTIONS: Array<{ value: UserRole | ''; label: string }> = [
  { value: '', label: 'All roles' },
  { value: 'A', label: 'Level A' }, { value: 'B', label: 'Level B' },
  { value: 'C', label: 'Level C' }, { value: 'D', label: 'Level D' },
  { value: 'E', label: 'Level E' },
];

const CLEARANCE_LEVELS: UserRole[] = ['A', 'B', 'C', 'D', 'E'];

function relTs(iso: string): string {
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000);
  if (h < 1) return '< 1h ago';
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function getLoginId(userId: string): string {
  const num = userId.replace(/\D/g, '').padStart(4, '0');
  return `TS-${num}`;
}

function generateAccessId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = (n: number) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `TS-${seg(4)}-${seg(4)}`;
}

function generateTempPassword(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789!@#$';
  return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return '00:00';
  const totalSecs = Math.ceil(ms / 1000);
  const m = Math.floor(totalSecs / 60).toString().padStart(2, '0');
  const s = (totalSecs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

interface TempClearance {
  level: UserRole;
  prevLevel: UserRole;
  expiresAt: number;
}

// ─── Modal components ──────────────────────────────────────────────────────

function ModalBackdrop({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', zIndex: Z.MODALS }}
      onClick={onClose}
    >
      <div onClick={e => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

function GenerateIdModal({ user, onClose }: { user: UserAccount; onClose: () => void }) {
  const [newId] = useState(generateAccessId);
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(newId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <ModalBackdrop onClose={onClose}>
      <div className="glass-card rounded-xl p-6 w-80 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'rgba(77,166,255,0.15)' }}>
            <KeyRound size={16} style={{ color: 'var(--low)' }} />
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>New Access ID</p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Generated for {user.name}</p>
          </div>
        </div>
        <div className="p-3 rounded-lg flex items-center gap-3" style={{ background: 'rgba(77,166,255,0.08)', border: '1px solid rgba(77,166,255,0.2)' }}>
          <span className="font-mono text-sm font-bold flex-1" style={{ color: 'var(--low)' }}>{newId}</span>
          <button onClick={handleCopy} className="p-1.5 rounded hover:bg-white/10 transition-colors flex-shrink-0" style={{ color: copied ? '#22C55E' : 'var(--text-muted)' }}>
            {copied ? <Check size={13} /> : <Copy size={13} />}
          </button>
        </div>
        <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
          Store this ID securely. It will not be shown again after closing.
        </p>
        <button onClick={onClose} className="w-full py-2 rounded-lg text-xs font-semibold hover:opacity-90 transition-opacity" style={{ background: 'rgba(77,166,255,0.15)', color: 'var(--low)' }}>
          Done
        </button>
      </div>
    </ModalBackdrop>
  );
}

function ResetPasswordModal({ user, onClose }: { user: UserAccount; onClose: () => void }) {
  const [confirmed, setConfirmed] = useState(false);
  const [tempPwd] = useState(generateTempPassword);
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(tempPwd).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <ModalBackdrop onClose={onClose}>
      <div className="glass-card rounded-xl p-6 w-80 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,196,0,0.15)' }}>
            <RefreshCw size={16} style={{ color: 'var(--medium)' }} />
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Reset Password</p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{user.name}</p>
          </div>
        </div>

        {!confirmed ? (
          <>
            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Reset <strong style={{ color: 'var(--text-primary)' }}>{user.name}</strong>'s password to a temporary value?
              They will be required to change it on next login.
            </p>
            <div className="flex gap-2">
              <button onClick={onClose} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>
                Cancel
              </button>
              <button onClick={() => setConfirmed(true)} className="flex-1 py-2 rounded-lg text-xs font-semibold hover:opacity-90" style={{ background: 'rgba(255,196,0,0.15)', color: 'var(--medium)' }}>
                Reset
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="p-3 rounded-lg" style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)' }}>
              <p className="text-[10px] mb-1.5 font-semibold" style={{ color: '#22C55E' }}>Password reset successfully</p>
              <p className="text-[10px] mb-2" style={{ color: 'var(--text-muted)' }}>Temporary password (shown once):</p>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold flex-1" style={{ color: 'var(--text-primary)' }}>{tempPwd}</span>
                <button onClick={handleCopy} className="p-1.5 rounded hover:bg-white/10 transition-colors" style={{ color: copied ? '#22C55E' : 'var(--text-muted)' }}>
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                </button>
              </div>
            </div>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              Send this to the user securely. It expires in 24h.
            </p>
            <button onClick={onClose} className="w-full py-2 rounded-lg text-xs font-semibold hover:opacity-90" style={{ background: 'rgba(34,197,94,0.15)', color: '#22C55E' }}>
              Close
            </button>
          </>
        )}
      </div>
    </ModalBackdrop>
  );
}

function ClearanceModal({
  user,
  currentClearance,
  onConfirm,
  onClose,
}: {
  user: UserAccount;
  currentClearance: UserRole;
  onConfirm: (level: UserRole, type: 'permanent' | 'temporary') => void;
  onClose: () => void;
}) {
  const [selectedLevel, setSelectedLevel] = useState<UserRole>(currentClearance);
  const [accessType, setAccessType] = useState<'permanent' | 'temporary'>('permanent');

  const currentUser = getCurrentUser();
  const currentUserRole: UserRole = (getCurrentRole() as UserRole) ?? 'E';
  // A=highest privilege (0), E=lowest (4)
  const roleRank: Record<UserRole, number> = { A: 0, B: 1, C: 2, D: 3, E: 4 };
  const isSelf = user.id === currentUser?.id;
  const isSelfDemotion = isSelf && roleRank[selectedLevel] > roleRank[currentClearance];
  const isUnauthorisedPromotion = roleRank[selectedLevel] < roleRank[currentUserRole]; // assigning higher than own level
  const isConfirmDisabled = isSelfDemotion || isUnauthorisedPromotion;

  return (
    <ModalBackdrop onClose={onClose}>
      <div className="glass-card rounded-xl p-6 w-80 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,43,43,0.12)' }}>
            <ShieldOff size={16} style={{ color: 'var(--critical)' }} />
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Change Clearance</p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{user.name}</p>
          </div>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>Clearance Level</p>
          <div className="flex gap-1.5">
            {CLEARANCE_LEVELS.map(l => (
              <button
                key={l}
                onClick={() => setSelectedLevel(l)}
                className="flex-1 py-2 rounded-lg text-xs font-bold transition-all"
                style={{
                  background: selectedLevel === l ? `rgba(255,43,43,0.2)` : 'rgba(255,255,255,0.05)',
                  color: selectedLevel === l ? ROLE_COLOUR[l] : 'var(--text-muted)',
                  border: selectedLevel === l ? `1px solid ${ROLE_COLOUR[l]}55` : '1px solid transparent',
                }}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>Access Type</p>
          <div className="flex gap-2">
            {(['permanent', 'temporary'] as const).map(t => (
              <button
                key={t}
                onClick={() => setAccessType(t)}
                className="flex-1 py-2 rounded-lg text-xs font-semibold capitalize transition-all"
                style={{
                  background: accessType === t ? 'rgba(255,43,43,0.15)' : 'rgba(255,255,255,0.05)',
                  color: accessType === t ? 'var(--accent)' : 'var(--text-muted)',
                  border: accessType === t ? '1px solid rgba(255,43,43,0.3)' : '1px solid transparent',
                }}
              >
                {t}
              </button>
            ))}
          </div>
          {accessType === 'temporary' && (
            <p className="text-[10px] mt-1.5" style={{ color: 'var(--text-muted)' }}>
              Temporary access expires in <strong style={{ color: 'var(--medium)' }}>30 minutes</strong>.
            </p>
          )}
        </div>

        {isUnauthorisedPromotion && (
          <div className="p-2 rounded text-[10px]" style={{ background: 'rgba(255,43,43,0.12)', border: '1px solid rgba(255,43,43,0.3)', color: 'var(--critical)' }}>
            Authorisation denied — you cannot assign clearance higher than your own level.
          </div>
        )}
        {isSelfDemotion && (
          <div className="p-2 rounded text-[10px]" style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.3)', color: '#fbbf24' }}>
            Warning — you are demoting your own clearance. You will lose access to Level {currentClearance} features immediately.
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>
            Cancel
          </button>
          <button
            onClick={() => !isConfirmDisabled && onConfirm(selectedLevel, accessType)}
            disabled={isConfirmDisabled}
            className="flex-1 py-2 rounded-lg text-xs font-semibold"
            style={{ background: isConfirmDisabled ? 'rgba(255,255,255,0.06)' : 'rgba(255,43,43,0.2)', color: isConfirmDisabled ? 'var(--text-muted)' : 'var(--critical)', cursor: isConfirmDisabled ? 'not-allowed' : 'pointer', opacity: isConfirmDisabled ? 0.6 : 1 }}
          >
            Confirm
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}

function MessageModal({ user, onClose }: { user: UserAccount; onClose: () => void }) {
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState(false);
  const loginId = getLoginId(user.id);

  return (
    <ModalBackdrop onClose={onClose}>
      <div className="glass-card rounded-xl p-6 w-96 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'rgba(41,121,255,0.15)' }}>
            <MessageSquare size={16} style={{ color: '#2979FF' }} />
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Message User</p>
            <p className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>{loginId} · {user.name}</p>
          </div>
          <button onClick={onClose} className="ml-auto p-1 rounded hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
            <X size={14} />
          </button>
        </div>

        {!sent ? (
          <>
            <textarea
              value={msg}
              onChange={e => setMsg(e.target.value)}
              placeholder={`Send a secure message to ${user.name} (${loginId})…`}
              rows={4}
              className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2.5 text-xs outline-none resize-none focus:border-[var(--accent)]/40 transition-colors"
              style={{ color: 'var(--text-primary)' }}
            />
            <div className="flex gap-2">
              <button onClick={onClose} className="flex-1 py-2 rounded-lg text-xs hover:bg-white/10" style={{ color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>
                Cancel
              </button>
              <button
                disabled={!msg.trim()}
                onClick={() => setSent(true)}
                className="flex-1 py-2 rounded-lg text-xs font-semibold hover:opacity-90 disabled:opacity-40"
                style={{ background: 'rgba(41,121,255,0.2)', color: '#2979FF' }}
              >
                Send Message
              </button>
            </div>
          </>
        ) : (
          <div className="py-4 text-center space-y-2">
            <CheckCircle size={28} className="mx-auto" style={{ color: '#22C55E' }} />
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Message Sent</p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Delivered to {user.name} ({loginId}) in Teams</p>
            <button onClick={onClose} className="mt-2 px-4 py-2 rounded-lg text-xs font-semibold hover:opacity-90" style={{ background: 'rgba(34,197,94,0.15)', color: '#22C55E' }}>
              Close
            </button>
          </div>
        )}
      </div>
    </ModalBackdrop>
  );
}

// ─── Create User Modal ─────────────────────────────────────────────────────

interface NewUserForm {
  fullName: string;
  email: string;
  role: string;
  accessLevel: UserRole;
  mfaEnabled: boolean;
  temporaryCredentials: boolean;
}

function CreateUserModal({ onClose, onCreated }: { onClose: () => void; onCreated: (name: string) => void }) {
  const [form, setForm] = useState<NewUserForm>({
    fullName: '',
    email: '',
    role: 'Analyst',
    accessLevel: 'C',
    mfaEnabled: true,
    temporaryCredentials: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [newId] = useState(() => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const seg = (n: number) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    return `TS-${seg(4)}-${seg(4)}`;
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  function handleSubmit() {
    if (!form.fullName.trim() || !form.email.trim()) return;
    const actor = getCurrentUser();
    auditService.emit({
      actorId: actor?.id ?? 'unknown',
      actorRole: getCurrentRole() ?? 'C',
      action: 'identity.user_created',
      targetType: 'user',
      targetId: form.email,
      result: 'success',
      metadata: { name: form.fullName, role: form.role, accessLevel: form.accessLevel, mfa: form.mfaEnabled },
    });
    setSubmitted(true);
    onCreated(form.fullName);
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 8,
    padding: '8px 12px',
    fontSize: 12,
    color: 'var(--text-primary)',
    outline: 'none',
  };

  const labelStyle: React.CSSProperties = {
    fontSize: 10,
    fontWeight: 600,
    letterSpacing: '0.06em',
    textTransform: 'uppercase' as const,
    color: 'var(--text-muted)',
    marginBottom: 6,
    display: 'block',
  };

  return (
    <ModalBackdrop onClose={onClose}>
      <div className="glass-card rounded-xl p-6 space-y-4" style={{ width: 420, border: '1px solid rgba(100,180,255,0.15)', maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Create New User</p>
            <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Provision SOC analyst access</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
            <X size={14} />
          </button>
        </div>

        {!submitted ? (
          <>
            {/* Full Name */}
            <div>
              <label style={labelStyle}>Full Name</label>
              <input
                type="text"
                placeholder="e.g. Jane Smith"
                value={form.fullName}
                onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
                style={inputStyle}
              />
            </div>

            {/* Email */}
            <div>
              <label style={labelStyle}>Email</label>
              <input
                type="email"
                placeholder="analyst@threatsaga.io"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                style={inputStyle}
              />
            </div>

            {/* Role */}
            <div>
              <label style={labelStyle}>Role</label>
              <select
                value={form.role}
                onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                {['Analyst', 'Senior Analyst', 'SOC Lead', 'Admin'].map(r => (
                  <option key={r} value={r} style={{ background: '#0b0f15' }}>{r}</option>
                ))}
              </select>
            </div>

            {/* Access Level */}
            <div>
              <label style={labelStyle}>Access Level (Clearance)</label>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['A', 'B', 'C', 'D', 'E'] as UserRole[]).map(l => (
                  <button
                    key={l}
                    onClick={() => setForm(f => ({ ...f, accessLevel: l }))}
                    style={{
                      flex: 1,
                      padding: '8px 4px',
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: form.accessLevel === l ? 'rgba(0,229,255,0.15)' : 'rgba(255,255,255,0.05)',
                      color: form.accessLevel === l ? '#00E5FF' : 'var(--text-muted)',
                      border: form.accessLevel === l ? '1px solid rgba(0,229,255,0.3)' : '1px solid transparent',
                    }}
                  >
                    {l}
                  </button>
                ))}
              </div>
              {(form.accessLevel === 'A' || form.accessLevel === 'B') && (
                <p style={{ fontSize: 10, color: '#fbbf24', marginTop: 6 }}>
                  Warning: Level {form.accessLevel} has a hard cap of 2 users. Verify quota before provisioning.
                </p>
              )}
            </div>

            {/* MFA Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>MFA Required</p>
                <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>Enforce two-factor authentication</p>
              </div>
              <button
                onClick={() => setForm(f => ({ ...f, mfaEnabled: !f.mfaEnabled }))}
                style={{
                  width: 40, height: 22, borderRadius: 11,
                  background: form.mfaEnabled ? '#00E5FF' : 'rgba(255,255,255,0.12)',
                  border: 'none', cursor: 'pointer', position: 'relative', transition: 'background 0.2s',
                }}
              >
                <span style={{
                  position: 'absolute', top: 3,
                  left: form.mfaEnabled ? 20 : 3,
                  width: 16, height: 16, borderRadius: '50%',
                  background: '#fff', transition: 'left 0.2s',
                }} />
              </button>
            </div>

            {/* Temporary Credentials Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Temporary Credentials</p>
                <p style={{ fontSize: 10, color: form.temporaryCredentials ? '#fbbf24' : 'var(--text-muted)' }}>
                  {form.temporaryCredentials ? 'Credentials expire in 24 hours' : 'Permanent credentials'}
                </p>
              </div>
              <button
                onClick={() => setForm(f => ({ ...f, temporaryCredentials: !f.temporaryCredentials }))}
                style={{
                  width: 40, height: 22, borderRadius: 11,
                  background: form.temporaryCredentials ? '#fbbf24' : 'rgba(255,255,255,0.12)',
                  border: 'none', cursor: 'pointer', position: 'relative', transition: 'background 0.2s',
                }}
              >
                <span style={{
                  position: 'absolute', top: 3,
                  left: form.temporaryCredentials ? 20 : 3,
                  width: 16, height: 16, borderRadius: '50%',
                  background: '#fff', transition: 'left 0.2s',
                }} />
              </button>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
              <button onClick={onClose} style={{
                flex: 1, padding: '8px', borderRadius: 8, fontSize: 12,
                color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)',
                background: 'transparent', cursor: 'pointer',
              }}>Cancel</button>
              <button
                onClick={handleSubmit}
                disabled={!form.fullName.trim() || !form.email.trim()}
                style={{
                  flex: 1, padding: '8px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                  background: 'linear-gradient(135deg, #1b3cff, #00E5FF)',
                  color: '#fff', border: 'none', cursor: 'pointer', opacity: (!form.fullName.trim() || !form.email.trim()) ? 0.4 : 1,
                }}
              >
                Create User
              </button>
            </div>
          </>
        ) : (
          <div style={{ textAlign: 'center', padding: '24px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(34,197,94,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle size={24} style={{ color: '#22C55E' }} />
            </div>
            <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>User Created</p>
            <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {form.fullName} has been provisioned with Access ID:
            </p>
            <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 13, fontWeight: 700, color: '#00E5FF' }}>{newId}</p>
            {form.temporaryCredentials && (
              <p style={{ fontSize: 10, color: '#fbbf24' }}>Credentials expire in 24 hours.</p>
            )}
            <button onClick={onClose} style={{
              padding: '8px 24px', borderRadius: 8, fontSize: 12, fontWeight: 600,
              background: 'rgba(34,197,94,0.15)', color: '#22C55E', border: 'none', cursor: 'pointer',
            }}>Done</button>
          </div>
        )}
      </div>
    </ModalBackdrop>
  );
}

// ─── Management Action Panel ───────────────────────────────────────────────

interface ManagementPanelProps {
  user: UserAccount;
  terminated: boolean;
  tempClearance: TempClearance | null;
  countdown: number;
  onTerminate: () => void;
  onRestore: () => void;
  onGenerateId: () => void;
  onResetPassword: () => void;
  onChangeClearance: () => void;
  onReissue: () => void;
  onMessage: () => void;
  onClose: () => void;
}

function ManagementPanel({
  user, terminated, tempClearance, countdown,
  onTerminate, onRestore, onGenerateId, onResetPassword, onChangeClearance, onReissue, onMessage, onClose,
}: ManagementPanelProps) {
  const loginId = getLoginId(user.id);
  const effectiveRole = tempClearance ? tempClearance.level : user.role;
  const navigate = useNavigate();

  const [aiAnomaly, setAiAnomaly] = useState<string | null>(null);
  const [aiAnomalyLoading, setAiAnomalyLoading] = useState(false);

  const isHighRisk = user.status === 'locked' || terminated;

  async function generateAnomalyAnalysis() {
    if (!mockConfig.isEnabled('identity') && !llmService.canGenerateLive()) {
      setAiAnomaly('No live AI context available.');
      return;
    }
    setAiAnomalyLoading(true);
    try {
      const prompt = `Analyse login behaviour for user ${user.name} (Level ${effectiveRole}, dept: ${user.department}). Status: ${terminated ? 'terminated' : user.status}. Last login: ${relTs(user.lastLogin)}. Identify: login pattern, geo anomaly, off-hours access, risk score.`;
      const result = await llmService.generate(prompt, 'You are an Identity & Access Management AI. Provide a concise anomaly analysis with: Login Pattern, Geo Anomaly, Off-Hours Access, and Risk Score (0-100).', 'identity');
      setAiAnomaly(result);
    } catch {
      setAiAnomaly('No live AI context available.');
    } finally {
      setAiAnomalyLoading(false);
    }
  }

  function handleMessage() {
    navigate(`/collaboration?dm=${user.id}`);
    onMessage();
  }

  return (
    <div className="w-80 flex-shrink-0">
      <GlassCard className="p-5 h-full overflow-y-auto flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-semibold" style={{ color: terminated ? 'var(--critical)' : 'var(--text-primary)' }}>
              {user.name}
              {terminated && <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,43,43,0.15)', color: 'var(--critical)' }}>TERMINATED</span>}
            </p>
            <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{user.email}</p>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
            <X size={14} />
          </button>
        </div>

        {/* Identity info */}
        <div className="space-y-1.5 py-2 border-y border-white/[0.06]">
          {[
            { label: 'Login ID', value: loginId },
            { label: 'Role', value: `Level ${effectiveRole} ${tempClearance ? '(Temp)' : ''}` },
            { label: 'Department', value: user.department },
            { label: 'Last Login', value: relTs(user.lastLogin) },
          ].map(row => (
            <div key={row.label} className="flex justify-between">
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{row.label}</span>
              <span className="text-[10px] font-semibold font-mono" style={{ color: 'var(--text-secondary)' }}>{row.value}</span>
            </div>
          ))}
        </div>

        {/* AI Login Anomaly Detection */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Brain size={11} style={{ color: '#a855f7' }} />
              <span className="text-[9px] uppercase tracking-widest font-semibold" style={{ color: 'var(--text-muted)' }}>AI Login Anomaly</span>
            </div>
            <button
              onClick={generateAnomalyAnalysis}
              disabled={aiAnomalyLoading}
              className="text-[9px] px-2 py-0.5 rounded font-semibold disabled:opacity-50"
              style={{ background: 'rgba(168,85,247,0.15)', color: '#a855f7' }}
            >
              {aiAnomalyLoading ? 'Analysing…' : aiAnomaly ? 'Regenerate' : 'Analyse'}
            </button>
          </div>

          {aiAnomalyLoading && (
            <div className="space-y-1.5 p-3 rounded-lg" style={{ background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.15)' }}>
              {[80, 60, 90, 50].map((w, i) => (
                <div key={i} className="h-2.5 rounded animate-pulse" style={{ width: `${w}%`, background: 'rgba(168,85,247,0.2)' }} />
              ))}
            </div>
          )}

          {!aiAnomalyLoading && aiAnomaly && (
            <div className="p-3 rounded-lg space-y-2" style={{ background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.15)' }}>
              <p className="text-[10px] leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>{aiAnomaly}</p>
              {isHighRisk && (
                <div className="flex items-center gap-1.5 pt-1 border-t border-white/[0.06]">
                  <AlertTriangle size={10} style={{ color: 'var(--critical)' }} />
                  <span className="text-[10px] font-bold" style={{ color: 'var(--critical)' }}>Risk Score: 85/100 — HIGH</span>
                </div>
              )}
            </div>
          )}

          {!aiAnomalyLoading && !aiAnomaly && (
            <div className="p-2.5 rounded-lg text-center" style={{ background: 'rgba(168,85,247,0.04)', border: '1px dashed rgba(168,85,247,0.2)' }}>
              <p className="text-[9px]" style={{ color: 'var(--text-muted)' }}>Click Analyse to detect login anomalies</p>
            </div>
          )}
        </div>

        {/* Temporary clearance countdown — PromotionTimer handles live countdown + expiry */}
        {tempClearance && countdown > 0 && (
          <PromotionTimer
            userId={user.id}
            originalLevel={tempClearance.prevLevel}
            promotedLevel={tempClearance.level}
            expiresAt={new Date(tempClearance.expiresAt)}
          />
        )}

        {/* Expired temp clearance */}
        {tempClearance && countdown <= 0 && (
          <div className="p-3 rounded-lg" style={{ background: 'rgba(255,43,43,0.08)', border: '1px solid rgba(255,43,43,0.2)' }}>
            <p className="text-[10px] font-semibold mb-2" style={{ color: 'var(--critical)' }}>
              Temporary access expired — reverted to Level {tempClearance.prevLevel}
            </p>
            <button
              onClick={onReissue}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold hover:opacity-80"
              style={{ background: 'rgba(255,43,43,0.15)', color: 'var(--critical)' }}
            >
              <RefreshCw size={10} /> Reissue Temporary Access
            </button>
          </div>
        )}

        {/* Action buttons */}
        {!terminated && (
          <div className="space-y-2">
            <p className="text-[9px] uppercase tracking-widest font-semibold" style={{ color: 'var(--text-muted)' }}>Management Actions</p>

            <button
              onClick={handleMessage}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs hover:bg-white/[0.06] transition-colors text-left"
              style={{ border: '1px solid rgba(255,255,255,0.07)', color: 'var(--text-secondary)' }}
            >
              <MessageSquare size={13} style={{ color: '#2979FF' }} />
              <span>Message via Teams</span>
              <span className="ml-auto text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>{loginId}</span>
            </button>

            <button
              onClick={onChangeClearance}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs hover:bg-white/[0.06] transition-colors text-left"
              style={{ border: '1px solid rgba(255,255,255,0.07)', color: 'var(--text-secondary)' }}
            >
              <ChevronDown size={13} style={{ color: 'var(--medium)' }} />
              <span>Change Clearance Level</span>
              <span className="ml-auto text-[10px] font-bold px-1.5 rounded" style={{ background: 'rgba(255,43,43,0.1)', color: ROLE_COLOUR[effectiveRole] }}>
                {effectiveRole}
              </span>
            </button>

            <button
              onClick={onGenerateId}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs hover:bg-white/[0.06] transition-colors text-left"
              style={{ border: '1px solid rgba(255,255,255,0.07)', color: 'var(--text-secondary)' }}
            >
              <KeyRound size={13} style={{ color: 'var(--low)' }} />
              <span>Generate New Access ID</span>
            </button>

            <button
              onClick={onResetPassword}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs hover:bg-white/[0.06] transition-colors text-left"
              style={{ border: '1px solid rgba(255,255,255,0.07)', color: 'var(--text-secondary)' }}
            >
              <RefreshCw size={13} style={{ color: 'var(--medium)' }} />
              <span>Reset to Default Password</span>
            </button>

            <button
              onClick={onTerminate}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs hover:opacity-90 transition-colors text-left"
              style={{ background: 'rgba(255,43,43,0.08)', border: '1px solid rgba(255,43,43,0.2)', color: 'var(--critical)' }}
            >
              <UserX size={13} />
              <span>Terminate Access</span>
            </button>
          </div>
        )}

        {terminated && (
          <div className="p-3 rounded-lg space-y-2" style={{ background: 'rgba(255,43,43,0.06)', border: '1px solid rgba(255,43,43,0.15)' }}>
            <p className="text-[11px] font-semibold" style={{ color: 'var(--critical)' }}>Access Terminated</p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              All sessions have been revoked.
            </p>
            {hasMinimumRole('A') && (
              <button
                onClick={onRestore}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-semibold hover:opacity-90 transition-opacity"
                style={{ background: 'rgba(77,166,255,0.15)', color: 'var(--low)', border: '1px solid rgba(77,166,255,0.25)' }}
              >
                <Unlock size={11} /> Restore Access
              </button>
            )}
          </div>
        )}
      </GlassCard>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────

export default function Identity() {
  if (!hasMinimumRole('B')) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <ShieldOff size={36} style={{ color: 'var(--critical)' }} />
        <div className="text-center">
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Access Denied</p>
          <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>Identity & Access requires Level B+ (Senior Analyst).</p>
        </div>
      </div>
    );
  }

  const canLock = hasMinimumRole('A') && !hasMinimumRole('B') === false && hasMinimumRole('A');

  const [filters, setFilters] = useState<IdentityFilters>({ q: '', status: '', role: '', page: 1, pageSize: 10 });
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserAccount | null>(null);

  // Management state — seed from pre-existing locked accounts so they show the Access Terminated panel
  const [terminatedIds, setTerminatedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    function loadUsers() {
      identityService.list({ pageSize: 100 }).then(res => {
        const data = res.data || [];
        setUsers(data);
        setTerminatedIds(new Set(data.filter(u => u.status === 'locked').map(u => u.id)));
      }).catch(() => {});
    }
    loadUsers();
    const handler = () => { loadUsers(); };
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, []);
  const [tempClearances, setTempClearances] = useState<Record<string, TempClearance>>({});
  const [countdowns, setCountdowns] = useState<Record<string, number>>({});

  // Modal state
  const [modal, setModal] = useState<'generateId' | 'resetPassword' | 'clearance' | 'message' | 'createUser' | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdowns(prev => {
        const next = { ...prev };
        let changed = false;
        Object.keys(next).forEach(id => {
          const remaining = (tempClearances[id]?.expiresAt ?? 0) - Date.now();
          if (next[id] !== remaining) { next[id] = remaining; changed = true; }
        });
        return changed ? next : prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [tempClearances]);

  function setFilter<K extends keyof IdentityFilters>(key: K, val: IdentityFilters[K]) {
    setFilters(prev => ({ ...prev, [key]: val, page: key === 'page' ? (val as number) : 1 }));
  }

  async function handleToggleLock(id: string) {
    const res = await identityService.toggleLock(id);
    if (res.ok) setUsers(prev => prev.map(u => u.id === id ? { ...u, status: res.newStatus! } : u));
  }

  async function handleTerminate(id: string) {
    const target = users.find(u => u.id === id);
    if (!target) return;

    const confirmed = await showConfirmDialog({
      title: 'Terminate Access',
      message: `Immediately lock out ${target.name}. All active sessions will be invalidated.`,
      confirmLabel: 'Terminate',
      variant: 'destructive',
    });
    if (!confirmed) { setModal(null); return; }

    await identityService.lockUser(id);
    setTerminatedIds(prev => new Set([...prev, id]));
    setUsers(prev => prev.map(u => u.id === id ? { ...u, status: 'locked' as AccountStatus } : u));
    setModal(null);

    auditService.emit({
      action: 'identity.access_terminated',
      targetId: id,
      targetType: 'user',
      actorId: getCurrentUser()?.id ?? 'unknown',
      actorRole: getCurrentRole() ?? 'A',
      result: 'success',
      metadata: { targetName: target.name },
    });

    setToast(`Access terminated for ${target.name}. Audit log updated.`);
    setTimeout(() => setToast(null), 4000);
  }

  async function handleRestoreAccess(id: string) {
    const target = users.find(u => u.id === id);
    if (!target) return;

    const confirmed = await showConfirmDialog({
      title: 'Restore Access',
      message: `Restore access for ${target.name}?`,
      confirmLabel: 'Restore',
      variant: 'warning',
    });
    if (!confirmed) return;

    await identityService.unlockUser(id);
    setTerminatedIds(prev => { const next = new Set(prev); next.delete(id); return next; });
    setUsers(prev => prev.map(u => u.id === id ? { ...u, status: 'active' as AccountStatus } : u));

    auditService.emit({
      action: 'identity.access_restored',
      targetId: id,
      targetType: 'user',
      actorId: getCurrentUser()?.id ?? 'unknown',
      actorRole: getCurrentRole() ?? 'A',
      result: 'success',
      metadata: { targetName: target.name },
    });

    setToast(`Access restored for ${target.name}. Audit log updated.`);
    setTimeout(() => setToast(null), 4000);
  }

  function handleChangeClearance(userId: string, level: UserRole, type: 'permanent' | 'temporary') {
    const actor = getCurrentUser();
    const actorRole = getCurrentRole();
    if (type === 'permanent') {
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: level } : u));
      setTempClearances(prev => { const next = { ...prev }; delete next[userId]; return next; });
      setCountdowns(prev => { const next = { ...prev }; delete next[userId]; return next; });
      auditService.emit({
        action: 'identity.clearance_changed',
        targetId: userId,
        targetType: 'user',
        actorId: actor?.id ?? 'unknown',
        actorRole: actorRole ?? 'A',
        result: 'success',
        metadata: { newLevel: level, type: 'permanent' },
      });
    } else {
      const prevLevel = users.find(u => u.id === userId)?.role ?? 'E';
      const expiresAt = Date.now() + 30 * 60 * 1000; // 30 minutes
      setTempClearances(prev => ({ ...prev, [userId]: { level, prevLevel, expiresAt } }));
      setCountdowns(prev => ({ ...prev, [userId]: 30 * 60 * 1000 }));
      auditService.emit({
        action: 'identity.temp_promotion_started',
        targetId: userId,
        targetType: 'user',
        actorId: actor?.id ?? 'unknown',
        actorRole: actorRole ?? 'A',
        result: 'success',
        metadata: {
          detail: `Elevated from Level ${prevLevel} to Level ${level} for 30 minutes`,
          originalLevel: prevLevel,
          promotedLevel: level,
        },
      });
    }
    setModal(null);
  }

  function handleReissue(userId: string) {
    const tc = tempClearances[userId];
    if (!tc) return;
    const expiresAt = Date.now() + 30 * 60 * 1000;
    setTempClearances(prev => ({ ...prev, [userId]: { ...tc, expiresAt } }));
    setCountdowns(prev => ({ ...prev, [userId]: 30 * 60 * 1000 }));
  }

  // Filter locally
  const filtered = (() => {
    let data = [...users];
    if (filters.status) data = data.filter(u => u.status === filters.status);
    if (filters.role)   data = data.filter(u => u.role   === filters.role);
    if (filters.q) {
      const lq = filters.q.toLowerCase();
      data = data.filter(u =>
        u.name.toLowerCase().includes(lq)       ||
        u.email.toLowerCase().includes(lq)      ||
        u.department.toLowerCase().includes(lq),
      );
    }
    return data;
  })();

  const hasFilters = !!(filters.status || filters.role || filters.q);
  const totalActive  = users.filter(u => u.status === 'active').length;
  const totalLocked  = users.filter(u => u.status === 'locked').length;
  const totalMfa     = users.filter(u => u.mfaEnabled).length;

  const COLUMNS: Column<UserAccount>[] = [
    {
      key: 'name', header: 'Name',
      render: row => {
        const terminated = terminatedIds.has(row.id);
        const tc = tempClearances[row.id];
        return (
          <div>
            <span className="text-xs font-medium" style={{ color: terminated ? 'var(--critical)' : 'var(--text-primary)', opacity: terminated ? 0.6 : 1 }}>
              {row.name}
            </span>
            {terminated && <span className="ml-2 text-[9px] font-bold px-1 rounded" style={{ background: 'rgba(255,43,43,0.15)', color: 'var(--critical)' }}>TERM</span>}
            {tc && countdowns[row.id] > 0 && (
              <span className="ml-2 text-[9px] font-bold font-mono" style={{ color: 'var(--medium)' }}>
                {formatCountdown(countdowns[row.id])}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'email', header: 'Email',
      render: row => <span className="text-[10px]" style={{ color: 'var(--text-muted)', opacity: terminatedIds.has(row.id) ? 0.5 : 1 }}>{row.email}</span>,
    },
    {
      key: 'role', header: 'Role', width: '60px',
      render: row => {
        const effectiveRole = tempClearances[row.id]?.level ?? row.role;
        return (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,43,43,0.1)', color: ROLE_COLOUR[effectiveRole] }}>
            {effectiveRole}
          </span>
        );
      },
    },
    {
      key: 'department', header: 'Dept', width: '110px',
      render: row => <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{row.department}</span>,
    },
    {
      key: 'status', header: 'Status', width: '90px',
      render: row => {
        const isTerminated = terminatedIds.has(row.id);
        const isLocked = row.status === 'locked' || isTerminated;
        if (isTerminated) {
          return (
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded"
              style={{ background: 'rgba(239,68,68,0.15)', color: 'var(--critical)' }}
            >
              LOCKED
            </span>
          );
        }
        if (isLocked) {
          return (
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded"
              style={{ background: 'rgba(239,68,68,0.15)', color: 'var(--critical)' }}
            >
              LOCKED
            </span>
          );
        }
        return (
          <span className="text-[10px] font-semibold" style={{ color: STATUS_COLOUR[row.status] }}>
            {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
          </span>
        );
      },
    },
    {
      key: 'mfaEnabled', header: 'MFA', width: '50px',
      render: row => row.mfaEnabled
        ? <CheckCircle size={13} style={{ color: 'var(--low)' }} />
        : <XCircle    size={13} style={{ color: 'var(--text-muted)' }} />,
    },
    {
      key: 'lastLogin', header: 'Last Login', width: '80px',
      render: row => <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{relTs(row.lastLogin)}</span>,
    },
    ...(canLock ? [{
      key: 'lock-action', header: '', width: '90px',
      render: (row: UserAccount) => row.id === 'user-001' ? null : (
        <button
          aria-label={`${row.status === 'locked' ? 'Unlock' : 'Lock'} ${row.name}`}
          onClick={e => { e.stopPropagation(); handleToggleLock(row.id); }}
          className="flex items-center gap-1 text-[9px] font-semibold px-2 py-0.5 rounded hover:opacity-80"
          style={{
            background: row.status === 'locked' ? 'rgba(77,166,255,0.15)' : 'rgba(255,43,43,0.12)',
            color: row.status === 'locked' ? 'var(--low)' : 'var(--critical)',
          }}
        >
          {row.status === 'locked'
            ? <><Unlock size={10} /> Unlock</>
            : <><Lock   size={10} /> Lock</>
          }
        </button>
      ),
    }] : []),
  ];

  return (
    <div className="flex h-full gap-4" style={{ minHeight: 0 }}>
      <div className="flex-1 flex flex-col gap-4 min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Identity & Access</h1>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {filtered.length} user{filtered.length !== 1 ? 's' : ''}{hasFilters && ' (filtered)'}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <GenerateReportButton pageTitle="Identity & Access" />
            <MockToggle page="identity" />
            <button
              onClick={() => setModal('createUser')}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '7px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                background: 'rgba(0,229,255,0.12)',
                color: '#00E5FF',
                border: '1px solid rgba(0,229,255,0.25)',
                cursor: 'pointer',
                transition: 'background 0.15s',
              }}
            >
              + Create User
            </button>
            <div className="flex gap-4">
              {[
                ['Total',   users.length,  'var(--text-primary)'],
                ['Active',  totalActive,   'var(--low)'],
                ['Locked',  totalLocked,   'var(--critical)'],
                ['MFA On',  totalMfa,      'var(--medium)'],
              ].map(([label, n, colour]) => (
                <div key={label as string} className="text-center">
                  <p className="text-lg font-bold tabular-nums" style={{ color: colour as string }}>{n as number}</p>
                  <p className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Filters */}
        <GlassCard className="p-3 flex flex-wrap items-center gap-2 flex-shrink-0">
          <div className="relative flex-1 min-w-40">
            <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
            <input type="text" placeholder="Search name, email, dept…" value={filters.q ?? ''}
              onChange={e => setFilter('q', e.target.value)}
              className="w-full bg-white/5 border border-white/[0.06] rounded-lg pl-7 pr-3 py-1.5 text-xs outline-none"
              style={{ color: 'var(--text-primary)' }} />
          </div>
          <select value={filters.role ?? ''} onChange={e => setFilter('role', e.target.value as UserRole | '')}
            className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none" style={{ color: 'var(--text-secondary)' }}>
            {ROLE_OPTIONS.map(o => <option key={o.value} value={o.value} style={{ background: '#0b0f15' }}>{o.label}</option>)}
          </select>
          <select value={filters.status ?? ''} onChange={e => setFilter('status', e.target.value as AccountStatus | '')}
            className="bg-white/5 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-[10px] outline-none" style={{ color: 'var(--text-secondary)' }}>
            {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value} style={{ background: '#0b0f15' }}>{o.label}</option>)}
          </select>
          {hasFilters && (
            <button onClick={() => setFilters(prev => ({ ...prev, q: '', status: '', role: '', page: 1 }))}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] hover:bg-white/10" style={{ color: 'var(--text-muted)' }}>
              <X size={10} /> Clear
            </button>
          )}
        </GlassCard>

        {/* Table */}
        <GlassCard className="flex-1 flex flex-col overflow-hidden">
          <DataTable
            columns={COLUMNS} rows={filtered} getRowKey={u => u.id}
            onRowClick={u => setSelectedUser(u)}
            selectedKey={selectedUser?.id}
            emptyMessage="No users match the current filters."
          />
        </GlassCard>
      </div>

      {/* Management Panel */}
      {selectedUser && (
        <ManagementPanel
          user={selectedUser}
          terminated={terminatedIds.has(selectedUser.id)}
          tempClearance={tempClearances[selectedUser.id] ?? null}
          countdown={countdowns[selectedUser.id] ?? 0}
          onTerminate={() => handleTerminate(selectedUser.id)}
          onRestore={() => handleRestoreAccess(selectedUser.id)}
          onGenerateId={() => setModal('generateId')}
          onResetPassword={() => setModal('resetPassword')}
          onChangeClearance={() => setModal('clearance')}
          onReissue={() => handleReissue(selectedUser.id)}
          onMessage={() => setModal('message')}
          onClose={() => setSelectedUser(null)}
        />
      )}

      {/* Modals */}
      {/* 'terminate' modal replaced by showConfirmDialog — handled in handleTerminate() */}
      {modal === 'generateId' && selectedUser && (
        <GenerateIdModal user={selectedUser} onClose={() => setModal(null)} />
      )}
      {modal === 'resetPassword' && selectedUser && (
        <ResetPasswordModal user={selectedUser} onClose={() => setModal(null)} />
      )}
      {modal === 'clearance' && selectedUser && (
        <ClearanceModal
          user={selectedUser}
          currentClearance={(tempClearances[selectedUser.id]?.level ?? selectedUser.role) as UserRole}
          onConfirm={(level, type) => handleChangeClearance(selectedUser.id, level, type)}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'message' && selectedUser && (
        <MessageModal user={selectedUser} onClose={() => setModal(null)} />
      )}
      {modal === 'createUser' && (
        <CreateUserModal
          onClose={() => setModal(null)}
          onCreated={(name) => {
            setModal(null);
            setToast(`User "${name}" created successfully.`);
            setTimeout(() => setToast(null), 3000);
          }}
        />
      )}
      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: Z.TOASTS,
          background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)',
          borderRadius: 10, padding: '12px 20px', color: '#22C55E', fontSize: 13, fontWeight: 600,
          backdropFilter: 'blur(12px)', boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
        }}>
          ✓ {toast}
        </div>
      )}
    </div>
  );
}

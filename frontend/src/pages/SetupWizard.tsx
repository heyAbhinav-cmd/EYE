import { useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { orgConfigService, type OrgConfig } from '@/services/orgConfigService';
import BackgroundLayer from '@/layout/BackgroundLayer';
import logoSvg from '@/assets/logo.svg';
import { Z } from '@/styles/zindex';

const STEPS = ['Organisation', 'Digital Footprint', 'Network Assets', 'Review & Launch'] as const;

const INDUSTRY_OPTIONS = [
  'Retail / E-Commerce',
  'Financial Services',
  'Healthcare',
  'Technology',
  'Government',
  'Education',
  'Manufacturing',
  'Other',
];

// ── Token chip input ──────────────────────────────────────────────────────────

interface TokenInputProps {
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
}

function TokenInput({ values, onChange, placeholder }: TokenInputProps) {
  const [inputVal, setInputVal] = useState('');

  function addToken() {
    const t = inputVal.trim();
    if (t && !values.includes(t)) onChange([...values, t]);
    setInputVal('');
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addToken(); }
    if (e.key === 'Backspace' && !inputVal && values.length) {
      onChange(values.slice(0, -1));
    }
  }

  return (
    <div
      className="flex flex-wrap gap-1.5 p-2 rounded-lg border border-white/[0.08] bg-white/[0.04] min-h-[40px] cursor-text"
      onClick={() => document.getElementById('token-input-focus')?.focus()}
    >
      {values.map(v => (
        <span key={v}
          className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium"
          style={{ background: 'rgba(0,229,255,0.12)', color: 'var(--accent)', border: '1px solid rgba(0,229,255,0.2)' }}
        >
          {v}
          <button onClick={() => onChange(values.filter(x => x !== v))} className="hover:opacity-70">
            <X size={10} />
          </button>
        </span>
      ))}
      <input
        id="token-input-focus"
        type="text"
        value={inputVal}
        onChange={e => setInputVal(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={addToken}
        placeholder={values.length === 0 ? placeholder : ''}
        className="flex-1 min-w-[120px] bg-transparent outline-none text-xs"
        style={{ color: 'var(--text-primary)' }}
      />
    </div>
  );
}

// ── Form field wrapper ────────────────────────────────────────────────────────

function FormField({ label, required, children, hint }: {
  label: string; required?: boolean; children: React.ReactNode; hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
        {label}{required && <span style={{ color: 'var(--critical)' }}> *</span>}
      </label>
      {children}
      {hint && <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{hint}</p>}
    </div>
  );
}

const INPUT_CLS = 'w-full bg-white/[0.04] border border-white/[0.08] rounded-lg px-3 py-2 text-sm outline-none focus:border-[var(--accent)]/40 transition-colors';
const SELECT_CLS = 'w-full bg-white/[0.04] border border-white/[0.08] rounded-lg px-3 py-2 text-sm outline-none focus:border-[var(--accent)]/40 transition-colors appearance-none';

// ── Config summary card ────────────────────────────────────────────────────────

interface ConfigSummaryCardProps {
  config: WizardForm;
  onEdit: (step: number) => void;
}

function ConfigSummaryCard({ config, onEdit }: ConfigSummaryCardProps) {
  const sections = [
    {
      step: 0, title: 'Organisation',
      items: [
        { label: 'Name', value: config.orgName || '—' },
        { label: 'Industry', value: config.industry || '—' },
        { label: 'Primary Domain', value: config.primaryDomain || '—' },
        { label: 'Additional Domains', value: config.additionalDomains.join(', ') || 'None' },
      ],
    },
    {
      step: 1, title: 'Digital Footprint',
      items: [
        { label: 'Twitter/X', value: config.twitter || '—' },
        { label: 'LinkedIn', value: config.linkedin || '—' },
        { label: 'Reddit', value: config.reddit || '—' },
        { label: 'Brand Keywords', value: config.brandKeywords.join(', ') || 'None' },
        { label: 'Executive Names', value: config.executiveNames.join(', ') || 'None' },
      ],
    },
    {
      step: 2, title: 'Network Assets',
      items: [
        { label: 'IP Ranges', value: config.ipRanges.join(', ') || 'None' },
        { label: 'Public IPs', value: config.publicIPs.join(', ') || 'None' },
      ],
    },
  ];

  return (
    <div className="space-y-3">
      {sections.map(section => (
        <div key={section.step}
          className="p-4 rounded-xl border border-white/[0.07]"
          style={{ background: 'rgba(255,255,255,0.03)' }}
        >
          <div className="flex items-center justify-between mb-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
              {section.title}
            </p>
            <button
              onClick={() => onEdit(section.step)}
              className="text-[10px] px-2 py-0.5 rounded hover:bg-white/10 transition-colors"
              style={{ color: 'var(--text-muted)' }}
            >
              Edit
            </button>
          </div>
          <div className="space-y-1.5">
            {section.items.map(item => (
              <div key={item.label} className="flex gap-3">
                <span className="text-[10px] w-28 flex-shrink-0" style={{ color: 'var(--text-muted)' }}>{item.label}</span>
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Wizard form state ─────────────────────────────────────────────────────────

interface WizardForm {
  orgName: string;
  industry: string;
  primaryDomain: string;
  additionalDomains: string[];
  cloudProvider: string;
  twitter: string;
  linkedin: string;
  reddit: string;
  brandKeywords: string[];
  executiveNames: string[];
  ipRanges: string[];
  publicIPs: string[];
}

const INITIAL_FORM: WizardForm = {
  orgName: '',
  industry: 'Retail / E-Commerce',
  primaryDomain: '',
  additionalDomains: [],
  cloudProvider: '',
  twitter: '',
  linkedin: '',
  reddit: '',
  brandKeywords: [],
  executiveNames: [],
  ipRanges: [],
  publicIPs: [],
};

// ── Main wizard ───────────────────────────────────────────────────────────────

export default function SetupWizard() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<WizardForm>(INITIAL_FORM);
  const [launching, setLaunching] = useState(false);

  function upd<K extends keyof WizardForm>(key: K, value: WizardForm[K]) {
    setForm(prev => ({ ...prev, [key]: value }));
  }

  function canProceed(): boolean {
    if (step === 0) return !!(form.orgName.trim() && form.primaryDomain.trim());
    return true;
  }

  function handleLaunch() {
    setLaunching(true);
    const config: Partial<OrgConfig> = {
      orgName: form.orgName || 'Coffee Commercial',
      orgSlug: (form.orgName || 'coffee-commercial').toLowerCase().replace(/\s+/g, '-'),
      industry: form.industry,
      primaryDomain: form.primaryDomain || 'coffeecommercial.com',
      additionalDomains: form.additionalDomains,
      socialHandles: {
        twitter: form.twitter || undefined,
        linkedin: form.linkedin || undefined,
        reddit: form.reddit || undefined,
      },
      brandKeywords: form.brandKeywords,
      executiveNames: form.executiveNames,
      operationalIPRanges: form.ipRanges,
      publicIPs: form.publicIPs,
      cloudProvider: form.cloudProvider || undefined,
    };
    setTimeout(() => {
      orgConfigService.set(config);
      navigate('/dashboard');
    }, 900);
  }

  function handleUseDemoData() {
    // Set default config (Coffee Commercial) and proceed
    orgConfigService.set({});
    navigate('/dashboard');
  }

  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <>
      <BackgroundLayer />
      <div
        className="min-h-screen flex flex-col items-center justify-center px-4 py-8"
        style={{ position: 'relative', zIndex: Z.ELEVATED }}
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <img src={logoSvg} alt="EYE" className="h-12 w-12 mb-3" />
          <p className="text-lg font-bold tracking-wide" style={{ color: 'var(--text-primary)' }}>
            EYE
          </p>
          <p
            className="text-[11px] italic tracking-wide mt-0.5"
            style={{ fontFamily: "'Agency FB', 'Arial Narrow', Arial, sans-serif", color: '#a1a1aa' }}
          >
            by Abhinav Kadam
          </p>
        </div>

        <motion.div
          key={step}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.25 }}
          className="glass-card w-full max-w-[540px] p-8 flex flex-col gap-6"
          style={{ border: '1px solid rgba(255,255,255,0.1)' }}
        >
          {/* Progress bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                Step {step + 1} of {STEPS.length}
              </p>
              <p className="text-[10px] font-semibold" style={{ color: 'var(--accent)' }}>{STEPS[step]}</p>
            </div>
            <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'var(--accent)' }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <div className="flex gap-2">
              {STEPS.map((s, i) => (
                <div key={s} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold transition-all"
                    style={{
                      background: i < step ? 'var(--accent)' : i === step ? 'rgba(0,229,255,0.2)' : 'rgba(255,255,255,0.07)',
                      border: i <= step ? '1px solid var(--accent)' : '1px solid rgba(255,255,255,0.1)',
                      color: i <= step ? 'var(--accent)' : 'var(--text-muted)',
                    }}
                  >
                    {i < step ? <Check size={10} /> : i + 1}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step content */}
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div key="step0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                    Tell us about your organisation
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    This configures EYE to monitor your specific organisation.
                  </p>
                </div>
                <FormField label="Organisation Name" required>
                  <input
                    className={INPUT_CLS}
                    style={{ color: 'var(--text-primary)', colorScheme: 'dark' }}
                    placeholder="e.g. Coffee Commercial"
                    value={form.orgName}
                    onChange={e => upd('orgName', e.target.value)}
                  />
                </FormField>
                <FormField label="Industry">
                  <select
                    className={SELECT_CLS}
                    style={{ color: 'var(--text-primary)', colorScheme: 'dark' }}
                    value={form.industry}
                    onChange={e => upd('industry', e.target.value)}
                  >
                    {INDUSTRY_OPTIONS.map(o => (
                      <option key={o} value={o} style={{ background: '#0b0f15' }}>{o}</option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Primary Domain" required>
                  <input
                    className={INPUT_CLS}
                    style={{ color: 'var(--text-primary)', colorScheme: 'dark' }}
                    placeholder="e.g. yourcompany.com"
                    value={form.primaryDomain}
                    onChange={e => upd('primaryDomain', e.target.value)}
                  />
                </FormField>
                <FormField label="Additional Domains" hint="Press Enter to add each domain">
                  <TokenInput
                    values={form.additionalDomains}
                    onChange={v => upd('additionalDomains', v)}
                    placeholder="Press Enter to add domain"
                  />
                </FormField>
                <FormField label="Cloud Provider (optional)">
                  <select
                    className={SELECT_CLS}
                    style={{ color: 'var(--text-primary)', colorScheme: 'dark' }}
                    value={form.cloudProvider}
                    onChange={e => upd('cloudProvider', e.target.value)}
                  >
                    <option value="" style={{ background: '#0b0f15' }}>None</option>
                    <option value="AWS" style={{ background: '#0b0f15' }}>Amazon Web Services (AWS)</option>
                    <option value="Azure" style={{ background: '#0b0f15' }}>Microsoft Azure</option>
                    <option value="GCP" style={{ background: '#0b0f15' }}>Google Cloud Platform</option>
                    <option value="DigitalOcean" style={{ background: '#0b0f15' }}>DigitalOcean</option>
                  </select>
                </FormField>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                    Where is your brand online?
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    EYE will monitor these channels for threats and negative mentions.
                  </p>
                </div>
                <FormField label="Twitter / X Handle">
                  <input
                    className={INPUT_CLS}
                    style={{ color: 'var(--text-primary)', colorScheme: 'dark' }}
                    placeholder="@YourBrand"
                    value={form.twitter}
                    onChange={e => upd('twitter', e.target.value)}
                  />
                </FormField>
                <FormField label="LinkedIn Company Page">
                  <input
                    className={INPUT_CLS}
                    style={{ color: 'var(--text-primary)', colorScheme: 'dark' }}
                    placeholder="your-company"
                    value={form.linkedin}
                    onChange={e => upd('linkedin', e.target.value)}
                  />
                </FormField>
                <FormField label="Reddit">
                  <input
                    className={INPUT_CLS}
                    style={{ color: 'var(--text-primary)', colorScheme: 'dark' }}
                    placeholder="r/yourbrand"
                    value={form.reddit}
                    onChange={e => upd('reddit', e.target.value)}
                  />
                </FormField>
                <FormField label="Brand Keywords to Monitor" hint="Add brand name variants, product names">
                  <TokenInput
                    values={form.brandKeywords}
                    onChange={v => upd('brandKeywords', v)}
                    placeholder="Add brand name variants, product names..."
                  />
                </FormField>
                <FormField label="Executive Names to Monitor" hint="CEO name, CTO name, etc.">
                  <TokenInput
                    values={form.executiveNames}
                    onChange={v => upd('executiveNames', v)}
                    placeholder="CEO name, CTO name..."
                  />
                </FormField>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                    Define your network boundaries
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    These IPs will be monitored against NERD and threat intel feeds.
                  </p>
                </div>
                <FormField label="Internal IP Ranges" hint="e.g. 10.0.0.0/8 — Press Enter to add each range">
                  <TokenInput
                    values={form.ipRanges}
                    onChange={v => upd('ipRanges', v)}
                    placeholder="e.g. 10.0.0.0/8"
                  />
                </FormField>
                <FormField label="Public-Facing IPs" hint="Press Enter to add each IP">
                  <TokenInput
                    values={form.publicIPs}
                    onChange={v => upd('publicIPs', v)}
                    placeholder="e.g. 203.0.113.10"
                  />
                </FormField>
                <p className="text-[11px] p-3 rounded-lg" style={{ background: 'rgba(0,229,255,0.05)', border: '1px solid rgba(0,229,255,0.1)', color: 'var(--text-muted)' }}>
                  Any appearance of your IPs in public reputation databases will trigger an alert via the NERD integration.
                </p>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                    Review your configuration
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Confirm everything looks correct before launching.
                  </p>
                </div>
                <ConfigSummaryCard config={form} onEdit={(s) => setStep(s)} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
            <button
              onClick={() => step > 0 ? setStep(s => s - 1) : undefined}
              disabled={step === 0}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-30 hover:bg-white/10 transition-colors"
              style={{ color: 'var(--text-secondary)' }}
            >
              <ChevronLeft size={13} /> Back
            </button>

            <button
              onClick={handleUseDemoData}
              className="text-[10px] hover:underline transition-all"
              style={{ color: 'var(--text-muted)' }}
            >
              Use demo data (Coffee Commercial)
            </button>

            {step < STEPS.length - 1 ? (
              <button
                onClick={() => setStep(s => s + 1)}
                disabled={!canProceed()}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-30 hover:opacity-90 transition-all"
                style={{ background: 'rgba(0,229,255,0.15)', color: 'var(--accent)', border: '1px solid rgba(0,229,255,0.25)' }}
              >
                Next <ChevronRight size={13} />
              </button>
            ) : (
              <button
                onClick={handleLaunch}
                disabled={launching}
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold disabled:opacity-50 hover:opacity-90 transition-all"
                style={{ background: 'rgba(0,229,255,0.2)', color: 'var(--accent)', border: '1px solid rgba(0,229,255,0.3)' }}
              >
                {launching ? 'Launching…' : `Launch EYE for ${form.orgName || 'your org'}`}
                {!launching && <ChevronRight size={13} />}
              </button>
            )}
          </div>
        </motion.div>

        <p className="text-[10px] mt-6" style={{ color: 'rgba(255,255,255,0.15)' }}>
          Configuration is stored locally and can be changed anytime in Settings.
        </p>
      </div>
    </>
  );
}

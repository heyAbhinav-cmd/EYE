# THREATSAGE — SPRINT: DIGITAL RISK PROTECTION + NERD + MULTI-TENANT SETUP
**Status:** PENDING
**Type:** New Feature Sprint
**Scope:** Threat Intel page + Dashboard + Settings + New Setup Wizard
**Rules:** Frontend only. Mock data. Real API hooks stubbed and ready for production.

---

## OVERVIEW

This sprint adds three interconnected systems:

1. **Digital Risk Protection (DRP)** — Monitor public internet for threats targeting the configured organisation (social media, news, dark web, paste sites)
2. **NERD Integration** — Flag operational IPs appearing in public reputation databases
3. **Multi-Tenant Setup System** — ThreatSage becomes fully configurable per organisation — brand name, domain, assets, social handles — driven by a persistent config. Coffee Commercial is the demo. Any real client can replace it.

---

## PART 1 — ORGANISATION CONFIG SERVICE

Build this first. Everything else reads from it.

```ts
// src/services/orgConfigService.ts

export interface OrgConfig {
  // Identity
  orgName: string;           // e.g. "Coffee Commercial"
  orgSlug: string;           // e.g. "coffee-commercial"
  industry: string;          // e.g. "Retail / E-Commerce"
  logoUrl?: string;          // optional uploaded logo

  // Digital footprint — for DRP monitoring
  primaryDomain: string;     // e.g. "coffeecommercial.com"
  additionalDomains: string[]; // e.g. ["cc-shop.com", "coffeecommercial.io"]
  socialHandles: {
    twitter?: string;        // e.g. "@CoffeeCommercial"
    linkedin?: string;       // e.g. "coffee-commercial"
    reddit?: string;         // e.g. "r/coffeecommercial"
  };
  brandKeywords: string[];   // e.g. ["Coffee Commercial", "CoffeeCo", "CC Shop"]
  executiveNames: string[];  // e.g. ["John Smith CEO", "Jane Doe CTO"]

  // Network
  operationalIPRanges: string[]; // e.g. ["10.0.0.0/8", "192.168.1.0/24"]
  publicIPs: string[];           // e.g. ["203.0.113.10", "198.51.100.5"]

  // ThreatSage branding (sidebar)
  platformName: string;      // default: "ThreatSage"
  platformTagline: string;   // default: "by Abhinav Kadam"
}

const DEFAULT_CONFIG: OrgConfig = {
  orgName: 'Coffee Commercial',
  orgSlug: 'coffee-commercial',
  industry: 'Retail / E-Commerce',
  primaryDomain: 'coffeecommercial.com',
  additionalDomains: [],
  socialHandles: {
    twitter: '@CoffeeCommercial',
    linkedin: 'coffee-commercial',
    reddit: 'r/coffeecommercial',
  },
  brandKeywords: ['Coffee Commercial', 'CoffeeCo', 'CC Shop'],
  executiveNames: ['James Okafor', 'Sarah Chen'],
  operationalIPRanges: ['10.0.0.0/8', '192.168.1.0/24'],
  publicIPs: ['203.0.113.10', '198.51.100.5'],
  platformName: 'ThreatSage',
  platformTagline: 'by Abhinav Kadam',
};

export const orgConfigService = {
  get: (): OrgConfig => {
    const stored = localStorage.getItem('ts_org_config');
    return stored ? { ...DEFAULT_CONFIG, ...JSON.parse(stored) } : DEFAULT_CONFIG;
  },
  set: (config: Partial<OrgConfig>) => {
    const current = orgConfigService.get();
    localStorage.setItem('ts_org_config', JSON.stringify({ ...current, ...config }));
    // Dispatch event so all components can react
    window.dispatchEvent(new CustomEvent('ts_org_config_changed'));
  },
  isConfigured: (): boolean => {
    return localStorage.getItem('ts_org_config') !== null;
  },
};
```

---

## PART 2 — SETUP WIZARD (first launch)

### When to show:
```tsx
// src/App.tsx — check on mount
useEffect(() => {
  if (!orgConfigService.isConfigured()) {
    navigate('/setup');
  }
}, []);
```

### Route: `/setup`

Build a multi-step wizard — 4 steps with progress bar.

```tsx
// src/pages/SetupWizard.tsx

const STEPS = [
  'Organisation',
  'Digital Footprint',
  'Network Assets',
  'Review & Launch',
];
```

**Step 1 — Organisation Identity:**
```tsx
<SetupStep title="Tell us about your organisation">
  <FormField label="Organisation Name" required>
    <input placeholder="e.g. Coffee Commercial" />
  </FormField>
  <FormField label="Industry">
    <select>
      <option>Retail / E-Commerce</option>
      <option>Financial Services</option>
      <option>Healthcare</option>
      <option>Technology</option>
      <option>Government</option>
      <option>Education</option>
      <option>Manufacturing</option>
      <option>Other</option>
    </select>
  </FormField>
  <FormField label="Primary Domain" required>
    <input placeholder="e.g. yourcompany.com" />
  </FormField>
  <FormField label="Additional Domains">
    <TokenInput placeholder="Press Enter to add domain" />
  </FormField>
</SetupStep>
```

**Step 2 — Digital Footprint:**
```tsx
<SetupStep title="Where is your brand online?">
  <FormField label="Twitter / X Handle">
    <input placeholder="@YourBrand" />
  </FormField>
  <FormField label="LinkedIn Company Page">
    <input placeholder="your-company" />
  </FormField>
  <FormField label="Reddit">
    <input placeholder="r/yourbrand" />
  </FormField>
  <FormField label="Brand Keywords to Monitor">
    <TokenInput placeholder="Add brand name variants, product names..." />
  </FormField>
  <FormField label="Executive Names to Monitor">
    <TokenInput placeholder="CEO name, CTO name..." />
  </FormField>
</SetupStep>
```

**Step 3 — Network Assets:**
```tsx
<SetupStep title="Define your network boundaries">
  <FormField label="Internal IP Ranges">
    <TokenInput placeholder="e.g. 10.0.0.0/8" />
  </FormField>
  <FormField label="Public-Facing IPs">
    <TokenInput placeholder="e.g. 203.0.113.10" />
  </FormField>
  <p className="text-xs text-zinc-500 mt-2">
    These IPs will be monitored against NERD and threat intel feeds.
    Any appearance in public reputation databases will trigger an alert.
  </p>
</SetupStep>
```

**Step 4 — Review & Launch:**
```tsx
<SetupStep title="Review your configuration">
  {/* Summary card showing all entered values */}
  {/* Editable inline */}
  <ConfigSummaryCard config={form} onEdit={(step) => goToStep(step)} />

  <button onClick={handleLaunch} className="btn-primary w-full mt-6">
    Launch ThreatSage for {form.orgName}
  </button>
</SetupStep>
```

On launch:
```tsx
const handleLaunch = () => {
  orgConfigService.set(form);
  toast.success(`ThreatSage configured for ${form.orgName}`);
  navigate('/dashboard');
};
```

### Wizard styling:
- Full-screen dark glass layout
- Progress bar at top (step 1/4, 2/4, etc.)
- Back / Next / Launch buttons at bottom
- ThreatSage logo + "by Abhinav Kadam" centred at top
- Skip option: "Use demo data (Coffee Commercial)" — sets default config and goes to dashboard

---

## PART 3 — SIDEBAR: DYNAMIC ORG NAME

Update the sidebar header to pull from orgConfigService:

```tsx
// src/components/layout/Sidebar.tsx
const orgConfig = orgConfigService.get();

// Add org name below the platform branding
<div className="sidebar-brand">
  <div className="flex items-center gap-2">
    <span className="text-red-500 font-bold text-lg">TS</span>
    <span className="font-bold text-white text-base">{orgConfig.platformName}</span>
  </div>
  <span className="text-[10px] text-zinc-400 italic tracking-wide"
    style={{ fontFamily: "'Agency FB', 'Arial Narrow', Arial, sans-serif" }}>
    {orgConfig.platformTagline}
  </span>
  {/* Org name badge below */}
  <div className="mt-2 px-2 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-400 border border-zinc-700">
    {orgConfig.orgName}
  </div>
</div>
```

Listen for config changes:
```tsx
useEffect(() => {
  const handler = () => setOrgConfig(orgConfigService.get());
  window.addEventListener('ts_org_config_changed', handler);
  return () => window.removeEventListener('ts_org_config_changed', handler);
}, []);
```

---

## PART 4 — DIGITAL RISK PROTECTION (DRP) DATA

```ts
// src/data/mockDRPFeeds.ts

export interface DRPSignal {
  id: string;
  source: 'twitter' | 'reddit' | 'news' | 'darkweb' | 'linkedin' | 'paste';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  type: 'brand_mention' | 'negative_sentiment' | 'data_leak' | 'credential_exposure' |
        'executive_mention' | 'domain_spoof' | 'dark_web_chatter' | 'paste_site';
  title: string;
  summary: string;
  url?: string;
  detectedAt: string;
  keyword: string;       // which brand keyword triggered this
  sentiment?: 'negative' | 'neutral' | 'positive';
  riskScore: number;     // 0-100
  status: 'new' | 'reviewed' | 'dismissed' | 'escalated';
}

export const MOCK_DRP_SIGNALS: DRPSignal[] = [
  {
    id: 'DRP-001',
    source: 'twitter',
    severity: 'HIGH',
    type: 'negative_sentiment',
    title: 'Mass negative tweets targeting Coffee Commercial checkout',
    summary: '147 tweets in 2 hours mentioning @CoffeeCommercial with terms "scam", "fraud", "stolen card". Possible coordinated campaign.',
    detectedAt: '2026-03-16T08:14:00Z',
    keyword: 'Coffee Commercial',
    sentiment: 'negative',
    riskScore: 78,
    status: 'new',
  },
  {
    id: 'DRP-002',
    source: 'darkweb',
    severity: 'CRITICAL',
    type: 'credential_exposure',
    title: 'Coffee Commercial customer credentials found on dark web forum',
    summary: 'A dump of 2,300 email/password pairs matching coffeecommercial.com domain posted on breach forum. Posted by user "d4rkn3t_s3ll3r".',
    detectedAt: '2026-03-15T22:45:00Z',
    keyword: 'coffeecommercial.com',
    riskScore: 96,
    status: 'new',
  },
  {
    id: 'DRP-003',
    source: 'reddit',
    severity: 'MEDIUM',
    type: 'brand_mention',
    title: 'Reddit thread alleging Coffee Commercial data breach',
    summary: 'r/DataBreaches thread: "Did Coffee Commercial get hacked? My card was charged after ordering from them." 89 upvotes, 43 comments.',
    detectedAt: '2026-03-15T19:30:00Z',
    keyword: 'Coffee Commercial',
    sentiment: 'negative',
    riskScore: 62,
    status: 'new',
  },
  {
    id: 'DRP-004',
    source: 'news',
    severity: 'HIGH',
    type: 'brand_mention',
    title: 'TechCrunch: "Coffee Commercial faces backlash over suspected security incident"',
    summary: 'News article referencing multiple user complaints about unauthorised transactions after shopping on coffeecommercial.com.',
    detectedAt: '2026-03-15T14:00:00Z',
    keyword: 'Coffee Commercial',
    sentiment: 'negative',
    riskScore: 81,
    status: 'reviewed',
  },
  {
    id: 'DRP-005',
    source: 'paste',
    severity: 'CRITICAL',
    type: 'data_leak',
    title: 'Pastebin: Coffee Commercial internal API keys exposed',
    summary: 'Paste containing what appears to be Coffee Commercial internal API tokens, AWS keys, and database connection strings. Paste age: 3 hours.',
    detectedAt: '2026-03-16T06:22:00Z',
    keyword: 'CoffeeCo',
    riskScore: 99,
    status: 'new',
  },
  {
    id: 'DRP-006',
    source: 'twitter',
    severity: 'LOW',
    type: 'domain_spoof',
    title: 'Typosquat domain registered: c0ffeecommercial.com',
    summary: 'Newly registered domain c0ffeecommercial.com (using zero instead of o) resolving to a phishing page mimicking Coffee Commercial login.',
    detectedAt: '2026-03-14T11:00:00Z',
    keyword: 'coffeecommercial.com',
    riskScore: 55,
    status: 'escalated',
  },
];
```

---

## PART 5 — NERD IP REPUTATION SERVICE

```ts
// src/services/nerdService.ts

export interface NERDResult {
  ip: string;
  reputationScore: number;   // 0-1 (NERD scale, higher = worse)
  tags: string[];
  lastSeen: string;
  reportCount: number;
  sources: string[];
  isOperationalIP: boolean;  // true if this IP is in our configured ranges
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
}

// Mock data — simulates NERD API responses for our configured IPs
const MOCK_NERD_HITS: NERDResult[] = [
  {
    ip: '185.220.101.45',
    reputationScore: 0.97,
    tags: ['tor-exit', 'c2', 'apt28'],
    lastSeen: '2026-03-16',
    reportCount: 847,
    sources: ['NERD', 'ThreatFox', 'AbuseIPDB'],
    isOperationalIP: false,
    severity: 'CRITICAL',
  },
  {
    ip: '10.0.1.54',
    reputationScore: 0.71,
    tags: ['scanning', 'internal-pivot'],
    lastSeen: '2026-03-15',
    reportCount: 12,
    sources: ['NERD', 'Internal EDR'],
    isOperationalIP: true,  // THIS IS OUR IP — flag it
    severity: 'HIGH',
  },
];

export const nerdService = {
  // Real API hook — disabled in mock mode
  checkIP: async (ip: string): Promise<NERDResult | null> => {
    const isMock = localStorage.getItem('ts_mock_enabled') !== 'false';

    if (isMock) {
      // Return mock result for known bad IPs
      return MOCK_NERD_HITS.find(r => r.ip === ip) || null;
    }

    // PRODUCTION: Real NERD API call
    // NERD API endpoint: https://nerd.cesnet.cz/nerd/api/v1/
    // Requires API key from CESNET
    try {
      const apiKey = localStorage.getItem('ts_nerd_api_key');
      if (!apiKey) throw new Error('NERD API key not configured');

      const response = await fetch(`https://nerd.cesnet.cz/nerd/api/v1/ip/${ip}`, {
        headers: {
          'Authorization': `token ${apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error(`NERD API error: ${response.status}`);
      const data = await response.json();

      return {
        ip,
        reputationScore: data.rep || 0,
        tags: data.tags || [],
        lastSeen: data.last_activity || '',
        reportCount: data.rep_count || 0,
        sources: ['NERD'],
        isOperationalIP: orgConfigService.get().operationalIPRanges.some(
          range => ipInRange(ip, range)
        ),
        severity: data.rep > 0.8 ? 'CRITICAL' : data.rep > 0.6 ? 'HIGH' : data.rep > 0.4 ? 'MEDIUM' : 'LOW',
      };
    } catch (err) {
      console.error('NERD API call failed:', err);
      return null;
    }
  },

  // Scan all configured public IPs
  scanOrganisationIPs: async (): Promise<NERDResult[]> => {
    const config = orgConfigService.get();
    const results = await Promise.all(
      config.publicIPs.map(ip => nerdService.checkIP(ip))
    );
    return results.filter(Boolean) as NERDResult[];
  },
};
```

---

## PART 6 — THREAT INTEL PAGE: ADD DRP + NERD SECTIONS

### 6a. New tab: "Digital Risk"

Add a tab switcher at the top of Threat Intel page:

```tsx
const INTEL_TABS = ['IOCs', 'Digital Risk', 'Threat Actors', 'CVE Feed'];
```

### 6b. Digital Risk tab content:

```tsx
<DigitalRiskTab>
  {/* Header row */}
  <div className="flex items-center justify-between mb-4">
    <div>
      <h3 className="text-sm font-semibold text-zinc-300">
        Monitoring: {orgConfig.orgName}
      </h3>
      <p className="text-xs text-zinc-500">
        {orgConfig.primaryDomain} · {orgConfig.brandKeywords.join(' · ')}
      </p>
    </div>
    <div className="flex gap-2">
      <button onClick={refreshDRPFeed} className="btn-secondary text-xs">
        Refresh Feed
      </button>
      <button onClick={() => navigate('/settings#drp')} className="btn-secondary text-xs">
        Configure
      </button>
    </div>
  </div>

  {/* Source filter chips */}
  <div className="flex gap-2 mb-4">
    {['All', 'Twitter/X', 'Reddit', 'News', 'Dark Web', 'LinkedIn', 'Paste Sites'].map(source => (
      <FilterChip key={source} label={source} active={activeSource === source}
        onClick={() => setActiveSource(source)} />
    ))}
  </div>

  {/* DRP Signal cards */}
  {filteredSignals.map(signal => (
    <DRPSignalCard key={signal.id} signal={signal}
      onEscalate={() => escalateToAlert(signal)}
      onDismiss={() => dismissSignal(signal.id)}
      onReview={() => markReviewed(signal.id)}
    />
  ))}
</DigitalRiskTab>
```

### 6c. DRPSignalCard component:

```tsx
const SOURCE_ICONS = {
  twitter: 'X',
  reddit: 'Reddit',
  news: 'News',
  darkweb: 'Dark Web',
  linkedin: 'LinkedIn',
  paste: 'Paste',
};

const SOURCE_COLORS = {
  twitter: 'text-blue-400',
  reddit: 'text-orange-400',
  news: 'text-green-400',
  darkweb: 'text-red-500',
  linkedin: 'text-blue-300',
  paste: 'text-yellow-400',
};

const DRPSignalCard = ({ signal, onEscalate, onDismiss, onReview }) => (
  <div className={`drp-card glass-panel p-4 mb-3 border-l-4 ${
    signal.severity === 'CRITICAL' ? 'border-l-red-500' :
    signal.severity === 'HIGH' ? 'border-l-orange-500' :
    signal.severity === 'MEDIUM' ? 'border-l-yellow-500' : 'border-l-blue-500'
  }`}>
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-2 mb-1">
        <SeverityBadge severity={signal.severity} />
        <span className={`text-xs font-semibold ${SOURCE_COLORS[signal.source]}`}>
          {SOURCE_ICONS[signal.source]}
        </span>
        <span className="text-xs text-zinc-500">{formatTimeAgo(signal.detectedAt)}</span>
        {signal.status === 'new' && (
          <span className="text-xs bg-red-900/40 text-red-400 px-1.5 rounded">NEW</span>
        )}
      </div>
      <span className="text-xs text-zinc-500">Risk: {signal.riskScore}/100</span>
    </div>

    <p className="text-sm text-zinc-200 font-medium mb-1">{signal.title}</p>
    <p className="text-xs text-zinc-400 leading-relaxed">{signal.summary}</p>

    <div className="flex gap-2 mt-3">
      <button onClick={onEscalate}
        className="text-xs px-2 py-1 border border-orange-500/40 text-orange-400 rounded hover:bg-orange-500/10">
        Escalate to Alert
      </button>
      <button onClick={onReview}
        className="text-xs px-2 py-1 border border-zinc-700 text-zinc-400 rounded hover:bg-zinc-800">
        Mark Reviewed
      </button>
      <button onClick={onDismiss}
        className="text-xs px-2 py-1 text-zinc-600 hover:text-zinc-400">
        Dismiss
      </button>
    </div>
  </div>
);
```

### 6d. NERD IP section (inside IOCs tab, below existing IOC table):

```tsx
<NERDSection>
  <div className="flex items-center justify-between mb-3">
    <span className="text-xs text-zinc-400 font-semibold">NERD — IP REPUTATION SCAN</span>
    <div className="flex items-center gap-2">
      <span className="text-xs text-zinc-600">
        {nerdApiKeyConfigured ? 'NERD API Connected' : 'Mock Mode'}
      </span>
      <button onClick={runNERDScan} disabled={scanning}
        className="btn-secondary text-xs">
        {scanning ? 'Scanning...' : 'Scan Our IPs'}
      </button>
    </div>
  </div>

  {nerdResults.map(result => (
    <div key={result.ip} className={`flex items-center gap-3 p-3 rounded mb-2 ${
      result.isOperationalIP ? 'bg-red-950/30 border border-red-500/30' : 'bg-zinc-900'
    }`}>
      <SeverityBadge severity={result.severity} />
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-mono text-zinc-200">{result.ip}</span>
          {result.isOperationalIP && (
            <span className="text-xs bg-red-900/60 text-red-300 px-1.5 py-0.5 rounded">
              OUR IP — EXPOSED
            </span>
          )}
        </div>
        <div className="flex gap-2 mt-1">
          {result.tags.map(tag => (
            <span key={tag} className="text-xs bg-zinc-800 text-zinc-400 px-1.5 rounded">{tag}</span>
          ))}
        </div>
      </div>
      <div className="text-right">
        <div className="text-sm font-semibold text-red-400">{Math.round(result.reputationScore * 100)}</div>
        <div className="text-xs text-zinc-600">NERD score</div>
      </div>
      {result.isOperationalIP && (
        <button onClick={() => createAlertFromNERD(result)}
          className="text-xs px-2 py-1 border border-red-500/40 text-red-400 rounded">
          Create Alert
        </button>
      )}
    </div>
  ))}
</NERDSection>
```

`createAlertFromNERD` → opens Create Alert modal pre-filled with IP details and severity.

---

## PART 7 — DASHBOARD: DRP WIDGET

Add a new widget to the dashboard — below Active Incidents:

```tsx
<DRPWidget>
  <div className="flex items-center justify-between mb-3">
    <span className="text-xs font-semibold text-zinc-400">DIGITAL RISK — {orgConfig.orgName}</span>
    <button onClick={() => navigate('/threat-intel?tab=digital-risk')}
      className="text-xs text-cyan-400">View all</button>
  </div>

  {/* Top 3 new DRP signals */}
  {topDRPSignals.slice(0, 3).map(signal => (
    <div key={signal.id} className="flex items-center gap-2 py-2 border-b border-zinc-800">
      <SeverityBadge severity={signal.severity} size="sm" />
      <span className={`text-xs ${SOURCE_COLORS[signal.source]}`}>
        {SOURCE_ICONS[signal.source]}
      </span>
      <span className="text-xs text-zinc-300 truncate">{signal.title}</span>
      <span className="text-xs text-zinc-600 ml-auto whitespace-nowrap">
        {formatTimeAgo(signal.detectedAt)}
      </span>
    </div>
  ))}

  {/* NERD alert if any operational IPs flagged */}
  {nerdHits.filter(r => r.isOperationalIP).length > 0 && (
    <div className="mt-3 p-2 bg-red-950/30 border border-red-500/30 rounded">
      <span className="text-xs text-red-400 font-semibold">
        NERD: {nerdHits.filter(r => r.isOperationalIP).length} operational IP(s) found in public reputation database
      </span>
    </div>
  )}
</DRPWidget>
```

---

## PART 8 — SETTINGS: Organisation & DRP Configuration

Add a new section in Settings called **"Organisation & Monitoring"** (above AI Configuration):

```tsx
<SettingsSection title="Organisation & Monitoring" icon={<BuildingIcon />}>

  <SettingsRow label="Organisation Name" description="Used across the platform and in reports">
    <div className="flex items-center gap-2">
      <span className="text-sm text-zinc-300">{orgConfig.orgName}</span>
      <button onClick={() => openModal('editOrg')} className="text-xs text-cyan-400">Edit</button>
    </div>
  </SettingsRow>

  <SettingsRow label="Primary Domain">
    <span className="text-sm text-zinc-300">{orgConfig.primaryDomain}</span>
  </SettingsRow>

  <SettingsRow label="Brand Keywords Monitored">
    <div className="flex flex-wrap gap-1">
      {orgConfig.brandKeywords.map(kw => (
        <span key={kw} className="text-xs bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded">{kw}</span>
      ))}
    </div>
  </SettingsRow>

  <SettingsRow label="Social Handles">
    <div className="text-xs text-zinc-400 space-y-1">
      {orgConfig.socialHandles.twitter && <div>X: {orgConfig.socialHandles.twitter}</div>}
      {orgConfig.socialHandles.linkedin && <div>LinkedIn: {orgConfig.socialHandles.linkedin}</div>}
      {orgConfig.socialHandles.reddit && <div>Reddit: {orgConfig.socialHandles.reddit}</div>}
    </div>
  </SettingsRow>

  <SettingsRow label="Monitored IP Ranges">
    <div className="flex flex-wrap gap-1">
      {orgConfig.operationalIPRanges.map(ip => (
        <span key={ip} className="text-xs font-mono bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded">{ip}</span>
      ))}
    </div>
  </SettingsRow>

  <SettingsRow>
    <button onClick={() => navigate('/setup')} className="btn-secondary text-xs">
      Re-run Setup Wizard
    </button>
    <button onClick={() => openModal('editOrg')} className="btn-primary text-xs ml-2">
      Edit Configuration
    </button>
  </SettingsRow>

</SettingsSection>
```

**NERD API Key config** (inside System Configuration section):
```tsx
<SettingsRow label="NERD API Key" description="CESNET NERD IP reputation database — leave blank to use mock mode">
  <input
    type="password"
    value={nerdApiKey}
    onChange={e => {
      setNerdApiKey(e.target.value);
      localStorage.setItem('ts_nerd_api_key', e.target.value);
    }}
    placeholder="NERD API key from nerd.cesnet.cz"
    className="bg-zinc-800 border border-zinc-700 rounded px-3 py-1.5 text-sm w-64"
  />
</SettingsRow>
```

**Edit Org Modal:**
```tsx
// Full edit form — same fields as Setup Wizard Step 1 + 2
// On save → orgConfigService.set(form) → dispatches ts_org_config_changed
// All components listening to that event will update automatically
```

---

## PART 9 — ESCALATE DRP SIGNAL TO ALERT

When "Escalate to Alert" is clicked on a DRP signal:

```tsx
const escalateToAlert = (signal: DRPSignal) => {
  // Open Create Alert modal pre-filled
  openCreateAlertModal({
    title: `[DRP] ${signal.title}`,
    description: signal.summary,
    severity: signal.severity,
    category: signal.type === 'credential_exposure' ? 'Data Exfiltration'
             : signal.type === 'domain_spoof' ? 'Phishing'
             : 'Policy Violation',
    sourceSystem: 'DRP Monitor',
    tags: [signal.source, signal.type],
  });

  // Mark signal as escalated
  updateSignalStatus(signal.id, 'escalated');

  auditService.emit({
    action: 'drp.signal_escalated',
    targetId: signal.id,
    actor: authService.getCurrentUser().id,
    result: 'pass',
  });
};
```

---

## ACCEPTANCE CRITERIA

**OrgConfigService:**
- [ ] `orgConfigService.ts` created with get/set/isConfigured methods
- [ ] Config persists in localStorage as `ts_org_config`
- [ ] `ts_org_config_changed` event fires on every set()

**Setup Wizard:**
- [ ] `/setup` route created
- [ ] App redirects to /setup on first launch (no config found)
- [ ] 4-step wizard with progress bar
- [ ] Step 1: org name, industry, domains
- [ ] Step 2: social handles, brand keywords, executive names
- [ ] Step 3: IP ranges and public IPs
- [ ] Step 4: review summary + Launch button
- [ ] "Use demo data" skip option sets Coffee Commercial defaults
- [ ] On launch → saves config, navigates to dashboard

**Sidebar:**
- [ ] Org name badge shown below "by Abhinav Kadam"
- [ ] Updates dynamically when config changes

**DRP Mock Data:**
- [ ] `mockDRPFeeds.ts` created with 6+ signals
- [ ] Signals cover twitter, reddit, news, darkweb, paste sources

**Threat Intel — Digital Risk tab:**
- [ ] New tab "Digital Risk" added to Threat Intel tabs
- [ ] DRP signals rendered as cards with source badge, severity, title, summary
- [ ] Source filter chips work
- [ ] "Escalate to Alert" opens Create Alert modal pre-filled
- [ ] "Mark Reviewed" updates signal status
- [ ] "Dismiss" removes from active view

**Threat Intel — NERD section:**
- [ ] NERD section below IOC table
- [ ] "Scan Our IPs" button runs mock scan with loading state
- [ ] Results show IP, tags, NERD score
- [ ] Operational IPs flagged with red "OUR IP — EXPOSED" badge
- [ ] "Create Alert" on flagged IPs opens pre-filled modal
- [ ] NERD API key can be configured in Settings (real hook ready)

**Dashboard DRP Widget:**
- [ ] DRP widget shows top 3 new signals
- [ ] NERD alert banner shown if operational IP flagged
- [ ] "View all" navigates to /threat-intel?tab=digital-risk

**Settings:**
- [ ] "Organisation & Monitoring" section added
- [ ] Shows current org config values
- [ ] Re-run Setup Wizard button works
- [ ] Edit Configuration modal opens full edit form
- [ ] NERD API key input in System Configuration section
- [ ] Saving org config dispatches event → sidebar updates instantly

**General:**
- [ ] No TypeScript errors
- [ ] No console warnings
- [ ] Build remains clean

---
**DRP + NERD + MULTI-TENANT SPRINT COMPLETE**

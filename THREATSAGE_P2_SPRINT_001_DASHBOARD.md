# THREATSAGE PHASE 2 — SPRINT P2-001: DASHBOARD
**Status:** PENDING
**Operational Cycle:** Detect → Correlate → Summarise → Prioritise → Act
**Rules:** Frontend only. Mock data. AI calls use llmService abstraction only.

---

## WHAT ALREADY EXISTS (do not rebuild)
- Threat Score widget (73/100)
- Active Incidents list with status badges
- Alerts Timeline 24H — multi-line area chart
- Sensor Health panel with tool status
- War Room Call bar at bottom

---

## MOCK TOGGLE — ADD TO ALL PAGES

Add a global `MockToggle` component in the top-right corner of every page header.

```tsx
// src/components/ui/MockToggle.tsx
const MockToggle = () => {
  const [mockEnabled, setMockEnabled] = useState(
    localStorage.getItem('ts_mock_enabled') !== 'false'
  );

  const toggle = () => {
    const next = !mockEnabled;
    setMockEnabled(next);
    localStorage.setItem('ts_mock_enabled', String(next));
    window.location.reload(); // reload to switch data source
  };

  return (
    <div className="mock-toggle flex items-center gap-2 text-xs">
      <span className={mockEnabled ? 'text-cyan-400' : 'text-zinc-500'}>
        {mockEnabled ? '● MOCK' : '○ LIVE'}
      </span>
      <button
        onClick={toggle}
        className={`w-10 h-5 rounded-full transition-all ${
          mockEnabled ? 'bg-cyan-600' : 'bg-zinc-700'
        }`}
      />
    </div>
  );
};
```

Mount `<MockToggle />` in the top-right of every page header, right of the page title.

---

## LLM SERVICE — BUILD ONCE, USED BY ALL PAGES

```ts
// src/services/llmService.ts

type LLMProvider = 'local_llama' | 'openai' | 'anthropic' | 'mistral' | 'groq' | 'gemini';

interface LLMConfig {
  provider: LLMProvider;
  apiKey?: string;
  model: string;
  endpoint?: string; // for local: http://localhost:11434/api/generate
}

const DEFAULT_CONFIG: LLMConfig = {
  provider: 'local_llama',
  model: 'llama3.2',
  endpoint: 'http://localhost:11434/api/generate',
};

export const llmService = {
  getConfig: (): LLMConfig => {
    const stored = localStorage.getItem('ts_llm_config');
    return stored ? JSON.parse(stored) : DEFAULT_CONFIG;
  },

  setConfig: (config: LLMConfig) => {
    localStorage.setItem('ts_llm_config', JSON.stringify(config));
  },

  generate: async (prompt: string, systemPrompt?: string): Promise<string> => {
    const config = llmService.getConfig();
    const isMock = localStorage.getItem('ts_mock_enabled') !== 'false';

    if (isMock) {
      // Return mock response after delay
      await new Promise(r => setTimeout(r, 1500));
      return '[MOCK AI] ' + prompt.slice(0, 80) + '... Analysis complete.';
    }

    switch (config.provider) {
      case 'local_llama':
        return llmService._callOllama(prompt, systemPrompt, config);
      case 'openai':
        return llmService._callOpenAI(prompt, systemPrompt, config);
      case 'anthropic':
        return llmService._callAnthropic(prompt, systemPrompt, config);
      default:
        throw new Error(`Provider ${config.provider} not implemented`);
    }
  },

  _callOllama: async (prompt: string, system: string | undefined, config: LLMConfig) => {
    const res = await fetch(config.endpoint!, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: config.model,
        prompt: system ? `${system}\n\n${prompt}` : prompt,
        stream: false,
      }),
    });
    const data = await res.json();
    return data.response;
  },

  _callOpenAI: async (prompt: string, system: string | undefined, config: LLMConfig) => {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model || 'gpt-4o-mini',
        messages: [
          ...(system ? [{ role: 'system', content: system }] : []),
          { role: 'user', content: prompt },
        ],
      }),
    });
    const data = await res.json();
    return data.choices[0].message.content;
  },

  _callAnthropic: async (prompt: string, system: string | undefined, config: LLMConfig) => {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.model || 'claude-3-haiku-20240307',
        max_tokens: 1024,
        ...(system && { system }),
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    const data = await res.json();
    return data.content[0].text;
  },
};
```

---

## NEW ADDITIONS TO DASHBOARD

### 1. AI Morning Brief Panel

Add below the page title, above the existing widgets.

```tsx
// src/components/dashboard/AIBriefPanel.tsx
const AIBriefPanel = () => {
  const [brief, setBrief] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const config = llmService.getConfig();

  const generate = async () => {
    setLoading(true);
    const prompt = `You are a SOC AI analyst. Summarise the current threat landscape based on:
    - 7 critical alerts active
    - 3 open incidents including lateral movement
    - Suricata detecting port scans from 192.168.1.104
    - Wazuh flagging Mimikatz on Auth-Server
    Provide a 3-sentence operational brief with recommended immediate action.`;
    const result = await llmService.generate(prompt, 'You are a concise SOC threat analyst.');
    setBrief(result);
    setLoading(false);
  };

  useEffect(() => { generate(); }, []);

  return (
    <div className="ai-brief-panel glass-panel border border-cyan-500/20 p-4 mb-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-cyan-400">🤖</span>
          <span className="text-sm font-semibold text-cyan-400">AI THREAT BRIEF</span>
          <span className="text-xs text-zinc-500 bg-zinc-800 px-2 py-0.5 rounded">
            {config.provider.toUpperCase()}
          </span>
        </div>
        <button onClick={generate} disabled={loading}
          className="text-xs text-zinc-400 hover:text-cyan-400 transition">
          {loading ? 'Analysing...' : '↻ Regenerate'}
        </button>
      </div>
      {loading ? (
        <div className="animate-pulse h-12 bg-zinc-800 rounded" />
      ) : (
        <p className="text-sm text-zinc-300 leading-relaxed">{brief}</p>
      )}
      <div className="flex items-center gap-4 mt-3 text-xs text-zinc-500">
        <span>Sources: Wazuh · Suricata · Audit Log · Threat Intel</span>
      </div>
    </div>
  );
};
```

### 2. SOC Metrics Bar (enhance existing)

Add click navigation to each metric chip:
```tsx
// Each metric chip navigates on click
<MetricChip label="CRITICAL" value={7} color="red"
  onClick={() => navigate('/alerts?severity=critical')} pulse={true} />
<MetricChip label="OPEN CASES" value={3} color="orange"
  onClick={() => navigate('/cases?status=open')} />
<MetricChip label="SENSORS" value="14/16" color="green"
  onClick={() => navigate('/assets')} />
```

### 3. Quick Action Shortcuts Row

Add below the metrics bar:
```tsx
<div className="quick-actions flex gap-3 mb-6">
  {hasMinimumRole('D') && (
    <QuickActionBtn label="+ Create Alert" onClick={() => openModal('createAlert')} />
  )}
  {hasMinimumRole('D') && (
    <QuickActionBtn label="+ Open Case" onClick={() => navigate('/cases?new=true')} />
  )}
  {hasMinimumRole('C') && (
    <QuickActionBtn label="🔍 Threat Hunt" onClick={() => navigate('/threat-intel')} />
  )}
  {hasMinimumRole('B') && (
    <QuickActionBtn label="📋 Generate Report" onClick={() => navigate('/reports')} />
  )}
</div>
```

### 4. Enhance Sensor Health — Add AI Anomaly Flag

Below each sensor row, if a sensor is degraded or offline, show AI comment:
```tsx
{sensor.status === 'degraded' && (
  <span className="text-xs text-yellow-400 ml-2">
    AI: Unusual silence — possible evasion technique
  </span>
)}
```

---

## TOOL INTEGRATIONS (mock hooks)

Add mock integration status indicators. These are frontend-only hooks, not real connections.

```ts
// src/data/mockToolStatus.ts
export const TOOL_STATUS = [
  { name: 'Wazuh',       status: 'online',  type: 'EDR',  lastEvent: '12s ago' },
  { name: 'Suricata',    status: 'online',  type: 'IDS',  lastEvent: '3m ago'  },
  { name: 'Zeek',        status: 'online',  type: 'IDS',  lastEvent: '1m ago'  },
  { name: 'Kafka',       status: 'delayed', type: 'BUS',  lastEvent: '8m ago'  },
  { name: 'OpenSearch',  status: 'online',  type: 'SIEM', lastEvent: '1m ago'  },
  { name: 'MISP',        status: 'offline', type: 'INTEL',lastEvent: '—'       },
  { name: 'TheHive',     status: 'online',  type: 'CASE', lastEvent: '5m ago'  },
];
```

---

## ACCEPTANCE CRITERIA

- [ ] MockToggle visible on dashboard, persists in localStorage as `ts_mock_enabled`
- [ ] `llmService.ts` created with local Llama, OpenAI, Anthropic support
- [ ] AI Brief Panel renders with mock response on load
- [ ] Regenerate button triggers new AI call with loading shimmer
- [ ] Provider badge shows active LLM name
- [ ] Metric chips navigate to correct filtered pages on click
- [ ] CRITICAL chip pulses when value > 0
- [ ] Quick Action buttons render per clearance level
- [ ] Sensor health degraded rows show AI anomaly comment
- [ ] No TypeScript errors
- [ ] No console warnings

---
**P2-001 COMPLETE → Proceed to P2-002 Alerts**

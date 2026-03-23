import { useState, useEffect } from 'react';
import { llmService, LLM_DISPLAY_NAMES } from '@/services/llmService';
import { mockConfig } from '@/utils/mockConfig';

const BRIEF_PROMPT = `You are EYE AI, an intelligence engine for the EYE Security Operations Platform. Summarise the current threat landscape based on:
- 7 critical alerts active
- 3 open incidents including lateral movement
- Suricata detecting port scans from 192.168.1.104
- Wazuh flagging Mimikatz on Auth-Server
Provide a 3-sentence operational brief with recommended immediate action.`;

export default function AIBriefPanel() {
  const [brief, setBrief] = useState('');
  const [loading, setLoading] = useState(false);
  const config = llmService.getConfig();

  const generate = async () => {
    if (!mockConfig.isEnabled('dashboard')) {
      setLoading(false);
      setBrief('No AI brief available. Connect EYE Local Engine or configure an LLM provider in Settings.');
      return;
    }

    setLoading(true);
    try {
      const result = await llmService.generate(BRIEF_PROMPT, 'You are EYE AI. Respond as a concise SOC threat analyst.');
      setBrief(result);
    } catch {
      setBrief('AI analysis unavailable. Check LLM configuration in Settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generate();
    const handler = () => { generate(); };
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, []);

  return (
    <div
      style={{
        background: 'rgba(0,191,255,0.04)',
        border: '1px solid rgba(0,191,255,0.2)',
        borderRadius: 12,
        padding: '14px 16px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)', letterSpacing: '0.08em' }}>
            AI THREAT BRIEF
          </span>
          <span
            style={{
              fontSize: 9,
              fontWeight: 700,
              background: 'rgba(255,255,255,0.06)',
              color: 'var(--text-muted)',
              padding: '2px 6px',
              borderRadius: 4,
              textTransform: 'uppercase',
            }}
          >
            {LLM_DISPLAY_NAMES[config.provider] ?? config.provider}
          </span>
        </div>
        <button
          onClick={generate}
          disabled={loading}
          style={{
            fontSize: 11,
            color: 'var(--text-muted)',
            background: 'none',
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Analysing…' : '↻ Regenerate'}
        </button>
      </div>

      {loading ? (
        <div style={{ height: 48, background: 'rgba(255,255,255,0.05)', borderRadius: 6, animation: 'pulse 1.5s ease-in-out infinite' }} />
      ) : (
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{brief}</p>
      )}

      <div style={{ marginTop: 10, fontSize: 10, color: 'var(--text-muted)' }}>
        Sources: Wazuh · Suricata · Audit Log · Threat Intel
      </div>
    </div>
  );
}

import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send } from 'lucide-react';
import { Z } from '@/styles/zindex';
import { auditService } from '@/services/auditService';
import { getCurrentUser, getCurrentRole } from '@/services/authService';
import { llmService } from '@/services/llmService';
import { showConfirmDialog } from '@/components/ui/ConfirmDialog';
import { mockConfig } from '@/utils/mockConfig';
import type { PageKey } from '@/utils/mockConfig';

interface AICopilotProps {
  open: boolean;
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  role: 'analyst' | 'ai';
  text: string;
  confidence?: 'High' | 'Medium' | 'Low';
  accepted?: boolean;
  dismissed?: boolean;
  ts: Date;
}

// ─── Page context detection ────────────────────────────────────────────────

function getPageContext(pathname: string): string {
  if (pathname.includes('/dashboard'))     return 'Dashboard';
  if (pathname.includes('/alerts'))        return 'Alerts';
  if (pathname.includes('/incidents'))     return 'Incidents';
  if (pathname.includes('/malwarelab'))    return 'MalwareLab';
  if (pathname.includes('/forensics'))     return 'Forensics';
  if (pathname.includes('/assets'))        return 'Assets';
  if (pathname.includes('/intruder'))      return 'Intruder Live';
  if (pathname.includes('/cases'))         return 'Cases';
  if (pathname.includes('/threat-intel'))  return 'Threat Intelligence';
  if (pathname.includes('/deception'))     return 'Deception';
  if (pathname.includes('/identity'))      return 'Identity & Access';
  if (pathname.includes('/audit'))         return 'Audit Log';
  if (pathname.includes('/files'))         return 'Files';
  if (pathname.includes('/collaboration')) return 'Collaboration';
  if (pathname.includes('/calendar'))      return 'Calendar';
  return 'EYE';
}

// ─── Suggested prompts ─────────────────────────────────────────────────────

const SUGGESTED_PROMPTS: Record<string, string[]> = {
  'Dashboard':           ['Summarise current threat landscape', 'What are the highest priority alerts?', 'Any unusual network activity?'],
  'Alerts':              ['Analyse the selected alert', 'Is this a false positive?', 'Suggest containment steps'],
  'Incidents':           ['Summarise this incident', 'Suggest next investigation steps', 'Map this to MITRE ATT&CK'],
  'MalwareLab':          ['Explain this malware behaviour', 'What IOCs should I extract?', 'Rate the risk of this sample'],
  'Forensics':           ['Summarise this forensic timeline', 'Identify the initial access vector', 'What evidence is missing?'],
  'Assets':              ['What is the risk profile of this asset?', 'Has this asset been compromised before?', 'Suggest hardening steps'],
  'Intruder Live':       ['Profile this attacker', 'What is their likely objective?', 'Recommend containment action'],
  'Cases':               ['Summarise case findings so far', 'What evidence is still needed?', 'Draft a case conclusion'],
  'Threat Intelligence': ['What are the latest active threat actors?', 'Summarise recent CVEs', 'Search for this IOC'],
  'Deception':           ['Analyse attacker behaviour in deception network', 'Are there signs of APT activity?', 'Recommend trap placement'],
};

function getSuggestedPrompts(context: string): string[] {
  return SUGGESTED_PROMPTS[context] ?? ['How can I assist with the current investigation?', 'Summarise the current threat landscape', 'What actions are recommended?'];
}

function getConfidence(input: string): 'High' | 'Medium' | 'Low' {
  const q = input.toLowerCase();
  if (q.includes('malware') || q.includes('incident') || q.includes('forensic')) return 'High';
  if (q.includes('alert') || q.includes('attacker') || q.includes('cve')) return 'Medium';
  return 'Medium';
}

function getModelName(): string {
  try {
    const cfg = localStorage.getItem('eye_ai_config');
    if (cfg) {
      const parsed = JSON.parse(cfg);
      if (parsed.provider && parsed.model) return `${parsed.provider} — ${parsed.model}`;
    }
  } catch { /* ignore */ }
  return 'Local Model — llama3.1:8b';
}

function getPageKey(pathname: string): PageKey {
  if (pathname.includes('/dashboard')) return 'dashboard';
  if (pathname.includes('/alerts')) return 'alerts';
  if (pathname.includes('/incidents')) return 'incidents';
  if (pathname.includes('/malwarelab')) return 'malwarelab';
  if (pathname.includes('/forensics')) return 'forensics';
  if (pathname.includes('/assets')) return 'assets';
  if (pathname.includes('/intruder')) return 'intruder';
  if (pathname.includes('/cases')) return 'cases';
  if (pathname.includes('/threat-intel')) return 'threat-intel';
  if (pathname.includes('/deception')) return 'deception';
  if (pathname.includes('/identity')) return 'identity';
  if (pathname.includes('/audit')) return 'audit';
  if (pathname.includes('/files')) return 'files';
  if (pathname.includes('/collaboration')) return 'collaboration';
  if (pathname.includes('/calendar')) return 'calendar';
  return 'dashboard';
}

const STORAGE_KEY = 'eye_copilot_history';
const MAX_HISTORY = 20;

function loadHistory(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<Omit<ChatMessage, 'ts'> & { ts: string }>;
    return parsed.slice(-MAX_HISTORY).map(m => ({ ...m, ts: new Date(m.ts) }));
  } catch { return []; }
}

function saveHistory(messages: ChatMessage[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_HISTORY)));
  } catch { /* ignore */ }
}

export default function AICopilot({ open, onClose }: AICopilotProps) {
  const location = useLocation();
  const pageContext = getPageContext(location.pathname);
  const pageKey = getPageKey(location.pathname);
  const mockEnabled = mockConfig.isEnabled(pageKey);
  const liveProviderConfigured = llmService.hasConfiguredLiveProvider();
  const aiInteractive = mockEnabled || liveProviderConfigured;
  const modelName = getModelName();
  const suggestedPrompts = aiInteractive ? getSuggestedPrompts(pageContext) : [];
  const setupMessage = 'Connect EYE Local Engine or configure an API provider in Settings to enable live AI.';

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    return aiInteractive ? loadHistory() : [];
  });
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [deepResearchLoading, setDeepResearchLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Initial greeting if no history
  useEffect(() => {
    if (!aiInteractive) {
      setMessages([]);
      return;
    }

    if (open && messages.length === 0) {
      const greeting: ChatMessage = {
        id: `ai-init-${Date.now()}`,
        role: 'ai',
        text: `EYE AI ready. I have context for ${pageContext}. How can I assist?`,
        confidence: 'High',
        ts: new Date(),
      };
      setMessages([greeting]);
    }
  }, [open, aiInteractive, pageContext, messages.length]);

  // Scroll to bottom on new message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking]);

  // Persist history
  useEffect(() => {
    if (!aiInteractive) {
      return;
    }
    saveHistory(messages);
  }, [messages, aiInteractive]);

  const sendMessage = useCallback((text: string) => {
    if (!aiInteractive || !text.trim() || thinking) return;
    const userMsg: ChatMessage = { id: `user-${Date.now()}`, role: 'analyst', text: text.trim(), ts: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setThinking(true);
    void llmService.generate(text, `You are EYE AI for the ${pageContext} page. Respond concisely as a SOC analyst.`, pageKey)
      .then((result) => {
        const aiMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          role: 'ai',
          text: result,
          confidence: getConfidence(text),
          ts: new Date(),
        };
        setMessages(prev => [...prev, aiMsg]);
      })
      .catch(() => {
        if (!mockEnabled) {
          setMessages(prev => [...prev, {
            id: `ai-${Date.now()}`,
            role: 'ai',
            text: setupMessage,
            confidence: 'Low',
            ts: new Date(),
          }]);
        }
      })
      .finally(() => setThinking(false));
  }, [aiInteractive, thinking, pageContext, pageKey, mockEnabled, setupMessage]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  function handleAccept(id: string) {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, accepted: true } : m));
    const user = getCurrentUser();
    const role = getCurrentRole();
    auditService.emit({
      actorId: user?.id ?? 'unknown', actorRole: role ?? 'E',
      action: 'ai_copilot.recommendation_accepted', targetType: 'ai_response', targetId: id,
      result: 'success', metadata: { pageContext, model: modelName },
    });
  }

  function handleDismiss(id: string) {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, dismissed: true } : m));
  }

  function clearHistory() {
    setMessages([]);
    localStorage.removeItem(STORAGE_KEY);
  }

  async function handleDeepResearch() {
    if (!aiInteractive) return;
    const confirmed = await showConfirmDialog({
      title: 'Deep Analysis',
      message: 'This will send context data to the configured cloud API. Confirm?',
      confirmLabel: 'Send',
      variant: 'warning',
    });
    if (!confirmed) return;
    setDeepResearchLoading(true);
    void llmService.generate(`Perform deep analysis for ${pageContext}. Summarise correlations, anomalies, and next actions.`, 'You are EYE AI. Provide a concise deep-analysis summary.', pageKey)
      .then((result) => {
        const deepMsg: ChatMessage = {
          id: `ai-deep-${Date.now()}`,
          role: 'ai',
          text: result,
          confidence: 'High',
          ts: new Date(),
        };
        setMessages(prev => [...prev, deepMsg]);
      })
      .catch(() => {
        setMessages(prev => [...prev, {
          id: `ai-deep-${Date.now()}`,
          role: 'ai',
          text: setupMessage,
          confidence: 'Low',
          ts: new Date(),
        }]);
      })
      .finally(() => setDeepResearchLoading(false));
  }

  const confidenceColor = (level: 'High' | 'Medium' | 'Low') => {
    if (level === 'High') return '#22c55e';
    if (level === 'Medium') return 'var(--high)';
    return 'var(--critical)';
  };

  return (
    <>
      {/* Backdrop */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'fixed', inset: 0,
              background: 'rgba(0,0,0,0.3)',
              zIndex: Z.MENUS_DROPDOWNS - 1,
            }}
          />
        )}
      </AnimatePresence>

      {/* Drawer */}
      <AnimatePresence>
        {open && (
          <motion.aside
            initial={{ x: 380, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 380, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            style={{
              position: 'fixed', right: 0, top: 0, bottom: 0,
              width: 380, zIndex: Z.MENUS_DROPDOWNS,
              display: 'flex', flexDirection: 'column',
              background: 'rgba(2,4,8,0.92)',
              backdropFilter: 'blur(20px)',
              borderLeft: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            {/* Header row 1 */}
            <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent)' }}>EYE AI</span>
                <button onClick={onClose}
                  style={{ padding: 6, borderRadius: 6, cursor: 'pointer', background: 'transparent', border: 'none', color: 'var(--text-muted)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)') as unknown as void}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent') as unknown as void}>
                  <X size={14} />
                </button>
              </div>
              {/* Header row 2 */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Context: </span>
                  <span style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 600 }}>{pageContext}</span>
                  {aiInteractive && (
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', marginLeft: 10 }}>{modelName}</span>
                  )}
                </div>
                <button onClick={clearHistory}
                  style={{ fontSize: 9, fontWeight: 600, padding: '2px 8px', borderRadius: 5, cursor: 'pointer', border: '1px solid rgba(255,255,255,0.12)', background: 'transparent', color: 'var(--text-muted)' }}>
                  Clear
                </button>
              </div>
            </div>

            {/* Suggested prompts */}
            {aiInteractive ? (
              <div style={{ padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
                <p style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 7 }}>
                  Suggested for {pageContext}:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {suggestedPrompts.map((p, i) => (
                    <button key={i}
                      onClick={() => sendMessage(p)}
                      style={{
                        textAlign: 'left', fontSize: 10, padding: '5px 10px', borderRadius: 16, cursor: 'pointer',
                        border: '1px solid rgba(0,191,255,0.2)', background: 'rgba(0,191,255,0.06)',
                        color: 'var(--text-secondary)', transition: 'all 0.15s',
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(0,191,255,0.12)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent)'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(0,191,255,0.06)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  {setupMessage}
                </p>
              </div>
            )}

            {/* Chat area */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {aiInteractive && messages.map(msg => (
                <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'analyst' ? 'flex-end' : 'flex-start', opacity: msg.dismissed ? 0.4 : 1 }}>
                  <div style={{
                    maxWidth: '85%', padding: '8px 12px', borderRadius: 10, fontSize: 11, lineHeight: 1.6,
                    background: msg.role === 'analyst' ? 'rgba(0,191,255,0.1)' : 'rgba(255,255,255,0.05)',
                    border: msg.role === 'analyst' ? '1px solid rgba(0,191,255,0.2)' : '1px solid rgba(255,255,255,0.1)',
                    color: 'var(--text-secondary)',
                  }}>
                    {msg.text}
                  </div>
                  {msg.role === 'ai' && msg.confidence && !msg.dismissed && (
                    <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                      <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>
                        Confidence: <span style={{ fontWeight: 700, color: confidenceColor(msg.confidence) }}>{msg.confidence}</span>
                      </span>
                      {!msg.accepted && (
                        <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                          <button onClick={() => handleAccept(msg.id)}
                            style={{ fontSize: 9, fontWeight: 600, padding: '2px 8px', borderRadius: 5, cursor: 'pointer', border: '1px solid rgba(0,191,255,0.4)', background: 'transparent', color: 'var(--accent)' }}>
                            Accept
                          </button>
                          <button onClick={() => handleDismiss(msg.id)}
                            style={{ fontSize: 9, padding: '2px 8px', borderRadius: 5, cursor: 'pointer', border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'var(--text-muted)' }}>
                            Dismiss
                          </button>
                        </div>
                      )}
                      {msg.accepted && (
                        <span style={{ fontSize: 9, fontWeight: 600, color: '#22c55e' }}>Accepted</span>
                      )}
                      <span style={{ fontSize: 8, color: 'var(--text-muted)' }}>Generated by {modelName}</span>
                    </div>
                  )}
                </div>
              ))}

              {/* Thinking shimmer */}
              {aiInteractive && thinking && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                  <div style={{ padding: '8px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {[80, 60, 40].map((w, i) => (
                        <div key={i} style={{ height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.1)', width: `${w}%`, animation: 'pulse 1.5s ease-in-out infinite', animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Deep Research */}
            {aiInteractive && (
              <div style={{ padding: '10px 16px', borderTop: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
                <button
                  onClick={handleDeepResearch}
                  disabled={deepResearchLoading}
                  style={{
                    width: '100%', padding: '7px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                    border: '1px solid rgba(168,85,247,0.3)', background: 'rgba(168,85,247,0.08)', color: '#a855f7',
                    opacity: deepResearchLoading ? 0.6 : 1,
                  }}>
                  {deepResearchLoading ? 'Analysing...' : 'Request Deep Analysis'}
                </button>
                <p style={{ fontSize: 9, color: 'var(--text-muted)', textAlign: 'center', marginTop: 4 }}>
                  Uses cloud API — additional compute required
                </p>
              </div>
            )}

            {/* Input area */}
            <div style={{ padding: '10px 16px', borderTop: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={aiInteractive ? 'Ask EYE AI...' : setupMessage}
                  disabled={!aiInteractive}
                  rows={1}
                  style={{
                    flex: 1, resize: 'none', background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8,
                    padding: '8px 12px', fontSize: 11, color: 'var(--text-primary)',
                    outline: 'none', lineHeight: 1.5, maxHeight: 100, overflowY: 'auto',
                    fontFamily: 'inherit',
                  }}
                  onFocus={e => (e.currentTarget.style.borderColor = 'rgba(0,191,255,0.3)') as unknown as void}
                  onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)') as unknown as void}
                />
                <button
                  onClick={() => sendMessage(input)}
                  disabled={!aiInteractive || !input.trim() || thinking}
                  style={{
                    padding: '8px 10px', borderRadius: 8, cursor: 'pointer', flexShrink: 0,
                    background: 'rgba(0,191,255,0.15)', border: '1px solid rgba(0,191,255,0.3)',
                    color: 'var(--accent)', opacity: !aiInteractive || !input.trim() || thinking ? 0.4 : 1,
                  }}>
                  <Send size={14} />
                </button>
              </div>
              <p style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 4 }}>Press Enter to send, Shift+Enter for new line</p>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

    </>
  );
}

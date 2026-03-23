// LLM service abstraction — supports EYE Local Engine (Ollama), OpenAI, Anthropic, Mistral, Groq, Gemini
// All AI calls in EYE go through this service only.
import { mockConfig } from '@/utils/mockConfig';
import type { PageKey } from '@/utils/mockConfig';

export const LLM_DISPLAY_NAMES: Record<string, string> = {
  local_llama: 'EYE Local Engine',
  openai:      'OpenAI',
  anthropic:   'Anthropic',
  mistral:     'Mistral',
  groq:        'Groq',
  gemini:      'Google Gemini',
};

export type LLMProvider = 'local_llama' | 'openai' | 'anthropic' | 'mistral' | 'groq' | 'gemini';

export interface LLMConfig {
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
  getConfig(): LLMConfig {
    const stored = localStorage.getItem('eye_llm_config');
    return stored ? (JSON.parse(stored) as LLMConfig) : DEFAULT_CONFIG;
  },

  setConfig(config: LLMConfig): void {
    localStorage.setItem('eye_llm_config', JSON.stringify(config));
  },

  hasConfiguredLiveProvider(): boolean {
    const stored = localStorage.getItem('eye_llm_config');
    if (!stored) {
      return false;
    }

    try {
      const config = JSON.parse(stored) as LLMConfig;
      if (config.provider === 'local_llama') {
        return Boolean(config.endpoint);
      }
      return Boolean(config.apiKey);
    } catch {
      return false;
    }
  },

  canGenerateLive(): boolean {
    return llmService.hasConfiguredLiveProvider();
  },

  async generate(prompt: string, systemPrompt?: string, page?: PageKey): Promise<string> {
    const config = llmService.getConfig();
    const isMock = page ? mockConfig.isEnabled(page) : mockConfig.get().global;

    if (isMock) {
      await new Promise(r => setTimeout(r, 1200));
      return '[MOCK AI] ' + prompt.slice(0, 100) + '... Analysis complete. Recommended action: review and escalate if confidence exceeds 80%.';
    }

    if (!llmService.canGenerateLive()) {
      throw new Error('No live AI provider configured');
    }

    switch (config.provider) {
      case 'local_llama':
        return llmService._callOllama(prompt, systemPrompt, config);
      case 'openai':
        return llmService._callOpenAI(prompt, systemPrompt, config);
      case 'anthropic':
        return llmService._callAnthropic(prompt, systemPrompt, config);
      default:
        throw new Error(`Provider ${config.provider} not yet implemented`);
    }
  },

  async _callOllama(prompt: string, system: string | undefined, config: LLMConfig): Promise<string> {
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
    return data.response as string;
  },

  async _callOpenAI(prompt: string, system: string | undefined, config: LLMConfig): Promise<string> {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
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
    return data.choices[0].message.content as string;
  },

  async _callAnthropic(prompt: string, system: string | undefined, config: LLMConfig): Promise<string> {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.model || 'claude-haiku-4-5-20251001',
        max_tokens: 1024,
        ...(system && { system }),
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    const data = await res.json();
    return data.content[0].text as string;
  },
};

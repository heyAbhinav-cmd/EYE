# EYE — AI REBRAND SPRINT
**Status:** PENDING
**Run after:** EYE_REBRAND_SPRINT.md
**Type:** AI naming + branding updates

---

## CHANGES

### 1. AI Copilot → EYE AI

Find every instance of "AI Copilot" in the entire /src directory and replace:

```
"AI Copilot"          →  "EYE AI"
"+ AI Copilot"        →  "+ EYE AI"
"AI Copilot"          →  "EYE AI"
"Threat Analysis Engine" →  "EYE Intelligence Engine"
```

Locations to check:
- Topbar button label
- AI drawer header
- AI drawer subtitle
- Any tooltip or aria-label referencing "AI Copilot"

---

### 2. Dashboard AI Brief panel

Find the AI brief panel header and update:

```tsx
// BEFORE
<span className="text-cyan-400 text-sm font-semibold">AI THREAT BRIEF</span>

// AFTER — keep the same, already correct name
<span className="text-cyan-400 text-sm font-semibold">AI THREAT BRIEF</span>
```

AI Threat Brief stays as-is — no change needed here.

---

### 3. LLM Provider label — "local_llama" → "EYE Local Engine"

In all places where the LLM provider name is displayed in the UI:

```tsx
// BEFORE
{config.provider.toUpperCase()}
// Shows: "LOCAL_LLAMA"

// AFTER — add a display name mapper:
const LLM_DISPLAY_NAMES: Record<string, string> = {
  local_llama: 'EYE Local Engine',
  openai:      'OpenAI',
  anthropic:   'Anthropic',
  mistral:     'Mistral',
  groq:        'Groq',
  gemini:      'Google Gemini',
};

// Use in UI:
<span className="text-xs text-zinc-500 bg-zinc-800 px-2 py-0.5 rounded">
  {LLM_DISPLAY_NAMES[config.provider] || config.provider}
</span>
```

Apply this mapper in:
- Dashboard AI Brief panel badge
- AI drawer header badge
- Settings → AI Configuration section
- Any other place provider name is displayed

---

### 4. Settings AI Configuration section label

```tsx
// BEFORE
<SettingsSection title="AI Configuration">

// AFTER
<SettingsSection title="EYE AI Configuration">
```

Provider dropdown option for local Llama:
```tsx
// BEFORE
<option value="local_llama">Local Llama (Ollama) — Primary</option>

// AFTER
<option value="local_llama">EYE Local Engine (Ollama) — Primary</option>
```

---

### 5. AI prompts — update system identity

In `llmService.ts` or wherever system prompts are defined, update
the AI's self-identity in prompts:

```ts
// BEFORE
'You are a SOC AI analyst.'
'You are a concise SOC threat analyst.'

// AFTER
'You are EYE AI, an intelligence engine for the EYE Security Operations Platform.'
'You are EYE AI. Respond as a concise SOC threat analyst.'
```

---

### 6. AI drawer — Ask AI placeholder

```tsx
// BEFORE
placeholder="Ask AI about..."

// AFTER
placeholder="Ask EYE AI..."
```

---

### 7. Toast messages referencing AI

Search for any toast messages mentioning "AI Copilot" and update:

```ts
// BEFORE
toast.success('AI Copilot analysis complete.')

// AFTER
toast.success('EYE AI analysis complete.')
```

---

### 8. Verify zero remaining references

```bash
grep -r "AI Copilot" src/ --include="*.ts" --include="*.tsx"
grep -r "LOCAL_LLAMA\|local llama\|Local Llama" src/ --include="*.ts" --include="*.tsx"
```

Both must return 0 results.

---

## ACCEPTANCE CRITERIA

- [ ] "AI Copilot" → "EYE AI" everywhere in UI
- [ ] Topbar button reads "+ EYE AI"
- [ ] AI drawer header reads "EYE AI"
- [ ] AI drawer subtitle reads "EYE Intelligence Engine"
- [ ] LLM_DISPLAY_NAMES mapper added to llmService or shared util
- [ ] Local Llama displays as "EYE Local Engine" in all badges
- [ ] Settings AI section titled "EYE AI Configuration"
- [ ] Ollama dropdown option reads "EYE Local Engine (Ollama) — Primary"
- [ ] System prompts updated to reference "EYE AI"
- [ ] Ask AI placeholder reads "Ask EYE AI..."
- [ ] AI Threat Brief panel name unchanged (already correct)
- [ ] Zero grep results for "AI Copilot" or raw "local_llama" in UI strings
- [ ] Build clean — no TypeScript errors

---
**EYE AI REBRAND COMPLETE**

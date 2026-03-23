# EYE — REBRAND SPRINT: ThreatSage → EYE
**Status:** PENDING
**Type:** Global Rebrand
**Priority:** HIGH

---

## REBRAND RULES

| Old | New |
|-----|-----|
| ThreatSage | EYE |
| threatsage | eye |
| THREATSAGE | EYE |
| ts_ (localStorage keys) | eye_ |
| TS (logo initials) | EY |
| ts_jwt | eye_jwt |
| ts_theme | eye_theme |
| ts_mock_enabled | eye_mock_enabled |
| ts_org_config | eye_org_config |
| ts_llm_config | eye_llm_config |
| threatsage.io (email domain) | eye.io |

---

## STEP 1 — Global text replacement in /src

Search and replace across entire /src directory:

```
"ThreatSage"   →  "EYE"
"Threatsage"   →  "EYE"
"THREATSAGE"   →  "EYE"
"threatsage"   →  "eye"
```

---

## STEP 2 — localStorage key migration

Find every `localStorage.getItem` and `localStorage.setItem` call.
Replace all `ts_` prefixed keys with `eye_` prefix:

```ts
// Common keys to find and replace:
'ts_jwt'               →  'eye_jwt'
'ts_theme'             →  'eye_theme'
'ts_mock_enabled'      →  'eye_mock_enabled'
'ts_org_config'        →  'eye_org_config'
'ts_llm_config'        →  'eye_llm_config'
'ts_llm_config'        →  'eye_llm_config'
'ts_nerd_api_key'      →  'eye_nerd_api_key'
'ts_alert_thresholds'  →  'eye_alert_thresholds'
'ts_integrations'      →  'eye_integrations'
'ts_display_name'      →  'eye_display_name'
'ts_avatar'            →  'eye_avatar'
'ts_language'          →  'eye_language'
'ts_notif_critical'    →  'eye_notif_critical'
'ts_notif_reports'     →  'eye_notif_reports'
'ts_alert_counter'     →  'eye_alert_counter'
'ts_inc_counter'       →  'eye_inc_counter'
'ts_drp_alerted_ids'   →  'eye_drp_alerted_ids'
'ts_report_counter'    →  'eye_report_counter'
'ts_mock_enabled'      →  'eye_mock_enabled'
```

Also add a one-time migration function that runs on app load —
migrates any existing ts_ keys to eye_ keys so users don't lose state:

```ts
// src/utils/migrateStorage.ts
export const migrateStorageKeys = () => {
  const migrations: Record<string, string> = {
    'ts_jwt': 'eye_jwt',
    'ts_theme': 'eye_theme',
    'ts_mock_enabled': 'eye_mock_enabled',
    'ts_org_config': 'eye_org_config',
    'ts_llm_config': 'eye_llm_config',
    'ts_nerd_api_key': 'eye_nerd_api_key',
    'ts_alert_thresholds': 'eye_alert_thresholds',
    'ts_integrations': 'eye_integrations',
    'ts_display_name': 'eye_display_name',
    'ts_avatar': 'eye_avatar',
    'ts_language': 'eye_language',
    'ts_notif_critical': 'eye_notif_critical',
    'ts_notif_reports': 'eye_notif_reports',
    'ts_alert_counter': 'eye_alert_counter',
    'ts_inc_counter': 'eye_inc_counter',
    'ts_drp_alerted_ids': 'eye_drp_alerted_ids',
  };

  Object.entries(migrations).forEach(([oldKey, newKey]) => {
    const value = localStorage.getItem(oldKey);
    if (value !== null) {
      localStorage.setItem(newKey, value);
      localStorage.removeItem(oldKey);
    }
  });
};
```

Call in `src/main.tsx` or `src/App.tsx` before anything else:
```ts
import { migrateStorageKeys } from './utils/migrateStorage';
migrateStorageKeys();
```

---

## STEP 3 — Logo / Initials

Find everywhere `TS` is used as the logo initials in Sidebar and replace:

```tsx
// BEFORE
<span className="text-red-500 font-bold text-lg">TS</span>

// AFTER
<span className="text-red-500 font-bold text-lg">EY</span>
```

Find the `<title>` in index.html:
```html
<!-- BEFORE -->
<title>ThreatSage</title>

<!-- AFTER -->
<title>EYE</title>
```

Find any favicon or meta tags referencing ThreatSage and update.

---

## STEP 4 — Sidebar brand name

```tsx
// BEFORE
<span className="font-bold text-white text-base">ThreatSage</span>

// AFTER
<span className="font-bold text-white text-base tracking-widest">EYE</span>
```

Add `tracking-widest` — makes EYE feel more impactful as a 3-letter brand.

The byline stays:
```tsx
<span style={{ fontFamily: "'Agency FB', 'Arial Narrow', Arial, sans-serif" }}
  className="text-[10px] text-zinc-400 italic tracking-wide">
  by Abhinav Kadam
</span>
```

---

## STEP 5 — Mock data email domains

In all mock data files, update email domains:

```ts
// BEFORE
'admin@threatsage.io'
'fatima@threatsage.io'
'priya@threatsage.io'

// AFTER
'admin@eye.io'
'fatima@eye.io'
'priya@eye.io'
```

Search for `@threatsage.io` and replace with `@eye.io` across all mock data files.

---

## STEP 6 — Page titles and headers

Search for any hardcoded "ThreatSage" strings in:
- Page `<h1>` or `<h2>` elements
- Toast messages
- Modal titles
- Error messages
- Placeholder text
- Comments (optional — update for clarity)

---

## STEP 7 — Default org config

In `orgConfigService.ts`, update the platform defaults:

```ts
const DEFAULT_CONFIG: OrgConfig = {
  // ...existing fields...
  platformName: 'EYE',              // was 'ThreatSage'
  platformTagline: 'by Abhinav Kadam',
};
```

---

## STEP 8 — Session token display in Settings

```ts
// BEFORE
mock-jwt-level-A   (shown in Settings → Security → Session Token)

// AFTER
eye-jwt-level-A
```

Update any hardcoded mock JWT display strings.

---

## STEP 9 — User agent string in mock audit data

In mock audit entries where user agent is shown:
```
// BEFORE
Mozilla/5.0 (ThreatSage CLI v2.1)

// AFTER
Mozilla/5.0 (EYE CLI v2.1)
```

---

## STEP 10 — Verify zero remaining references

After all replacements, run these searches and confirm zero results:

```bash
grep -r "ThreatSage" src/ --include="*.ts" --include="*.tsx"
grep -r "Threatsage" src/ --include="*.ts" --include="*.tsx"
grep -r "threatsage" src/ --include="*.ts" --include="*.tsx"
grep -r "THREATSAGE" src/ --include="*.ts" --include="*.tsx"
grep -r "ts_jwt\|ts_theme\|ts_mock\|ts_org\|ts_llm" src/ --include="*.ts" --include="*.tsx"
grep -r "threatsage.io" src/ --include="*.ts" --include="*.tsx"
```

All must return 0 results.

---

## ACCEPTANCE CRITERIA

- [ ] "ThreatSage" replaced with "EYE" everywhere in /src
- [ ] "threatsage" replaced with "eye" everywhere
- [ ] All localStorage keys migrated from ts_ to eye_
- [ ] Storage migration function runs on app load
- [ ] Logo initials: TS → EY in sidebar
- [ ] index.html title: ThreatSage → EYE
- [ ] Sidebar brand name shows "EYE" with tracking-widest
- [ ] "by Abhinav Kadam" byline unchanged
- [ ] Mock email domains: @threatsage.io → @eye.io
- [ ] orgConfigService platformName default: "EYE"
- [ ] Session token display updated
- [ ] Zero grep results for any ThreatSage/threatsage/ts_ variants
- [ ] Build is clean — no TypeScript errors
- [ ] App loads correctly with new name

---
**REBRAND COMPLETE — Platform is now EYE**

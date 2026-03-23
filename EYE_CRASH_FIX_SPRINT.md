# EYE — EMERGENCY CRASH FIX SPRINT
**Status:** PENDING
**Goal:** Fix all black screen crashes across every page
**Root cause:** API returns { data: [...] } but components expect plain arrays

## RULE
Do NOT change any layout, UI, or component structure.
Only fix data extraction and field mismatches.
After every file fix, check for TypeScript errors.

---

## THE ONE PATTERN TO APPLY EVERYWHERE

Every apiFetch call that sets array state must use this pattern:

```typescript
// WRONG — causes .filter/.map is not a function:
setItems(response);

// CORRECT — handles both { data: [...] } and plain array:
const arr = Array.isArray(response) ? response : (response as any)?.data || [];
setItems(arr);
```

---

## FILE BY FILE FIXES

### 1. Dashboard.tsx
Find every `setState` call after apiFetch. Apply the pattern.
Specifically check: setSignals, setSensorHealth, setAlerts, setIncidents

### 2. ThreatIntel.tsx
Line 878: `drpSignals.filter` crash.
Find where `setDrpSignals` is called. Apply pattern.
Also check: setIocs, setThreatActors, setCves

### 3. Cases.tsx
`Objects are not valid as React child` in `<option>` — the incidents dropdown.
Find the incidents selector — it is rendering case objects directly as option values.
Fix the select options to use `incident.id` as value and `incident.title` as label:
```tsx
// WRONG:
<option key={inc} value={inc}>{inc}</option>

// CORRECT:
<option key={inc.id} value={inc.id}>{inc.title}</option>
```
Also apply the array extraction pattern to setIncidents in Cases.tsx.

### 4. Assets.tsx line 691
Error: `Cannot read properties of undefined (reading 'dot')`
The component expects asset.dot but seed data doesn't have this field.
Read backend/app/seeds/assets.py to see actual field names.
Then in Assets.tsx line 691 add a safety guard:
```typescript
// Change:
asset.dot
// To:
asset?.dot || asset?.status || 'unknown'
```
Also apply array extraction pattern to setAssets.

### 5. IntruderLive.tsx
Error: `toLowerCase` on undefined in AttackMap line 112.
In AttackMap component find the line calling .toLowerCase() and add optional chaining:
```typescript
// Change:
field.toLowerCase()
// To:
(field || '').toLowerCase()
```

### 6. Incidents.tsx
Find where incidents are set from API and apply array extraction pattern.

### 7. Deception.tsx
Find where traps/deception data is set and apply array extraction pattern.

### 8. Identity.tsx
Find where users are set and apply array extraction pattern.

### 9. Servers.tsx
Find where servers are set and apply array extraction pattern.

### 10. Audit.tsx / AuditLogs.tsx
Find where audit logs are set and apply array extraction pattern.

### 11. Reports.tsx
Find where report data is set and apply array extraction pattern.

### 12. Calendar.tsx
Find where events are set and apply array extraction pattern.

### 13. Files.tsx
Find where files are set and apply array extraction pattern.

### 14. MalwareLab.tsx
Fix the missing key prop warning in MalwareLabSection:
Find the list render and add unique key prop to each item:
```tsx
// Change:
items.map(item => <Component>)
// To:
items.map((item, i) => <Component key={item.id || i}>)
```

---

## CREATE A SHARED HELPER

Create `src/utils/apiHelpers.ts`:

```typescript
/**
 * Safely extracts array from API response.
 * Handles both { data: [...] } and plain array responses.
 */
export function extractArray<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[];
  if (response && typeof response === 'object' && 'data' in response) {
    const data = (response as { data: unknown }).data;
    if (Array.isArray(data)) return data as T[];
  }
  return [];
}

/**
 * Safely extracts single object from API response.
 */
export function extractObject<T>(response: unknown): T | null {
  if (response && typeof response === 'object' && !Array.isArray(response)) {
    if ('data' in response) return (response as { data: T }).data;
    return response as T;
  }
  return null;
}
```

Then import and use in every page:
```typescript
import { extractArray, extractObject } from '../utils/apiHelpers';

// Usage:
apiFetch('alerts', '/api/v1/alerts').then(res => setAlerts(extractArray(res)));
```

---

## VERIFICATION

After all fixes:

```bash
npx tsc --noEmit
```
Must return zero errors.

Manual browser check — open each page and confirm NO black screens:
- [ ] Dashboard loads
- [ ] Alerts loads  
- [ ] Incidents loads
- [ ] Cases loads
- [ ] Intruder Live loads
- [ ] Threat Intel loads
- [ ] Assets loads
- [ ] Deception loads
- [ ] Identity loads
- [ ] Servers loads
- [ ] MalwareLab loads
- [ ] Reports loads
- [ ] Calendar loads
- [ ] Files loads
- [ ] Audit Log loads

---
**EMERGENCY CRASH FIX SPRINT COMPLETE**

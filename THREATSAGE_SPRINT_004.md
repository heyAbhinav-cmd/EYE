# THREATSAGE — SPRINT 4: UX Polish & Cleanup
**Status:** COMPLETE
**Theme:** Fix what's broken, rename what's wrong, make it feel production-ready  
**TL Review:** APPROVED — corrections applied  
**Rules:** Frontend only. No backend/API/database changes. Mock data only.

---

## TASK 1 — Teams Branding: Contextual Rename

### Rule (TL correction):
Do NOT do a reckless global replace. Use two passes.

**Pass 1 — Safe UI string rename first:**  
Only rename visible labels in communication/collaboration surfaces.

**Pass 2 — Structural rename:**  
Rename files, props, type definitions only where the concept truly represents a collaboration/workspace group.

> Do NOT rename security-related terms that happen to contain "channel" in a different context.

---

### UI strings to rename (Pass 1):

| Old Label          | New Label          |
|--------------------|--------------------|
| Channel            | Team               |
| Channels           | Teams              |
| Create Channel     | Create Team        |
| Channel Members    | Team Members       |
| Channel Settings   | Team Settings      |
| Join Channel       | Join Team          |
| Leave Channel      | Leave Team         |
| Channel Admin      | Team Admin         |

### Sidebar module label (TL note):
The sidebar item for the collaboration module may be stronger as `Collaboration` rather than `Teams`.

**Decision:** Use `Collaboration` as the sidebar nav label. Keep `Teams` for the internal group concept.

```ts
{ label: 'Collaboration', icon: MessageSquare, path: '/collaboration', minRole: 'E' }
```

### Hashtag removal:
Remove `#` prefix from all navigation labels.

Examples:
- `#general` → `general`
- `#alerts-team` → `alerts-team`

Keep icons if present. Remove only the `#` symbol from label strings.

---

### Structural rename (Pass 2 — only after Pass 1 verified):

Files/components to rename:
- Any component named `Channel*` that represents a collaboration space → rename to `Team*`
- Update all imports after rename
- Rename type definitions: `ChannelType` → `TeamType`, etc.
- Rename mock data keys: `channels: []` → `teams: []`

### Final search verification after both passes:
```
Search: "channel" (case-insensitive) across /src
Expected: 0 results in UI labels, props, type names, mock data
Search: "#" in nav label strings
Expected: 0 results
```

---

## TASK 2 — Notification Dropdown Fix

### Step 1 — Audit first (TL correction):

**Do NOT rewrite from scratch.**  
The notification portal may already be implemented using `ReactDOM.createPortal()`.

Before writing any code, check:
- Does a portal-based dropdown already exist?
- Is the issue a positioning bug, stale z-index, or duplicate implementation?
- Is there an old inline absolute dropdown still present somewhere?

Identify the actual problem, then fix only what is broken.

---

### Most likely issues to fix:

1. **Hardcoded z-index** — replace with project z-index constant
2. **Anchor position drift** — recompute on open, resize, scroll
3. **Click-outside logic** — verify it works correctly
4. **ESC close** — verify it fires
5. **Unread badge state** — verify it updates after read
6. **Duplicate dropdown** — remove old inline version if superseded

---

### Z-index rule (TL correction — important):

Do NOT use:
```ts
zIndex: 9999  // ❌ hardcoded
```

Use the project z-index token:
```ts
import { Z } from '@/constants/zIndex';
// ...
zIndex: Z.MENUS_DROPDOWNS  // ✅
```

If `Z.MENUS_DROPDOWNS` doesn't exist yet, create the constant file:
```ts
// src/constants/zIndex.ts
export const Z = {
  BASE: 0,
  ELEVATED: 10,
  STICKY: 100,
  MENUS_DROPDOWNS: 500,
  MODALS: 1000,
  TOASTS: 1500,
  OVERLAY: 2000,
};
```

Use these tokens everywhere — do not introduce any new hardcoded z-index values.

---

### Reposition on resize and scroll (TL addition):

The dropdown must recompute anchor position when:
- Opened
- Window resized
- Page scrolled

```tsx
useEffect(() => {
  if (!isOpen) return;

  const reposition = () => {
    if (!anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    setPos({
      top: rect.bottom + window.scrollY + 8,
      right: window.innerWidth - rect.right,
    });
  };

  reposition(); // on open
  window.addEventListener('resize', reposition);
  window.addEventListener('scroll', reposition);
  return () => {
    window.removeEventListener('resize', reposition);
    window.removeEventListener('scroll', reposition);
  };
}, [isOpen]);
```

---

### If portal implementation does not yet exist — build it:

```tsx
// src/components/NotificationDropdown.tsx
import { createPortal } from 'react-dom';
import { Z } from '@/constants/zIndex';

const NotificationDropdown = ({ anchorRef, isOpen, onClose, notifications }) => {
  const [pos, setPos] = useState({ top: 0, right: 0 });

  useEffect(() => { /* reposition logic above */ }, [isOpen]);

  // Outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!dropdownRef.current?.contains(e.target as Node) &&
          !anchorRef.current?.contains(e.target as Node)) {
        onClose();
      }
    };
    if (isOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen]);

  // ESC close
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={dropdownRef}
      className="notification-dropdown glass-panel"
      style={{ position: 'fixed', top: pos.top, right: pos.right, zIndex: Z.MENUS_DROPDOWNS }}
    >
      <NotificationHeader unreadCount={notifications.filter(n => !n.read).length} />
      <NotificationList notifications={notifications} />
      <NotificationFooter onMarkAllRead={markAllRead} />
    </div>,
    document.body
  );
};
```

### Notification types and icons:

| Type        | Icon          | Colour |
|-------------|---------------|--------|
| `ALERT`     | ShieldAlert   | orange |
| `INCIDENT`  | Flame         | red    |
| `SYSTEM`    | Settings      | blue   |
| `PROMOTION` | ArrowUp       | cyan   |
| `REPORT`    | FileText      | green  |
| `INFO`      | Info          | grey   |

Use existing severity icon/colour system where types overlap with alerts/incidents.

---

## TASK 3 — Dead Code Cleanup (TL addition)

After Tasks 1 and 2 are complete:

- Remove any orphaned `Channel*` components that were fully replaced
- Remove old inline absolute dropdown if superseded by portal version
- Update all imports cleanly after file renames
- Remove any unused mock data fields after structural rename

---

## FINAL SEARCH VERIFICATION (TL required)

Run these searches across `/src` before marking Sprint 4 complete:

| Search term            | Expected result |
|------------------------|-----------------|
| `MOCK_USER`            | 0 results       |
| `channel` (case-insensitive, UI/prop/type context) | 0 results |
| `#` in nav label strings | 0 results     |
| `zIndex: 9999` or any hardcoded z-index number | 0 results |
| Old inline absolute dropdown (non-portal version) | 0 results |

---

## POST-SPRINT END STATE

After all 4 sprints complete, ThreatSage will be:

✅ A fully role-gated SOC platform (Sprint 1)  
✅ An operational response console (Sprint 2)  
✅ A complete analyst workflow tool (Sprint 3)  
✅ A polished, production-credible prototype (Sprint 4)  

**Remaining out of scope (not Sprint 4's responsibility):**
- MFA screen (missing per audit — not added here)
- SetupWizard
- Real backend / API
- Real CVE feed
- Real AI copilot
- Real JWT auth

> Final verification: Login → AppShell flow intact (do NOT include MFA in this check — MFA is out of scope)

---

## ACCEPTANCE CRITERIA (TL final version)

**Teams Branding:**
- [ ] Pass 1 complete — all UI label strings renamed in communication surfaces
- [ ] Pass 2 complete — files, props, types renamed where appropriate
- [ ] Sidebar nav item uses label `Collaboration`
- [ ] Zero `#` hashtag prefixes on any nav labels
- [ ] Search confirms 0 remaining "channel" references in UI/prop/type context

**Notification Fix:**
- [ ] Existing portal implementation audited before any rewrite
- [ ] Dropdown rendered via `ReactDOM.createPortal()` into `document.body`
- [ ] Z-index uses `Z.MENUS_DROPDOWNS` constant — no hardcoded numbers
- [ ] Position recomputes on open, resize, and scroll
- [ ] Outside click closes dropdown
- [ ] ESC key closes dropdown
- [ ] Unread badge count accurate and updates after read
- [ ] Old inline dropdown version removed if replaced

**Dead Code:**
- [ ] Orphaned Channel components removed
- [ ] All imports updated cleanly

**Final Search:**
- [ ] `MOCK_USER` → 0 results
- [ ] `channel` (in UI/prop/type context) → 0 results
- [ ] Hardcoded z-index numbers → 0 results
- [ ] No TypeScript errors
- [ ] No console warnings

---

**ALL 4 SPRINTS COMPLETE ✅**

# 🛡️ THREATSAGE — HOTFIX SPRINT v2
## Sprint Codename: **PORTAL**
## PM: Abhinav Kadam
> Frontend only. No backend. No graphics changes.
> ONE GOAL: Notification dropdown floats above ALL UI like macOS Control Center.

---

## 🎯 GOAL

Notification dropdown must behave exactly like macOS Control Center:
- Floats above EVERYTHING
- Nothing hides it
- No clipping, no z-index fighting
- Renders directly on top of the entire app

---

## ROOT CAUSE

`position: fixed` alone does NOT work if ANY parent has:
- `transform`
- `filter`
- `will-change`
- `overflow: hidden`

These break fixed positioning. The ONLY guaranteed solution is **React Portal** — mounts dropdown directly to `document.body`, bypassing ALL parent stacking contexts completely.

---

## 📋 3 AGENT TASKS

---

### PORTAL-001 · WARDEN — Audit & Report
**Agent:** WARDEN
**Run FIRST — before any code changes**

Search the entire codebase and find:

1. The notification bell component file
2. The current dropdown div — what is its `position` and `z-index`?
3. Every parent wrapper from dropdown → App root
4. Any of these on any parent: `transform`, `filter`, `will-change`, `overflow:hidden`
5. Is `ReactDOM.createPortal` already used anywhere in the project?

Report findings, then hand off to FORGE.

---

### PORTAL-002 · FORGE — Implement React Portal
**Agent:** FORGE
**Priority:** 🔴 Critical
**File:** Notification dropdown component

**Step 1 — Create a Portal wrapper component:**
```tsx
// src/components/ui/Portal.tsx
import { useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';

export function Portal({ children }: { children: React.ReactNode }) {
  const el = useRef(document.createElement('div'));

  useEffect(() => {
    const portalRoot = document.body;
    portalRoot.appendChild(el.current);
    return () => {
      portalRoot.removeChild(el.current);
    };
  }, []);

  return ReactDOM.createPortal(children, el.current);
}
```

**Step 2 — Wrap notification dropdown in Portal:**
```tsx
// In your TopBar/NotificationBell component
import { Portal } from '../ui/Portal';

// Find the bell button and get its position
const bellRef = useRef<HTMLDivElement>(null);
const [dropdownPos, setDropdownPos] = useState({ top: 0, right: 0 });

const handleBellClick = () => {
  if (bellRef.current) {
    const rect = bellRef.current.getBoundingClientRect();
    setDropdownPos({
      top: rect.bottom + 8,
      right: window.innerWidth - rect.right,
    });
  }
  setIsOpen(prev => !prev);
};

// Render:
<div ref={bellRef} onClick={handleBellClick}>
  <BellIcon />
</div>

{isOpen && (
  <Portal>
    <div style={{
      position: 'fixed',
      top: `${dropdownPos.top}px`,
      right: `${dropdownPos.right}px`,
      zIndex: 99999,
      width: '360px',
      maxHeight: '500px',
      overflowY: 'auto',
      backdropFilter: 'blur(24px)',
      WebkitBackdropFilter: 'blur(24px)',
      background: 'rgba(10, 14, 20, 0.92)',
      border: '1px solid rgba(100,180,255,0.15)',
      borderRadius: '14px',
      boxShadow: '0 16px 48px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.05)',
      isolation: 'isolate',
    }}>
      {/* dropdown content here */}
    </div>
  </Portal>
)}
```

**Step 3 — Click outside to close:**
```tsx
useEffect(() => {
  const handleClickOutside = (e: MouseEvent) => {
    const target = e.target as Node;
    if (
      dropdownRef.current && !dropdownRef.current.contains(target) &&
      bellRef.current && !bellRef.current.contains(target)
    ) {
      setIsOpen(false);
    }
  };
  if (isOpen) {
    document.addEventListener('mousedown', handleClickOutside);
  }
  return () => document.removeEventListener('mousedown', handleClickOutside);
}, [isOpen]);
```

**Step 4 — Escape key to close:**
```tsx
useEffect(() => {
  const handleEsc = (e: KeyboardEvent) => {
    if (e.key === 'Escape') setIsOpen(false);
  };
  document.addEventListener('keydown', handleEsc);
  return () => document.removeEventListener('keydown', handleEsc);
}, []);
```

---

### PORTAL-003 · PRISM — Keep Existing UI Unchanged
**Agent:** PRISM
**Priority:** 🟠 Important rule

DO NOT change:
- Bell icon design
- Badge style
- Notification item layout
- Colors or typography
- Any other component on the page

ONLY verify that after Portal is applied:
- Dropdown is pixel-aligned below the bell button
- Dropdown does not jump or flicker on open
- On window resize: dropdown stays near bell (re-calculate position on resize)

```tsx
// Add resize handler
useEffect(() => {
  const handleResize = () => {
    if (isOpen && bellRef.current) {
      const rect = bellRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + 8,
        right: window.innerWidth - rect.right,
      });
    }
  };
  window.addEventListener('resize', handleResize);
  return () => window.removeEventListener('resize', handleResize);
}, [isOpen]);
```

---

## ⚡ EXECUTION ORDER

```
STEP 1: WARDEN   → Audit codebase, find bell component + all parents
STEP 2: FORGE    → Create Portal.tsx → wrap dropdown in Portal → fix click outside + ESC
STEP 3: PRISM    → Verify alignment, add resize handler, confirm no UI changes
STEP 4: WARDEN   → Final check — open dropdown, confirm it renders above incidents panel, war room, all modals
```

---

## ✅ DONE WHEN

- [ ] Notification dropdown renders above ALL page content
- [ ] Nothing clips or hides the dropdown
- [ ] Clicking outside closes it
- [ ] ESC key closes it
- [ ] Dropdown position anchored to bell button
- [ ] No other UI elements changed

---

## 🚀 CLAUDE CODE COMMAND — COPY THIS EXACTLY

```
Read PORTAL.md and execute all tasks in order.
WARDEN audits first. FORGE implements React Portal for the 
notification dropdown. PRISM verifies alignment only.
Do NOT change any graphics, colors, or other components.
Frontend only — no backend changes.
```

---

*Hotfix Sprint v2 — PORTAL | March 2026 | PM: Abhinav Kadam | ThreatSage*

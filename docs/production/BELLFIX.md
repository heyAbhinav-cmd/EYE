# 🛡️ THREATSAGE — HOTFIX SPRINT
## Project Manager Directive | Issued by: Abhinav Kadam (PM)
## Sprint Codename: **BELLFIX**
> **Scope:** Frontend only. Notification dropdown visibility fix.
> **Stack:** React + TypeScript + Tailwind CSS
> **Priority:** 🔴 CRITICAL — Feature completely broken

---

## 🐛 BUG REPORT

**Component:** Notification Bell Dropdown
**Symptom:** Dropdown opens but immediately hides behind page content panels
**Root Cause:** Two possible issues:
1. Parent wrapper has `overflow: hidden` clipping the dropdown
2. `position: absolute` is constrained by parent stacking context
3. z-index too low — page panels rendering on top

**Screenshot evidence:** Dropdown partially visible then cut off by dark panel layer below topbar.

---

## 📋 FIX TASKS — 3 AGENTS

---

### HOTFIX-001 · WARDEN — Diagnose Root Cause First
**Agent:** WARDEN
**Priority:** 🔴 Execute FIRST before any code changes

**Instructions:**
1. Find the notification bell dropdown component file
2. Find its parent wrapper — check for ANY of these:
   - `overflow: hidden`
   - `overflow: auto`
   - `overflow: scroll`
   - `transform: ...` (creates new stacking context)
   - `filter: ...` (creates new stacking context)
   - `will-change: transform`
3. Check current z-index value on the dropdown
4. Report findings then pass to FORGE for fix

---

### HOTFIX-002 · FORGE — Fix Position + Z-Index
**Agent:** FORGE
**Priority:** 🔴 Critical
**File target:** Notification dropdown component (TopBar.tsx or NotificationDropdown.tsx)

**Fix Step 1 — Change position to fixed:**
```tsx
// BEFORE (broken):
<div style={{
  position: 'absolute',
  zIndex: 1000,
}}>

// AFTER (fixed):
<div style={{
  position: 'fixed',
  top: '60px',      // match your topbar height exactly
  right: '16px',
  zIndex: 10000,
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  background: 'rgba(10, 14, 20, 0.95)',
  border: '1px solid rgba(100,180,255,0.15)',
  borderRadius: '12px',
  minWidth: '340px',
  maxHeight: '480px',
  overflowY: 'auto',
  isolation: 'isolate',
  boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
}}>
```

**Fix Step 2 — Remove overflow hidden from parent:**
```tsx
// Find TopBar/Header wrapper — remove this:
overflow: 'hidden'   // DELETE THIS LINE

// Keep only:
overflow: 'visible'  // or just remove overflow entirely
```

**Fix Step 3 — Add click outside to close:**
```tsx
useEffect(() => {
  const handleClickOutside = (e: MouseEvent) => {
    if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
      setIsOpen(false);
    }
  };
  if (isOpen) document.addEventListener('mousedown', handleClickOutside);
  return () => document.removeEventListener('mousedown', handleClickOutside);
}, [isOpen]);
```

---

### HOTFIX-003 · PRISM — Polish Dropdown UI
**Agent:** PRISM
**Priority:** 🟠 High
**File target:** Same notification dropdown component

**Make the dropdown look sharp once it's visible:**

```tsx
// Full dropdown structure
<div ref={dropdownRef} style={{ position: 'fixed', top: '60px', right: '16px', zIndex: 10000, ... }}>

  {/* Header */}
  <div style={{
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px',
    borderBottom: '1px solid rgba(255,255,255,0.06)',
  }}>
    <span style={{ fontWeight: 700, fontSize: '14px', color: '#f1f5f9' }}>
      Notifications
    </span>
    <span style={{
      background: 'rgba(239,68,68,0.2)',
      color: '#f87171',
      border: '1px solid rgba(239,68,68,0.3)',
      borderRadius: '12px',
      padding: '2px 10px',
      fontSize: '11px',
      fontWeight: 700,
    }}>
      {unreadCount} new
    </span>
  </div>

  {/* Notification items */}
  {notifications.map(notif => (
    <div key={notif.id} style={{
      padding: '12px 16px',
      borderBottom: '1px solid rgba(255,255,255,0.04)',
      background: notif.read ? 'transparent' : 'rgba(0,191,255,0.04)',
      cursor: 'pointer',
      transition: 'background 0.15s',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
        {/* Severity dot */}
        <div style={{
          width: '8px', height: '8px', borderRadius: '50%', marginTop: '4px', flexShrink: 0,
          background: notif.severity === 'critical' ? '#ef4444' :
                      notif.severity === 'warning'  ? '#f59e0b' : '#60a5fa',
          boxShadow: `0 0 6px ${notif.severity === 'critical' ? '#ef4444' : '#60a5fa'}`,
        }} />
        <div>
          <div style={{ fontSize: '13px', color: '#e2e8f0', fontWeight: 500 }}>
            {notif.title}
          </div>
          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
            {notif.timestamp}
          </div>
        </div>
      </div>
    </div>
  ))}

  {/* Footer */}
  <div style={{
    padding: '12px 16px',
    display: 'flex',
    justifyContent: 'space-between',
    borderTop: '1px solid rgba(255,255,255,0.06)',
  }}>
    <button style={{ color: '#64748b', fontSize: '12px', cursor: 'pointer', background: 'none', border: 'none' }}>
      Mark all read
    </button>
    <button style={{ color: '#00BFFF', fontSize: '12px', cursor: 'pointer', background: 'none', border: 'none' }}>
      View all →
    </button>
  </div>
</div>
```

**Mock notifications data:**
```tsx
const [notifications] = useState([
  { id: '1', title: 'Critical Alert: Brute Force on WEB-01', timestamp: '2 min ago', severity: 'critical', read: false },
  { id: '2', title: 'New login from unknown IP: 185.220.x.x', timestamp: '8 min ago', severity: 'critical', read: false },
  { id: '3', title: 'DECOY-02 Honeypot triggered', timestamp: '15 min ago', severity: 'warning', read: false },
  { id: '4', title: 'FW-01 rule updated by Admin', timestamp: '1 hr ago', severity: 'info', read: false },
]);
```

---

## ⚡ EXECUTION ORDER

```
STEP 1: WARDEN   → Find overflow:hidden and z-index in codebase
STEP 2: FORGE    → Apply position:fixed + z-index:10000 + remove overflow:hidden  
STEP 3: PRISM    → Polish the dropdown UI
STEP 4: WARDEN   → Verify dropdown renders above ALL page elements
```

---

## ✅ DONE WHEN

- [ ] Clicking bell opens dropdown fully visible above all panels
- [ ] Dropdown does NOT get clipped by any parent
- [ ] Clicking outside closes dropdown
- [ ] Escape key closes dropdown
- [ ] 4 mock notifications visible with severity dots
- [ ] "Mark all read" and "View all" buttons present

---

## 🚀 CLAUDE CODE COMMAND

```
Read BELLFIX.md and execute all hotfixes in order.
WARDEN diagnoses first, then FORGE fixes position and overflow,
then PRISM polishes the UI. Frontend only — no backend changes.
```

---

*Hotfix Sprint — BELLFIX | Issued: March 2026 | PM: Abhinav Kadam | ThreatSage SOC Platform*

# THREATSAGE — HOTFIX: Restore Access Button Not Working
**Status:** COMPLETE
**Type:** Bug Fix — Identity Module  
**Priority:** HIGH  
**Rules:** Frontend only. No backend/API/database changes. Mock data only.

---

## BUG REPORT

**Component:** Identity page — Terminated user modal/panel  
**Symptom:** "Restore Access" button visible but does not respond when clicked  
**Screenshot evidence:** Button renders correctly inside red "Access Terminated" panel for user James Okafor (TS-0005, Level C, TERMINATED status)

---

## INVESTIGATION STEPS (do these first, in order)

### Step 1 — Check if onClick is attached

Search for the Restore Access button in the Identity component.

Verify it has an actual handler:
```tsx
// ❌ Missing handler — silent failure
<button>Restore Access</button>

// ❌ Handler defined but not called
<button onClick={undefined}>Restore Access</button>

// ✅ Correct
<button onClick={() => handleRestoreAccess(user.id)}>Restore Access</button>
```

If `onClick` is missing or undefined — attach it. This is the most likely cause.

---

### Step 2 — Check clearance gate

The button may be rendering but the handler is silently blocked by a missing or incorrect clearance check.

Add a temporary console log to verify:
```tsx
const handleRestoreAccess = async (userId: string) => {
  const currentUser = authService.getCurrentUser();
  console.log('[HOTFIX] Restore clicked for:', userId);
  console.log('[HOTFIX] Current user level:', currentUser.clearanceLevel);

  if (!hasMinimumRole('A')) {
    console.warn('[HOTFIX] Blocked — insufficient clearance');
    return;
  }
  // ... rest of handler
};
```

If the mock session user is not Level A — update the mock user to Level A for testing, or temporarily bypass the gate to confirm this is the issue.

---

### Step 3 — Check confirm dialog is not silently cancelling

If `showConfirmDialog` is broken or returns `false` by default, the handler exits before doing anything:
```tsx
const confirmed = await showConfirmDialog({...});
console.log('[HOTFIX] Confirm result:', confirmed);
if (!confirmed) return; // ← silently exits if dialog broken
```

If `showConfirmDialog` is not implemented yet — replace temporarily with `window.confirm()`:
```tsx
const confirmed = window.confirm(`Restore access for this user?`);
if (!confirmed) return;
```

---

### Step 4 — Check state update after restore

After `unlockUser()` runs, local state must update or the UI will not reflect the change:
```tsx
setUsers(prev =>
  prev.map(u =>
    u.id === userId
      ? { ...u, status: 'ACTIVE', lockedAt: null }
      : u
  )
);
```

If `setUsers` is not called or the wrong state variable is updated, the button action will fire but appear to do nothing.

---

## FIX — Apply whichever steps above identify the issue

### Full corrected `handleRestoreAccess` function:

```tsx
const handleRestoreAccess = async (userId: string) => {
  // Clearance gate — Level A only
  if (!hasMinimumRole('A')) return;

  // Confirm dialog
  const confirmed = await showConfirmDialog({
    title: 'Restore Access',
    message: `Restore access for this user? Their sessions will be reinstated.`,
    confirmLabel: 'Restore',
    variant: 'warning',
  });
  if (!confirmed) return;

  // Call service adapter
  const unlockUser = async (id: string) => {
    return identityService.unlockUser
      ? identityService.unlockUser(id)
      : identityService.toggleLock(id, false);
  };

  await unlockUser(userId);

  // Update local state
  setUsers(prev =>
    prev.map(u =>
      u.id === userId
        ? { ...u, status: 'ACTIVE', lockedAt: null }
        : u
    )
  );

  // Audit event
  auditService.emit({
    action: 'identity.access_restored',
    targetId: userId,
    actor: authService.getCurrentUser().id,
    result: 'pass',
  });

  // Toast
  toast.success(`Access restored. User can now log in.`);
};
```

---

### Full corrected Restore Access button:

```tsx
{hasMinimumRole('A') && user.status === 'TERMINATED' && (
  <button
    className="restore-access-btn"
    onClick={() => handleRestoreAccess(user.id)}
  >
    <LockOpen size={16} />
    Restore Access
  </button>
)}
```

> Button must only render when:
> 1. Current user is Level A
> 2. Target user status is `'TERMINATED'` or `'LOCKED'`

---

### Button styling (match existing ThreatSage glass style):

```tsx
// Inside the red "Access Terminated" panel
// Button should be dark/muted — NOT red (red = destructive only)
// Current screenshot shows correct dark blue style — keep it

className="w-full py-3 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 
           text-blue-400 hover:text-blue-300 border border-slate-600 
           flex items-center justify-center gap-2 transition-all duration-200"
```

---

## CLEANUP

After fix is confirmed working:
- Remove all `console.log('[HOTFIX]...')` debug lines
- Verify toast appears on successful restore
- Verify user row updates from TERMINATED → ACTIVE in the list
- Verify audit log receives `identity.access_restored` event

---

## ACCEPTANCE CRITERIA

- [ ] Restore Access button fires `handleRestoreAccess` on click
- [ ] Clearance gate confirmed — Level A only
- [ ] Confirm dialog appears before action executes
- [ ] `unlockUser` service adapter called correctly
- [ ] User status updates to `ACTIVE` in local state immediately
- [ ] User row no longer shows red background after restore
- [ ] TERMINATED badge replaced with ACTIVE badge
- [ ] Toast confirmation shown
- [ ] Audit event `identity.access_restored` emitted
- [ ] All debug console logs removed
- [ ] No TypeScript errors
- [ ] No console warnings

---

**HOTFIX COMPLETE — Resume Sprint 2 remaining tasks**

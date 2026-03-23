# THREATSAGE — SPRINT 2: Identity & Response Actions (The "Power" Sprint)
**Status:** COMPLETE
**Theme:** Giving analysts real enforcement power — block, isolate, promote, terminate  
**TL Review:** APPROVED — corrections applied  
**Rules:** Frontend only. No backend/API/database changes. Mock data only.

---

## CLEARANCE GATE MATRIX (TL approved — use across entire sprint)

| Action               | Minimum Clearance |
|----------------------|-------------------|
| Block IP             | D                 |
| Isolate Host         | C                 |
| Kill Process         | B                 |
| Mark Resolved        | C                 |
| Terminate Access     | B                 |
| Restore Access       | A                 |
| Temporary Promotion  | A                 |
| Permanent Promotion  | A                 |

---

## TASK 1 — Response Action Panel

**New Component:** `src/components/ResponseActionPanel.tsx`  
**Used in:** Incident detail view + Alert detail view

### Reusable entity model (TL correction — not bound to Incident only):

```tsx
type ResponseEntity = {
  id: string;
  type: 'incident' | 'alert';
  sourceIP?: string;
  hostname?: string;
  pid?: string | number;
  title?: string;
};

type ResponseActionPanelProps = {
  entity: ResponseEntity;
  onAction: (action: string, target: string) => void;
};
```

### Panel layout — two sections:

**Section 1 — Containment Actions:**
```
[🚫 Block IP]      → sourceIP
[🔒 Isolate Host]  → hostname
[☠️ Kill Process]   → pid  (requires confirm dialog)
```

**Section 2 — Workflow Action (visually separated):**
```
[✓ Mark Resolved]
```

> Kill Process requires a confirm dialog before firing.  
> Block IP and Isolate Host: confirm dialog optional.

### Audit-safe action keys (use these consistently):
```ts
'block_ip'
'isolate_host'
'kill_process'
'mark_resolved'
```

### Implementation:

```tsx
const ResponseActionPanel = ({ entity, onAction }: ResponseActionPanelProps) => {
  const [loading, setLoading] = useState<string | null>(null);
  const [actioned, setActioned] = useState<string[]>([]);

  const handleAction = async (action: string, target: string, requiresConfirm = false) => {
    if (requiresConfirm) {
      const confirmed = await showConfirmDialog({
        title: 'Confirm Action',
        message: `Execute ${action.replace('_', ' ')} on ${target}?`,
        confirmLabel: 'Confirm',
        variant: 'destructive',
      });
      if (!confirmed) return;
    }

    setLoading(action);
    await new Promise(r => setTimeout(r, 1200));
    setActioned(prev => [...prev, action]);
    setLoading(null);
    onAction(action, target);

    auditService.emit({
      action: `response.${action}`,
      targetId: entity.id,
      targetType: entity.type,
      detail: target,
      actor: authService.getCurrentUser().id,
      result: 'pass',
    });
  };

  return (
    <div className="response-action-panel glass-panel">
      {/* Section 1 — Containment */}
      <div className="action-section containment">
        {hasMinimumRole('D') && (
          <ActionButton
            label="Block IP" target={entity.sourceIP}
            actionKey="block_ip" actioned={actioned} loading={loading}
            onClick={() => handleAction('block_ip', entity.sourceIP!)}
            variant="danger"
          />
        )}
        {hasMinimumRole('C') && (
          <ActionButton
            label="Isolate Host" target={entity.hostname}
            actionKey="isolate_host" actioned={actioned} loading={loading}
            onClick={() => handleAction('isolate_host', entity.hostname!)}
            variant="warning"
          />
        )}
        {hasMinimumRole('B') && (
          <ActionButton
            label="Kill Process" target={`PID ${entity.pid}`}
            actionKey="kill_process" actioned={actioned} loading={loading}
            onClick={() => handleAction('kill_process', String(entity.pid!), true)}
            variant="destructive"
          />
        )}
      </div>

      {/* Section 2 — Workflow */}
      <div className="action-section workflow">
        {hasMinimumRole('C') && (
          <ActionButton
            label="Mark Resolved" target={entity.id}
            actionKey="mark_resolved" actioned={actioned} loading={loading}
            onClick={() => handleAction('mark_resolved', entity.id)}
            variant="primary"
          />
        )}
      </div>
    </div>
  );
};
```

### ActionButton visual states:
- `variant="danger"` → red glow border
- `variant="warning"` → orange glow
- `variant="destructive"` → pulsing red
- `variant="primary"` → cyan
- `done=true` → checkmark, disabled, greyed
- `loading=true` → spinner, locked

---

## TASK 2 — Access Kill-Switch

**File:** `src/pages/Identity.tsx`

### Service adapter (TL correction — handle both method names):

```ts
const lockUser = async (userId: string) => {
  return identityService.lockUser
    ? identityService.lockUser(userId)
    : identityService.toggleLock(userId, true);
};

const unlockUser = async (userId: string) => {
  return identityService.unlockUser
    ? identityService.unlockUser(userId)
    : identityService.toggleLock(userId, false);
};
```

### Terminate Access handler (Level B+):

```tsx
const handleTerminateAccess = async (userId: string) => {
  const confirmed = await showConfirmDialog({
    title: 'Terminate Access',
    message: `Immediately lock out ${user.name}. All active sessions will be invalidated.`,
    confirmLabel: 'Terminate',
    variant: 'destructive',
  });
  if (!confirmed) return;

  await lockUser(userId);

  setUsers(prev =>
    prev.map(u => u.id === userId ? { ...u, status: 'LOCKED', lockedAt: new Date() } : u)
  );

  auditService.emit({
    action: 'identity.access_terminated',
    targetId: userId,
    actor: authService.getCurrentUser().id,
    result: 'pass',
  });
};
```

### Restore Access handler (Level A only):

```tsx
const handleRestoreAccess = async (userId: string) => {
  const confirmed = await showConfirmDialog({
    title: 'Restore Access',
    message: `Restore access for ${user.name}?`,
    confirmLabel: 'Restore',
    variant: 'warning',
  });
  if (!confirmed) return;

  await unlockUser(userId);

  setUsers(prev =>
    prev.map(u => u.id === userId ? { ...u, status: 'ACTIVE', lockedAt: null } : u)
  );

  auditService.emit({
    action: 'identity.access_restored',
    targetId: userId,
    actor: authService.getCurrentUser().id,
    result: 'pass',
  });
};
```

### UI after lock:
- Row background → `bg-red-950/30`
- Status badge → `LOCKED` in red
- Terminate button → replaced with `Restore Access`
- Restore Access visible to **Level A only**: `{hasMinimumRole('A') && <RestoreButton />}`
- Toast: `"Access terminated for [name]. Audit log updated."`

---

## TASK 3 — 30-Minute Temporary Promotion Timer

**New Component:** `src/components/PromotionTimer.tsx`

### Promotion state — persist in session memory:

```ts
// Store in a module-level or context store (not localStorage for now)
// Minimum fields to persist across page navigation:
type PromotionRecord = {
  userId: string;
  originalLevel: string;
  promotedLevel: string;
  expiresAt: Date;
};
```

### Timer implementation with one-time expiry guard (TL correction):

```tsx
const PromotionTimer = ({ userId, originalLevel, promotedLevel, expiresAt }: PromotionRecord) => {
  const [timeLeft, setTimeLeft] = useState(Math.max(0, expiresAt.getTime() - Date.now()));
  const [expired, setExpired] = useState(false);

  // One-time expiry action — guarded by `expired` flag
  useEffect(() => {
    if (timeLeft > 0 || expired) return;

    setExpired(true);
    identityService.setUserClearance(userId, originalLevel);
    auditService.emit({
      action: 'identity.temp_promotion_expired',
      targetId: userId,
      actor: authService.getCurrentUser().id,
      detail: `Reverted to Level ${originalLevel}`,
      result: 'pass',
    });
  }, [timeLeft, expired, userId, originalLevel]);

  // Countdown tick
  useEffect(() => {
    if (timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft]);

  const minutes = Math.floor(timeLeft / 60000);
  const seconds = Math.floor((timeLeft % 60000) / 1000);
  const urgent = timeLeft < 300000; // < 5 min

  if (expired) {
    return (
      <div className="promotion-timer expired">
        <span>Access Reverted — Level {originalLevel} restored</span>
      </div>
    );
  }

  return (
    <div className={`promotion-timer glass-panel ${urgent ? 'border-red-500/40' : 'border-cyan-500/20'}`}>
      <span className="label">TEMP ELEVATION — EXPIRES IN</span>
      <span className={`countdown font-mono text-2xl ${urgent ? 'text-red-400 animate-pulse' : 'text-cyan-400'}`}>
        {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
      </span>
      <span className="level-badge">Level {originalLevel} → Level {promotedLevel}</span>
    </div>
  );
};
```

### On promotion start — emit audit event:

```ts
auditService.emit({
  action: 'identity.temp_promotion_started',
  targetId: userId,
  actor: authService.getCurrentUser().id,
  detail: `Elevated from Level ${originalLevel} to Level ${promotedLevel} for 30 minutes`,
  result: 'pass',
});
```

---

## AUDIT EVENT NAMING (TL approved — use consistently)

```
response.block_ip
response.isolate_host
response.kill_process
response.mark_resolved
identity.access_terminated
identity.access_restored
identity.temp_promotion_started
identity.temp_promotion_expired
```

---

## ACCEPTANCE CRITERIA (TL final version)

- [ ] ResponseActionPanel accepts `ResponseEntity` — works on both Incident and Alert surfaces
- [ ] Two sections: Containment (Block/Isolate/Kill) and Workflow (Mark Resolved)
- [ ] Kill Process and Terminate Access require confirm dialog
- [ ] Action buttons grey out with checkmark after firing
- [ ] Clearance gates enforced per TL matrix
- [ ] `lockUser` / `unlockUser` uses service adapter pattern
- [ ] Locked user row shows red bg + LOCKED badge
- [ ] Restore Access visible to Level A only
- [ ] PromotionTimer counts down live from 30 minutes
- [ ] Timer red + pulsing under 5 minutes
- [ ] Expiry fires only ONCE — guarded by `expired` boolean
- [ ] No duplicate audit events on expiry
- [ ] All audit events use `auditService.emit()` with approved event key format
- [ ] Promotion state persists across page navigation within session
- [ ] No TypeScript errors
- [ ] No console warnings

---

**SPRINT 2 COMPLETE → Proceed to SPRINT 3**

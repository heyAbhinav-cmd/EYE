# ThreatSaga — RBAC Model
**Version:** 1.0
**Date:** 2026-03-05
**Scope:** Role definitions, permission matrix, JWT claims structure, audit log schema, and enforcement patterns.

---

## Role Definitions

ThreatSaga defines four roles in a strict hierarchy. Higher roles inherit all permissions of lower roles.

| Role | Identifier | Description |
|------|-----------|-------------|
| Senior Admin | `ADMIN` | Full system control. Manages users, detection rules, and system configuration. |
| SOC Analyst L2 | `SOC_L2` | Senior analyst. Can investigate incidents, take response actions, and block threats. |
| SOC Analyst L1 | `SOC_L1` | Junior analyst. Can view and triage alerts, escalate to L2. Cannot take direct action. |
| Observer | `OBSERVER` | Read-only access for executives, auditors, or junior trainees. |

---

## Permission Matrix

| Action | ADMIN | SOC_L2 | SOC_L1 | OBSERVER |
|--------|-------|--------|--------|----------|
| **Alert Operations** | | | | |
| View alerts | ✓ | ✓ | ✓ | ✓ |
| View alert detail | ✓ | ✓ | ✓ | ✓ |
| Investigate alert | ✓ | ✓ | ✗ | ✗ |
| Escalate alert | ✓ | ✓ | ✓ | ✗ |
| Suppress alert | ✓ | ✓ | ✗ | ✗ |
| Close alert | ✓ | ✓ | ✗ | ✗ |
| **Response Actions** | | | | |
| Block IP address | ✓ | ✓ | ✗ | ✗ |
| Isolate asset | ✓ | ✓ | ✗ | ✗ |
| Kill process (remote) | ✓ | ✓ | ✗ | ✗ |
| Quarantine file | ✓ | ✓ | ✗ | ✗ |
| Reset credentials | ✓ | ✗ | ✗ | ✗ |
| **Detection Rules** | | | | |
| View detection rules | ✓ | ✓ | ✗ | ✗ |
| Modify detection rules | ✓ | ✗ | ✗ | ✗ |
| Create detection rule | ✓ | ✗ | ✗ | ✗ |
| Delete detection rule | ✓ | ✗ | ✗ | ✗ |
| **System** | | | | |
| Manage users | ✓ | ✗ | ✗ | ✗ |
| View audit log | ✓ | ✓ | ✗ | ✗ |
| Export audit log | ✓ | ✗ | ✗ | ✗ |
| View asset inventory | ✓ | ✓ | ✓ | ✓ |
| Modify asset inventory | ✓ | ✗ | ✗ | ✗ |
| Start Demo Mode | ✓ | ✗ | ✗ | ✗ |
| **IOC & Threat Intel** | | | | |
| View IOC feed | ✓ | ✓ | ✓ | ✓ |
| Add IOC | ✓ | ✓ | ✗ | ✗ |
| Delete IOC | ✓ | ✗ | ✗ | ✗ |
| View threat actor profiles | ✓ | ✓ | ✓ | ✓ |
| **Session & Intruder** | | | | |
| View intruder sessions | ✓ | ✓ | ✓ | ✓ |
| Close intruder session | ✓ | ✓ | ✗ | ✗ |
| View decoy trigger details | ✓ | ✓ | ✗ | ✗ |

---

## JWT Claims Structure

ThreatSaga uses RS256-signed JWTs (asymmetric). The private key lives in the API server; the public key is distributed to all verifying services.

```typescript
interface ThreatSagaJWTPayload {
  // Standard claims
  iss: string;           // "threatsaga.internal"
  sub: string;           // User ID (UUID)
  aud: string;           // "threatsaga-api"
  iat: number;           // Issued at (Unix timestamp)
  exp: number;           // Expiry — 8 hours for SOC shifts
  jti: string;           // JWT ID — used for token revocation

  // ThreatSaga custom claims
  role: 'ADMIN' | 'SOC_L2' | 'SOC_L1' | 'OBSERVER';
  analyst_id: string;    // e.g. "analyst_abhinav"
  initials: string;      // e.g. "AK" — shown in collaboration state
  shift: string;         // "MON" | "INV" | "THT" — analyst's current mode
  org_id: string;        // Multi-tenant isolation
}
```

**Token lifetime:** 8 hours (one SOC shift). Refresh tokens extend without re-authentication for up to 24 hours.

**Token revocation:** Revoked JTIs stored in Redis with TTL matching the original `exp`. All API middleware checks this blocklist on every request.

---

## API Enforcement

### Middleware (FastAPI / Express example)

```python
# Python / FastAPI
from functools import wraps
from fastapi import HTTPException, Depends
from .auth import decode_jwt, get_current_user

ROLE_HIERARCHY = {
    'ADMIN': 4,
    'SOC_L2': 3,
    'SOC_L1': 2,
    'OBSERVER': 1,
}

def require_role(minimum_role: str):
    """Decorator enforcing minimum role requirement."""
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, current_user=Depends(get_current_user), **kwargs):
            user_level = ROLE_HIERARCHY.get(current_user.role, 0)
            required_level = ROLE_HIERARCHY.get(minimum_role, 999)
            if user_level < required_level:
                raise HTTPException(
                    status_code=403,
                    detail=f"Action requires {minimum_role} role. Current role: {current_user.role}"
                )
            return await func(*args, current_user=current_user, **kwargs)
        return wrapper
    return decorator

# Usage
@app.post("/api/v1/alerts/{alert_id}/action")
@require_role("SOC_L2")
async def alert_action(alert_id: str, action: AlertAction, current_user=Depends(get_current_user)):
    ...
```

### WebSocket RBAC

The WebSocket stream applies role-based event filtering. OBSERVER connections receive all events except `decoy_trigger` details (attacker IP is redacted). SOC_L1 receives full events but cannot send control messages. SOC_L2 and ADMIN receive full events and can send `{ "type": "suppress", "alert_id": "AL-87234" }` messages.

---

## UI Permission Enforcement

Role enforcement at the UI layer is secondary to API enforcement — it improves UX, not security.

```typescript
// React hook for permission checking
const usePermission = (action: PermissionAction): boolean => {
  const { role } = useContext(AuthContext);
  return PERMISSION_MAP[action].includes(role);
};

type PermissionAction =
  | 'investigate_alert'
  | 'escalate_alert'
  | 'suppress_alert'
  | 'block_ip'
  | 'isolate_asset'
  | 'modify_rules'
  | 'manage_users'
  | 'view_audit_log'
  | 'start_demo';

const PERMISSION_MAP: Record<PermissionAction, Role[]> = {
  investigate_alert:  ['ADMIN', 'SOC_L2'],
  escalate_alert:     ['ADMIN', 'SOC_L2', 'SOC_L1'],
  suppress_alert:     ['ADMIN', 'SOC_L2'],
  block_ip:           ['ADMIN', 'SOC_L2'],
  isolate_asset:      ['ADMIN', 'SOC_L2'],
  modify_rules:       ['ADMIN'],
  manage_users:       ['ADMIN'],
  view_audit_log:     ['ADMIN', 'SOC_L2'],
  start_demo:         ['ADMIN'],
};

// In AlertCard — triage actions hidden, not just disabled
const { canInvestigate, canSuppress } = {
  canInvestigate: usePermission('investigate_alert'),
  canSuppress: usePermission('suppress_alert'),
};
```

**Rule:** Never show disabled action buttons. If the current role cannot perform an action, the control does not render. This eliminates confusion and prevents permission-probing.

---

## Audit Log Schema

Every mutating action is written to the audit log. The audit log is append-only — records are never updated or deleted. Stored in PostgreSQL `audit_log` table and exportable as NDJSON.

```typescript
interface AuditLogEntry {
  audit_id: string;            // UUID v4
  timestamp: string;           // ISO 8601, UTC
  user_id: string;             // JWT sub claim
  analyst_id: string;          // Human-readable, e.g. "analyst_abhinav"
  role: Role;
  action: AuditAction;
  target_type: string;         // "alert" | "ip" | "asset" | "user" | "rule" | "session"
  target_id: string;           // ID of the affected resource
  target_detail?: string;      // Human-readable description
  outcome: 'success' | 'denied' | 'error';
  denial_reason?: string;      // If outcome === 'denied'
  ip_address: string;          // Client IP of the analyst
  user_agent: string;
  session_id?: string;         // Attack session related to this action
}

type AuditAction =
  | 'ALERT_INVESTIGATE'
  | 'ALERT_ESCALATE'
  | 'ALERT_SUPPRESS'
  | 'ALERT_CLOSE'
  | 'IP_BLOCK'
  | 'ASSET_ISOLATE'
  | 'PROCESS_KILL'
  | 'FILE_QUARANTINE'
  | 'CREDENTIAL_RESET'
  | 'RULE_CREATE'
  | 'RULE_MODIFY'
  | 'RULE_DELETE'
  | 'USER_CREATE'
  | 'USER_ROLE_CHANGE'
  | 'USER_DISABLE'
  | 'IOC_ADD'
  | 'IOC_DELETE'
  | 'SESSION_CLOSE'
  | 'DEMO_START'
  | 'DEMO_STOP'
  | 'LOGIN'
  | 'LOGOUT'
  | 'TOKEN_REFRESH';
```

**Example — IP Block:**
```json
{
  "audit_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "timestamp": "2026-03-05T12:27:55Z",
  "user_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "analyst_id": "analyst_abhinav",
  "role": "SOC_L2",
  "action": "IP_BLOCK",
  "target_type": "ip",
  "target_id": "185.231.44.11",
  "target_detail": "Attacker IP associated with session ATK-22 / APT29 campaign",
  "outcome": "success",
  "ip_address": "10.0.100.5",
  "user_agent": "ThreatSaga/1.0 (Chrome/120)",
  "session_id": "ATK-22"
}
```

**Example — Denied action (L1 attempting IP block):**
```json
{
  "audit_id": "b3d9a123-4567-890a-bcde-f01234567890",
  "timestamp": "2026-03-05T12:30:12Z",
  "analyst_id": "analyst_chen",
  "role": "SOC_L1",
  "action": "IP_BLOCK",
  "target_type": "ip",
  "target_id": "185.231.44.11",
  "outcome": "denied",
  "denial_reason": "IP_BLOCK requires SOC_L2 role minimum. Current role: SOC_L1",
  "ip_address": "10.0.100.8"
}
```

---

## Audit Log Queries

```sql
-- All actions by a specific analyst in the last 24h
SELECT * FROM audit_log
WHERE analyst_id = 'analyst_abhinav'
  AND timestamp > NOW() - INTERVAL '24 hours'
ORDER BY timestamp DESC;

-- All denied actions (permission probing detection)
SELECT analyst_id, role, action, COUNT(*) as denial_count
FROM audit_log
WHERE outcome = 'denied'
  AND timestamp > NOW() - INTERVAL '1 hour'
GROUP BY analyst_id, role, action
HAVING COUNT(*) > 3
ORDER BY denial_count DESC;

-- All actions related to an attack session
SELECT * FROM audit_log
WHERE session_id = 'ATK-22'
ORDER BY timestamp ASC;
```

---

*ThreatSaga RBAC Model v1.0 — 2026-03-05*
*All permission enforcement happens at the API layer. UI enforcement is supplementary UX only.*

# ThreatSage RBAC Rules (MVP)

## Clearance Levels

| Level | Role | Description |
|-------|------|-------------|
| A | Super Admin | Full platform access, audit logs, user management |
| B | Admin / SOC Manager | View all records, manage cases, manage incidents |
| C | Analyst (Standard) | View/triage alerts, view incidents, own training records |
| D | Analyst (Restricted) | Limited alert view, own training records only |
| E | Observer / Support | Read-only dashboard, onboarding info only |

## Access Matrix

| Resource | A | B | C | D | E |
|----------|---|---|---|---|---|
| Dashboard | ✅ | ✅ | ✅ | ✅ | ✅ (read-only) |
| Alerts — view all | ✅ | ✅ | ✅ | own dept only | ❌ |
| Alerts — change status | ✅ | ✅ | ✅ | ❌ | ❌ |
| Incidents — view | ✅ | ✅ | ✅ | ✅ | ❌ |
| Incidents — assign/escalate | ✅ | ✅ | ❌ | ❌ | ❌ |
| Cases — create | ✅ | ✅ | ❌ | ❌ | ❌ |
| Cases — view | ✅ | ✅ | assigned only | ❌ | ❌ |
| Audit Logs | ✅ | ❌ | ❌ | ❌ | ❌ |
| User Management | ✅ | ✅ | ❌ | ❌ | ❌ |
| Settings — platform | ✅ | ❌ | ❌ | ❌ | ❌ |
| Settings — own profile | ✅ | ✅ | ✅ | ✅ | ✅ |
| Training Records — own | ✅ | ✅ | ✅ | ✅ | ❌ |
| Training Records — all | ✅ | ✅ | ❌ | ❌ | ❌ |

## Enforcement Rules

1. **Server-side only** — frontend hides UI elements but backend MUST reject unauthorised requests with 403.
2. **Row-level filtering** — for resources with "own" or "dept only" access, the API filters results before returning. Never return all rows and let frontend filter.
3. **Audit on denial** — every 403 response creates an audit log entry with `result: "denied"`.
4. **Escalation path** — D-level analysts can request C-level access through their manager (B+). This is a manual process, not automated in MVP.

## JWT Token Structure

```json
{
  "sub": "user-id",
  "name": "Abhinav Kadam",
  "role": "A",
  "dept": "SOC",
  "iat": 1700000000,
  "exp": 1700086400
}
```

Token key: `ts_jwt`
Theme key: `ts_theme`
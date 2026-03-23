# ThreatSage API Endpoints (MVP)

Base URL: `/api/v1`

---

## Auth

| Method | Endpoint | Description | RBAC |
|--------|----------|-------------|------|
| POST | `/auth/login` | Email + password → JWT | Public |
| POST | `/auth/mfa/verify` | MFA code verification | Authenticated |
| POST | `/auth/logout` | Invalidate session | Authenticated |
| GET | `/auth/me` | Current user profile | Authenticated |

## Dashboard

| Method | Endpoint | Description | RBAC |
|--------|----------|-------------|------|
| GET | `/dashboard/summary` | Threat score, counts, sensor health, timeline | C+ |

## Alerts

| Method | Endpoint | Description | RBAC |
|--------|----------|-------------|------|
| GET | `/alerts` | List alerts (paginated) | C+ |
| GET | `/alerts/:id` | Alert detail | C+ |
| PATCH | `/alerts/:id` | Update status/assignment | C+ |

Query params for GET `/alerts`:
- `severity` — filter by severity level
- `status` — filter by status
- `source` — filter by source system
- `q` — full-text search
- `page` — page number (default: 1)
- `pageSize` — items per page (default: 25)
- `sortBy` — field to sort by (default: timestamp)
- `sortOrder` — `asc` or `desc` (default: desc)

## Incidents

| Method | Endpoint | Description | RBAC |
|--------|----------|-------------|------|
| GET | `/incidents` | List incidents (paginated) | C+ |
| GET | `/incidents/:id` | Incident detail + timeline | C+ |
| PATCH | `/incidents/:id` | Update status/assignment | B+ |

## Cases

| Method | Endpoint | Description | RBAC |
|--------|----------|-------------|------|
| GET | `/cases` | List cases (paginated) | C+ |
| GET | `/cases/:id` | Case detail | C+ |
| POST | `/cases` | Create case | B+ |
| PATCH | `/cases/:id` | Update case | B+ |

## Audit Logs

| Method | Endpoint | Description | RBAC |
|--------|----------|-------------|------|
| GET | `/audit` | List audit logs (paginated, read-only) | A only |

Query params: `page`, `pageSize`, `actorId`, `action`, `dateFrom`, `dateTo`

## Users

| Method | Endpoint | Description | RBAC |
|--------|----------|-------------|------|
| GET | `/users` | List users | B+ |
| GET | `/users/:id` | User detail | B+ (or self) |

---

## Response Format (standard)

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 25,
    "total": 142,
    "totalPages": 6
  }
}
```

## Error Format (standard)

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Insufficient clearance level"
  }
}

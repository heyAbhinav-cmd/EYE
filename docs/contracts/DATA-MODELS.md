# ThreatSage Data Models (v1)

These are the ONLY fields agents may use. Do not invent additional fields without a doc-change request.

---

## Alert

```typescript
interface Alert {
  id: string;
  timestamp: string;          // ISO 8601
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  title: string;
  description: string;
  source: string;             // e.g. "Suricata", "Zeek", "Wazuh", "Decoy"
  asset: string;              // affected host/IP
  status: 'new' | 'triaged' | 'escalated' | 'resolved' | 'false_positive';
  confidence: number;         // 0–100
  tags: string[];
  incidentId?: string;        // linked incident (if clustered)
  mitreTactics?: string[];    // e.g. ["TA0001", "TA0040"]
}
```

## Incident

```typescript
interface Incident {
  id: string;
  createdAt: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  alertCount: number;
  alertIds: string[];
  status: 'open' | 'investigating' | 'contained' | 'resolved' | 'closed';
  assignedTo?: string;        // userId
  timeline: TimelineEvent[];
}

interface TimelineEvent {
  timestamp: string;
  type: 'alert_added' | 'status_change' | 'comment' | 'assignment' | 'action';
  actorId: string;
  detail: string;
}
```

## Case

```typescript
interface Case {
  id: string;
  name: string;
  description: string;
  status: 'open' | 'in_progress' | 'pending_review' | 'closed';
  assignee: string;           // userId
  createdAt: string;
  updatedAt: string;
  incidentIds: string[];
  updates: CaseUpdate[];
  evidenceLinks: string[];
}

interface CaseUpdate {
  timestamp: string;
  authorId: string;
  content: string;
}
```

## Audit Log

```typescript
interface AuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorRole: 'A' | 'B' | 'C' | 'D' | 'E';
  action: string;             // e.g. "alert.status_change", "case.assign", "login"
  targetType: string;         // e.g. "alert", "case", "user"
  targetId: string;
  result: 'success' | 'denied' | 'error';
  metadata?: Record<string, unknown>;
}
```

## User Identity

```typescript
interface UserIdentity {
  id: string;
  name: string;
  email: string;
  roleLevel: 'A' | 'B' | 'C' | 'D' | 'E';
  department: string;
  avatarUrl?: string;
  lastLogin: string;
}
```

## Dashboard Summary

```typescript
interface DashboardSummary {
  threatScore: number;             // 0–100
  threatScoreTrend: 'up' | 'down' | 'stable';
  activeIncidents: number;
  criticalAlerts: number;
  totalAlerts24h: number;
  sensorHealth: SensorStatus[];
  alertsTimeline: TimelinePoint[];
}

interface SensorStatus {
  name: string;
  type: 'IDS' | 'endpoint' | 'decoy' | 'firewall';
  status: 'online' | 'degraded' | 'offline';
  lastSeen: string;
}

interface TimelinePoint {
  hour: string;               // "00:00", "01:00", etc.
  critical: number;
  high: number;
  medium: number;
  low: number;
}
```
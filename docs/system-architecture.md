# ThreatSaga — System Architecture
**Version:** 1.0
**Date:** 2026-03-05
**Scope:** Signal pipeline, component responsibilities, integration points, and simulation infrastructure.

---

## Overview

ThreatSaga is a five-layer signal pipeline. Raw sensor data enters at Layer 1 and arrives at the dashboard at Layer 5 as normalised, enriched, correlated events — delivered in real time over WebSocket.

```
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 1 — SENSORS                                              │
│  Suricata IDS │ Zeek Network │ Wazuh Agent │ Decoy VM System    │
│  CoffeeCommerce Attack Simulator                                │
└─────────────────────────────┬───────────────────────────────────┘
                              │ Raw logs / alerts (mixed formats)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 2 — SIGNAL NORMALISER                                    │
│  Schema translation → unified TelemetryEnvelope                 │
│  Deduplication │ Field extraction │ Validation                  │
└─────────────────────────────┬───────────────────────────────────┘
                              │ Normalised events (telemetry-contracts.md schema)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 3 — EVENT STORE                                          │
│  PostgreSQL (durable) + Redis (combat window, 4h TTL)           │
│  Event stream: Apache Kafka                                     │
└─────────────────────────────┬───────────────────────────────────┘
                              │ Event stream
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 4 — THREAT ENGINE                                        │
│  Risk scoring │ ATT&CK correlation │ Session tracking           │
│  Intruder Tracker │ Asset Risk Calculator │ Actor Matching      │
└─────────────────────────────┬───────────────────────────────────┘
                              │ Enriched events + derived events
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 5 — API + DELIVERY                                       │
│  REST API │ WebSocket stream │ RBAC enforcement                 │
│                                                                 │
│  ThreatSaga Dashboard (NIGHTWATCH UI)                           │
│  Triage Console │ IntruderPresenceMap │ Threat Intel Dashboard  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Layer 1 — Sensors

### Suricata IDS
- **Role:** Network intrusion detection. Inspects packet payloads against rule signatures.
- **Output format:** EVE JSON (`alert`, `flow`, `dns`, `http`, `tls` event types)
- **Integration:** Suricata writes EVE JSON to a Unix socket. The Signal Normaliser reads this socket continuously.
- **Key fields extracted:** `alert.signature_id` → MITRE technique mapping, `src_ip`, `dest_ip`, `proto`, `severity`

### Zeek Network Monitor
- **Role:** Passive network traffic analysis. Generates connection logs, DNS logs, SSL logs, and notice logs.
- **Output format:** TSV logs (Zeek log format) or JSON with Zeek plugin
- **Integration:** Zeek writes to log files. Normaliser tails these files via `inotify` (Linux) or polling.
- **Key fields extracted:** `conn.log` → asset mapping; `notice.log` → anomaly signals

### Wazuh Endpoint Agent
- **Role:** Host-based threat detection. Monitors processes, files, registry, and network connections on endpoints.
- **Output format:** JSON alerts sent to Wazuh Manager via encrypted channel.
- **Integration:** Wazuh Manager exposes a REST API (`GET /alerts`). Signal Normaliser polls at 2s intervals or subscribes to Wazuh's Rsyslog output.
- **Key fields extracted:** `agent.name` → `host`, `rule.id` → technique mapping, `data.win.eventdata.commandLine` → process command, `rule.level` → risk score

### Decoy VM System
- **Role:** High-confidence honeypot. Runs simulated services (SSH, SMB, RDP, web forms) that no legitimate internal user should ever access.
- **Output format:** Custom JSON events written to a shared log endpoint.
- **Integration:** Decoy system POSTs directly to the Signal Normaliser's HTTP ingest endpoint (`POST /ingest/decoy`).
- **Key property:** Any event from the decoy system represents confirmed attacker activity. Confidence is always ≥ 0.95.

### CoffeeCommerce Attack Simulator
- **Role:** Portfolio demonstration and training. Replays a scripted attack campaign against a simulated CoffeeCommerce e-commerce environment.
- **Output format:** Pre-recorded events in `mock-events.json`, replayed via the WebSocket simulator.
- **Integration:** The Demo Mode service streams mock events through the same WebSocket endpoint as live events. All events carry `data_source: 'simulation'`.
- **Key property:** Simulation events are visually distinguished in the UI (cyan colour family, `[SIM]` tags) but travel through the same schema and pipeline.

---

## Layer 2 — Signal Normaliser

The Signal Normaliser is a stateless transformation service. Its only job is to convert heterogeneous sensor formats into the canonical `TelemetryEnvelope` schema defined in `telemetry-contracts.md`.

### Responsibilities
1. **Schema translation:** Source-specific field mapping to canonical schema.
2. **Deduplication:** Events with identical `(sensor_id, timestamp, alert_id)` within a 30-second window are dropped.
3. **Validation:** Reject malformed events (see validation rules in `telemetry-contracts.md`). Quarantine unknown event types for review.
4. **MITRE technique mapping:** Suricata `signature_id` and Wazuh `rule.id` are looked up in a technique mapping table to populate the `technique` and `tactic` fields.
5. **Asset normalisation:** IP addresses are resolved to hostnames using an asset inventory lookup. Both `asset` (hostname) and `asset_ip` are populated.

### Technology
- **Language:** Python 3.11+ or Go 1.22+
- **Transport in:** Unix socket (Suricata), file tail (Zeek), HTTP poll (Wazuh), HTTP POST (Decoy VM)
- **Transport out:** Kafka topic `normalised-events`
- **Scaling:** Stateless — horizontally scalable. Deploy multiple instances with Kafka consumer group.

### MITRE Technique Mapping Table (excerpt)

| Source | Source ID | ATT&CK Technique | Tactic |
|--------|-----------|-----------------|--------|
| Suricata | SID 2100498 | T1566.001 | TA0001 |
| Suricata | SID 2019284 | T1055 | TA0004 |
| Wazuh | 5710 | T1110 | TA0006 |
| Wazuh | 92400 | T1059.001 | TA0002 |
| Wazuh | 87103 | T1071.001 | TA0011 |

---

## Layer 3 — Event Store

### PostgreSQL (Durable Storage)
- All normalised events are persisted to PostgreSQL for historical analysis, audit log queries, and report generation.
- Partitioned by `timestamp` (monthly partitions) for query performance.
- Retention policy: 90 days hot, 12 months cold (compressed).

**Key tables:**
```sql
-- All events, partitioned by month
events (
  event_id UUID PRIMARY KEY,
  event_type VARCHAR(32) NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  session_id VARCHAR(16),
  data_source VARCHAR(16) NOT NULL,
  payload JSONB NOT NULL
) PARTITION BY RANGE (timestamp);

-- Alert-specific indexed table for fast triage queries
alerts (
  alert_id VARCHAR(16) PRIMARY KEY,
  event_id UUID REFERENCES events(event_id),
  severity VARCHAR(16) NOT NULL,
  technique VARCHAR(16),
  asset VARCHAR(128),
  confidence FLOAT,
  threat_actor VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL,
  suppressed BOOLEAN DEFAULT FALSE
);

-- Session tracking
sessions (
  session_id VARCHAR(16) PRIMARY KEY,
  opened_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  attacker_ip INET,
  close_reason VARCHAR(32),
  total_assets_reached INT,
  decoy_triggers INT
);
```

### Redis (Combat Window)
- Last 4 hours of events kept in Redis for real-time queries without hitting PostgreSQL.
- Used by: `AttackMatrix` sparkline data, `OperationsCanvas` incident timeline, `IntruderPresenceMap` current session state.
- TTL: 4 hours (configurable). Key pattern: `session:{session_id}:events`.

### Apache Kafka (Event Stream)
- Kafka sits between the Normaliser and the Threat Engine, and between the Threat Engine and the WebSocket layer.
- Topics:
  - `normalised-events` — output of Signal Normaliser
  - `enriched-events` — output of Threat Engine (enriched + derived events)
  - `dashboard-stream` — filtered/throttled stream for WebSocket delivery

---

## Layer 4 — Threat Engine

### Risk Scorer
- Computes a risk score (0–100) per asset based on: number of active alerts, severity distribution, MITRE technique coverage, proximity to crown-jewel assets.
- Emits `asset_risk_update` events when score changes by ≥ 5 points.
- Recalculates every 30 seconds or on receipt of a new alert.

### ATT&CK Correlator
- Maintains a kill chain state machine per active session.
- Tracks which MITRE techniques have been observed, infers likely next techniques based on kill chain progression.
- Drives `AttackMatrix` Epsilon strip highlighting.

### Intruder Tracker
- Stateful service tracking active attacker sessions.
- Fuses `intruder_movement`, `decoy_trigger`, and `endpoint_event` events into a unified session graph.
- Emits `session_open`, `session_close`, and updates to `IntruderPresenceMap` node/edge state.
- Signal-loss detection: if no movement event in 120s, downgrades confidence. After 300s, marks session as `silent`.

### Threat Actor Matcher
- Compares observed TTPs against a database of known threat actor profiles.
- Emits `threat_actor_match` events when confidence exceeds 0.60.
- Updates `ThreatActorPanel` (Delta zone) in real time.

---

## Layer 5 — API + Delivery

### REST API

| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/v1/alerts` | GET | Paginated alert list with filters | Bearer JWT |
| `/api/v1/alerts/{id}` | GET | Single alert detail | Bearer JWT |
| `/api/v1/alerts/{id}/action` | POST | Investigate / escalate / suppress | Bearer JWT, L2+ |
| `/api/v1/sessions` | GET | Active attack sessions | Bearer JWT |
| `/api/v1/sessions/{id}` | GET | Session detail with graph | Bearer JWT |
| `/api/v1/assets` | GET | Asset inventory with risk scores | Bearer JWT |
| `/api/v1/ioc` | GET | IOC feed | Bearer JWT |
| `/api/v1/actors` | GET | Threat actor profiles | Bearer JWT |
| `/api/v1/demo/start` | POST | Start Demo Mode replay | Bearer JWT, Admin |
| `/api/v1/demo/stop` | POST | Stop Demo Mode | Bearer JWT, Admin |

### WebSocket Stream

**Endpoint:** `wss://{host}/ws/events`

**Authentication:** JWT in `Authorization: Bearer {token}` header on the HTTP upgrade request. Connection rejected if token invalid or expired.

**Protocol:**
- Server sends `WSMessage` objects (see `telemetry-contracts.md`) as JSON text frames.
- Client sends `{ "type": "ping" }` to confirm liveness.
- Server sends `{ "type": "heartbeat", "sequence": n }` every 5 seconds.
- On reconnect, client sends `{ "type": "resume", "last_sequence": n }` — server replays missed events from `dashboard-stream` Kafka offset.

---

## Portfolio / Simulation Infrastructure

### mock-events.json

A pre-recorded JSON array of events covering the full CoffeeCommerce attack scenario. Events are time-indexed relative to a `T+0` start point, allowing the simulator to replay them at any speed multiplier.

```json
[
  {
    "relative_time_seconds": 0,
    "event": { ...AlertEvent with data_source: "simulation" }
  },
  {
    "relative_time_seconds": 45,
    "event": { ...IntruderMovementEvent with data_source: "simulation" }
  }
]
```

### WebSocket Simulator

A lightweight Node.js service (`tools/ws-simulator.js`) that:
1. Loads `mock-events.json`
2. Opens a WebSocket server on `ws://localhost:8080/ws/events`
3. Replays events at configurable speed (default 1x, supports 2x, 5x, 10x for demos)
4. Accepts `{ "type": "pause" }` and `{ "type": "resume" }` control messages

**Start command:**
```bash
node tools/ws-simulator.js --speed 2 --scenario coffeecommerce
```

This proves the full pipeline is functional — every UI component behaves identically against simulated and real data, because both use the same schema.

---

## Technology Stack Summary

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Sensor integration | Python 3.11 / Go 1.22 | Performance for high-throughput log processing |
| Message broker | Apache Kafka | Ordered, replayable event stream |
| Durable storage | PostgreSQL 16 | Relational audit trails, JSONB for flexible payloads |
| Combat window cache | Redis 7 | Sub-millisecond read for real-time dashboard queries |
| API | FastAPI (Python) / Gin (Go) | High-throughput REST + WebSocket support |
| Dashboard | React 18, TypeScript, Framer Motion, D3.js | Per CLAUDE.md tech stack |
| Auth | JWT (RS256 asymmetric) | Stateless, verifiable without DB round-trip |
| Demo simulator | Node.js | Minimal runtime for WebSocket replay |

---

*ThreatSaga System Architecture v1.0 — 2026-03-05*

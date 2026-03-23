# ThreatSage Training Engine Specification (TES)
Version: 1.0  
Date: 2026-03-05  
Status: Implementation-ready (Portfolio-first)

---

## 1. Purpose

The Training Engine turns ThreatSage from a SOC dashboard into a **SOC training + evaluation platform**.

It must:
- create **training roles** (trainee variants of L1/L2/IC)
- run **attack scenarios** using simulated telemetry
- track trainee actions + collaboration behavior
- score performance and generate **grades + reports**
- enforce RBAC (trainee sees only their records; B+ sees all)

Training Engine is a **sandbox**: same UI, simulated events, strict evaluation.

---

## 2. Non-Negotiable Principles

### 2.1 Human Authority Model
AI is a reasoning tool; it must **not execute enforcement** actions.
AI may recommend investigation steps, but actions require a human click/approval.

### 2.2 Mode Separation
ThreatSage has three modes:
- REAL (production telemetry)
- DEMO (simulation replay, no scoring)
- TRAINING (simulation + scoring + role restrictions)

Training Mode uses `mode=TRAINING` in all sessions and events.

### 2.3 Source of Truth
Event schemas MUST follow `docs/telemetry-contracts.md` exactly.

---

## 3. High-Level Architecture

Sensors (mock scripts)
   ↓
Scenario Runner (event timeline)
   ↓
WebSocket Gateway
   ↓
ThreatSage UI (TRAINING badge)
   ↓
Action Tracker (logs trainee actions)
   ↓
Evaluator (rubric scoring)
   ↓
Training Records + Report Generator

Training Engine reuses:
- Demo simulation streaming
- Event normalizer (if present)
- Dashboard modules (alerts/incidents/cases/messages)

---

## 4. Core Modules

### 4.1 Scenario Library
A versioned library of training scenarios.

Each scenario includes:
- narrative + objectives
- event timeline script (JSON)
- scoring rubric
- allowed roles (TRAIN_L1 / TRAIN_L2 / TRAIN_IC)

### 4.2 Role Templates (Training RBAC)
Defines what a trainee is allowed to do during a session.

Training roles are **not the same** as production roles:
- TRAIN_L1 can triage + escalate
- TRAIN_L2 can investigate + contain (with approval chain if configured)
- TRAIN_IC can coordinate + approve containment

### 4.3 Training Session Runner
Starts a session and streams events to the UI via WebSocket.

Responsibilities:
- initialize `training_session`
- load scenario timeline
- inject telemetry events in real-time
- apply simulation flags (e.g., `[SIM]` badges)

### 4.4 Action Tracker
Captures trainee actions across the UI (alerts, incidents, cases, messages, approvals).

Every action becomes a structured record tied to the training session.

### 4.5 Evaluator + Grading
Scores performance using metrics:
- Accuracy
- Process
- Speed
- Communication

Produces:
- total score (0–100)
- grade letter (A/B/C/D/F)
- explanation + improvement tips
- timeline replay links

### 4.6 Training Reports
A generated “post-run” report:
- scorecard by metric
- action timeline
- missed objectives
- rule violations (e.g., blocked IP without approval)

---

## 5. Data Model (Minimum Tables)

### 5.1 `training_scenarios`
- scenario_id (string, unique)
- name
- version (semver: 1.0.0)
- difficulty (1–5)
- tags (array)
- narrative (string)
- objectives (array of strings)
- event_script_ref (path or id)
- rubric_ref (path or id)
- status (draft | approved | deprecated)
- created_by
- approved_by
- created_at
- updated_at

### 5.2 `training_role_templates`
- role_id (TRAIN_L1 | TRAIN_L2 | TRAIN_IC)
- allowed_actions (array)
- restricted_actions (array)
- approval_chain (array of { action_type, approver_role })
- notes

### 5.3 `training_sessions`
- training_session_id
- scenario_id
- trainee_user_id
- training_role_id
- mode = TRAINING
- started_at
- ended_at
- final_score (0–100)
- grade (A|B|C|D|F)
- status (running | completed | aborted)

### 5.4 `training_actions`
- training_session_id
- timestamp
- actor_user_id
- actor_role_id
- action_type
- target_type (alert|incident|case|ip|asset|message|approval)
- target_id
- metadata (json)
- outcome (success|denied|failed)

### 5.5 `training_scores`
- training_session_id
- metric (Accuracy|Process|Speed|Communication)
- score (0–100)
- notes

### 5.6 `training_audit`
- training_session_id
- timestamp
- event (SESSION_START|SESSION_END|RULE_VIOLATION|APPROVAL_GRANTED|APPROVAL_DENIED)
- payload (json)

---

## 6. Action Types (Standardized)

Allowed action types (examples):
- ACK_ALERT
- ESCALATE_ALERT
- CREATE_CASE
- ASSIGN_CASE
- ADD_NOTE
- LINK_EVIDENCE
- REQUEST_APPROVAL
- APPROVE_ACTION
- DENY_ACTION
- BLOCK_IP
- ISOLATE_HOST
- SUPPRESS_ALERT
- CLOSE_INCIDENT
- SEND_MESSAGE
- MENTION_USER

All UI modules must emit these actions into the Action Tracker in TRAINING mode.

---

## 7. Evaluation + Grades

### 7.1 Metrics (0–100 each)
- Accuracy: correct identification and correct containment target
- Process: followed chain-of-command, created case, documented evidence
- Speed: time-to-acknowledge + time-to-escalate + time-to-contain
- Communication: correct use of Messages/Groups + relevant @mentions + handoffs

### 7.2 Final Score
`final_score = weighted average`

Default weights:
- Accuracy 35%
- Process 30%
- Speed 20%
- Communication 15%

### 7.3 Grade Boundaries
- A: 90–100
- B: 80–89
- C: 70–79
- D: 60–69
- F: < 60

---

## 8. RBAC Rules (Training)

### Visibility:
- Trainee (any level): may view **only their own** training sessions, scores, reports.
- B-level and above (Instructor/Admin): may view **all** training sessions and reports.
- D-level observers: view only aggregate anonymized stats (optional).

### Scenario Management:
- A (Admin): create/approve/deprecate scenarios + edit rubrics
- B (Instructor): create drafts + propose updates
- C/D: cannot edit scenarios, only run

---

## 9. UI Screens (Routes)

### 9.1 `/training`
Landing dashboard:
- “Start Training”
- “My Sessions”
- “Scenario Library”
- “Leaderboards” (optional)

### 9.2 `/training/scenarios`
Scenario list with filters:
- difficulty, tags, MITRE tactic labels
- status (approved only visible to trainees)

### 9.3 `/training/session/new`
Start session wizard:
- Choose Scenario
- Choose Role (TRAIN_L1 / TRAIN_L2 / TRAIN_IC)
- Mode: TRAINING (fixed)
- Start button

### 9.4 `/training/session/:id/live`
Live session view:
- same main dashboard experience
- TRAINING badge + timer + objectives chip
- role restriction enforcement (buttons disabled if not allowed)

### 9.5 `/training/session/:id/report`
Report view:
- grade + final score
- metric breakdown
- timeline replay
- missed objectives
- rule violations
- improvement suggestions

---

## 10. WebSocket / API Contracts (Portfolio MVP)

### 10.1 Start Training Session
`POST /api/v1/training/sessions/start`
Body:
- scenario_id
- role_id

Returns:
- training_session_id
- ws_channel

### 10.2 End Training Session
`POST /api/v1/training/sessions/:id/end`

### 10.3 WebSocket Stream (TRAINING)
WS message types:
- telemetry_event (from scenario script)
- training_state (objectives, time remaining)
- evaluation_hint (optional, low frequency, no enforcement)

All telemetry_event payloads must match `TelemetryEnvelope` from telemetry-contracts.md.

---

## 11. Role Restrictions (Enforcement)

In TRAINING mode:
- UI must disable forbidden actions (front-end)
- Backend must enforce forbidden actions (server-side)

If a forbidden action is attempted:
- log as `RULE_VIOLATION`
- optionally deduct score (rubric-driven)

---

## 12. Portfolio MVP Scope (First Delivery)

MVP must include:
- 1 approved scenario: CoffeeCommerce ATK-22
- training session runner (streams events)
- action tracker for 8 key actions:
  ACK_ALERT, ESCALATE_ALERT, CREATE_CASE, ADD_NOTE,
  REQUEST_APPROVAL, APPROVE_ACTION, BLOCK_IP, SEND_MESSAGE
- evaluator with 4 metrics + grade boundaries
- report page with score + timeline

Optional later:
- scenario editor UI
- leaderboards
- multi-scenario library

---

## 13. Implementation Notes

- Training Mode must clearly show `[TRAINING]` and `[SIM]` markers.
- AI must not auto-execute enforcement actions.
- All training data must be stored with RBAC constraints.
- All scoring logic must be deterministic (no “random” AI grading).

---

# End of Document
ThreatSage Training Engine Specification v1.0
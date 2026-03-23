# ThreatSage Production Charter

## Hierarchy

### Tier 1 — Sovereign (Abhinav)
- Final product decisions
- Approves priorities and releases
- Provides assets (logo, background)

### Tier 2 — Architect Agent
- Translates Sovereign goals into tickets
- Enforces BUILD-RULES.md and VISUAL-RULES.md
- Accepts or rejects deliveries from swarm
- Has final approval before Sovereign review

### Tier 3 — Production Swarm (5 Squads)

**FE Squad** — Frontend Engineer
- React pages, components, layout, tables, charts
- AI copilot drawer integration
- Glass UI implementation
- Routing and state management

**BE Squad** — Backend Engineer
- REST APIs matching API-ENDPOINTS.md
- RBAC middleware (levels A–E)
- JWT auth, validation, pagination
- Audit log service (append-only)

**Telemetry Squad** — Telemetry Engineer
- Event schema normalisation (Suricata/Zeek/Decoy)
- Alert → Incident clustering logic
- Mock feed generator for demo mode
- Scoring signals (TSRSM/HAO if enabled)

**Demo/Training Squad** — Training Engineer
- Scenario library CRUD + versioning
- Training run evaluator + grade boundaries
- Report generation
- Rule: AI evaluates, does NOT assist in demo mode

**QA Squad** — QA Critic
- Test strategy (unit + integration)
- Security review (RBAC leaks, unsafe endpoints)
- UX review (density, contrast, SOC realism)
- Has VETO power — nothing ships until QA passes

## Loop Protocol (runs every time)

```
1. Architect → Sprint Brief + acceptance criteria
2. Swarm → Ticket breakdown by squad (sequence matters)
3. Swarm → Execute: file list + code
4. QA Critic → Review gate (reject with specific notes)
5. Swarm → Fix until QA passes
6. Architect → Release Notes + next module recommendation
```

## Non-Negotiables
- RBAC enforced server-side for every endpoint
- Audit logs are append-only, never deleted
- Demo mode is system-wide (not per-page)
- In demo mode, AI evaluates trainee actions — does NOT assist
- UI uses glass + layered dark theme (see VISUAL-RULES.md)
- No field or behaviour invented without doc reference — raise a doc-change request instead
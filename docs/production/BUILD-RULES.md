# ThreatSage Build Rules

## Tech Stack
- Frontend: React + Vite + TypeScript + TailwindCSS
- Charts: Recharts
- Backend: Node.js / Express (or FastAPI — Architect decides)
- Auth: JWT with RBAC levels A–E
- Database: PostgreSQL (or SQLite for MVP)

## Repository Structure

```
frontend/
  src/
    layout/          → AppShell, Sidebar, Topbar
    components/      → GlassCard, DataTable, ChartCard, AIDrawer
    pages/           → Dashboard, Alerts, Incidents, Cases, Settings
    assets/          → logo.png, background.png
    mocks/           → mock-data.json
    styles/          → theme.css
```

- Single AppShell wrapper with nested routes
- All pages render inside AppShell's main content area
- AI Copilot drawer lives in AppShell (right side), available on every page

## Code Rules
- TypeScript strict mode — no `any` types
- Components are functional with hooks
- Reusable components go in `components/`, page-specific ones stay in `pages/`
- Import paths use `@/` alias (configured in vite.config.ts + tsconfig.json)
- No inline styles — use Tailwind classes or theme.css variables

## Security Rules
- RBAC enforced server-side for every endpoint (never trust frontend)
- Training records visibility:
  - Level C/D/E: own records only
  - Level A/B: all records
- Audit logs are append-only — no update/delete endpoints
- JWT tokens stored in httpOnly cookies (not localStorage)

## UX Rules
- Dark theme default with light toggle (persisted in localStorage)
- Glass panels on every card/widget (see VISUAL-RULES.md)
- Dense SOC tables — not SaaS marketing card layouts
- Right-slide AI panel present across all major pages
- Every page must have: loading state, empty state, error state

## Definition of Done (every feature)

A feature is NOT done unless ALL of these exist:
1. UI wired with real data shape (or mock pack)
2. API endpoint implemented + RBAC middleware applied
3. Audit log event emitted for privileged actions
4. Unit tests added (minimum: happy path + auth failure)
5. Loading, empty, and error states implemented
6. QA Critic has reviewed and approved

## No Guessing Rule
If a field, behaviour, or endpoint isn't defined in the contracts:
- Do NOT invent it silently
- Create a doc-change request noting what's missing
- Architect decides before implementation continues
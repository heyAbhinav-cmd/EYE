# ThreatSage Sprint Backlog (MVP)

## Build Order: Foundation → Dashboard → Alerts → Incidents → Cases → Reports → Settings

---

## P0 — Foundation (must ship first)

| # | Squad | Task | Files |
|---|-------|------|-------|
| 1 | FE | Set up Vite + TS + Tailwind + Recharts project | `package.json`, `vite.config.ts`, `tsconfig.json`, `tailwind.config.ts` |
| 2 | FE | Import logo + background into assets folder | `src/assets/logo.png`, `src/assets/background.png` |
| 3 | FE | Create theme.css with CSS variables (colours, glass styles) | `src/styles/theme.css` |
| 4 | FE | Build GlassCard component | `src/components/GlassCard.tsx` |
| 5 | FE | Build BackgroundLayer (image + dark overlay) | `src/layout/BackgroundLayer.tsx` |
| 6 | FE | Build AppShell (sidebar + topbar + main + AI drawer slot) | `src/layout/AppShell.tsx` |
| 7 | FE | Build Sidebar with nav items + active state (red glow) | `src/layout/Sidebar.tsx` |
| 8 | FE | Build Topbar (search + notifications + profile) | `src/layout/Topbar.tsx` |
| 9 | FE | Build AIDrawer shell (right slide panel) | `src/components/AIDrawer.tsx` |
| 10 | FE | Create mock-data.json with alerts, incidents, cases, dashboard summary | `src/mocks/mock-data.json` |
| 11 | BE | Set up Express/FastAPI project with RBAC middleware stub | `backend/` |
| 12 | BE | Create audit log service (append-only) | `backend/services/audit.ts` |

**Gate**: QA reviews AppShell layout, glass rendering, background visibility, sidebar navigation.

---

## P1 — Dashboard

| # | Squad | Task | Files |
|---|-------|------|-------|
| 13 | FE | Dashboard page with 4 widget slots in glass cards | `src/pages/Dashboard.tsx` |
| 14 | FE | Threat Score widget (big number + trend) | `src/components/ThreatScore.tsx` |
| 15 | FE | Active Incidents widget (mini table) | `src/components/ActiveIncidents.tsx` |
| 16 | FE | Alerts Timeline chart (Recharts area chart) | `src/components/AlertsTimeline.tsx` |
| 17 | FE | Sensor Health grid (status cards) | `src/components/SensorHealth.tsx` |
| 18 | BE | `GET /api/dashboard/summary` endpoint | `backend/routes/dashboard.ts` |
| 19 | QA | Dashboard review: density, contrast, glass, loading/empty/error states | — |

**Gate**: QA approves before moving to Alerts.

---

## P2 — Alerts

| # | Squad | Task | Files |
|---|-------|------|-------|
| 20 | FE | Alerts page with DataTable + severity filters + search | `src/pages/Alerts.tsx` |
| 21 | FE | Alert detail drawer (slide-in panel) | `src/components/AlertDetail.tsx` |
| 22 | BE | `GET /api/alerts` with pagination, filter, search | `backend/routes/alerts.ts` |
| 23 | BE | RBAC rules for alert visibility | `backend/middleware/rbac.ts` |
| 24 | BE | Audit log for alert status changes | `backend/services/audit.ts` |
| 25 | QA | Alerts review: table density, RBAC enforcement, filter UX | — |

---

## P3 — Incidents (after Alerts)

| # | Squad | Task |
|---|-------|------|
| 26 | Telemetry | Alert → Incident clustering logic |
| 27 | FE | Incidents table + timeline view |
| 28 | BE | `GET /api/incidents` + `GET /api/incidents/:id` |

## P4 — Cases + Reports (after Incidents)

| # | Squad | Task |
|---|-------|------|
| 29 | FE | Case assignment UI + comments |
| 30 | BE | `POST /api/cases` + `PATCH /api/cases/:id` |
| 31 | Demo | Demo mode report generator + grade boundaries |

## P5 — Settings + Audit Logs (last)

| # | Squad | Task |
|---|-------|------|
| 32 | FE | Settings page (theme toggle, profile) |
| 33 | FE | Audit Logs page (read-only table) |
| 34 | BE | `GET /api/audit` endpoint |
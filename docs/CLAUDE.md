# ThreatSaga — Prime Directive

## Identity
ThreatSaga is a premium, enterprise-grade SOC (Security Operations Centre) platform.
It must feel like a high-end intelligence agency dashboard — minimal, glassmorphic,
and high-performance.

## Design DNA
- **Background:** Deep dark (#020408) with layered glass/blur panels
- **Accent system:** Cyan (#00E5FF) and Electric Blue (#2979FF) for interactive elements
- **Typography:** Inter for UI, JetBrains Mono for code/data
- **Motion:** Micro-expressive — subtle, purposeful, never decorative
- **Layout:** Intent-Based UI — the interface adapts to what the analyst is doing
- **Glass layers:** 20-40% backdrop-blur, subtle border glow (#ffffff08)
- **Watermark:** "Abhinav Kadam" — subtle, lower-right on key screens

## Quality Bar
- Every screen must pass the "would a CISO pay £50k/year for this" test
- No generic AI aesthetics — no gradient vomit, no rounded-everything, no stock patterns
- Contrast ratio: minimum WCAG AA (4.5:1 for text, 3:1 for large text)
- Performance: every animation must run at 60fps, no layout thrash

## Hierarchy
- The Sovereign (Abhinav) sets direction. The Architect executes via AI orchestration.
- The Critic Agent has veto power over any visual output that looks "generic AI."
- All design decisions must trace back to a user need or the Prime Directive.

## Tech Stack (Frontend)
- React 18+ with TypeScript
- Tailwind CSS + custom design tokens
- Framer Motion for animations
- D3.js for threat visualisations
- Component structure: components/ui → components/layout → pages

## File Conventions
- Components: PascalCase (e.g., ThreatDashboard.tsx)
- Design tokens: kebab-case JSON (e.g., color-accent-cyan.json)
- Agent outputs go to: docs/agent-outputs/
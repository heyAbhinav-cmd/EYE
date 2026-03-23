# ThreatSaga Design Token System

## Colour Palette
| Token                  | Hex       | Usage                              |
|------------------------|-----------|------------------------------------|
| --ts-bg-primary        | #020408   | Main background                    |
| --ts-bg-surface        | #0A0F1A   | Card/panel backgrounds             |
| --ts-bg-elevated       | #111827   | Elevated panels, modals            |
| --ts-accent-cyan       | #00E5FF   | Primary interactive, active states |
| --ts-accent-blue       | #2979FF   | Secondary interactive, links       |
| --ts-accent-amber      | #FFB300   | Warnings, medium severity          |
| --ts-accent-red        | #FF1744   | Critical alerts, high severity     |
| --ts-accent-green      | #00E676   | Success, low severity, resolved    |
| --ts-text-primary      | #F1F5F9   | Headings, primary content          |
| --ts-text-secondary    | #94A3B8   | Labels, descriptions               |
| --ts-text-muted        | #475569   | Disabled, placeholder              |
| --ts-border-subtle     | #ffffff08 | Glass panel borders                |
| --ts-border-active     | #00E5FF33 | Focused/active element borders     |

## Spacing Scale (8px base)
| Token    | Value | Usage                   |
|----------|-------|-------------------------|
| --ts-1   | 4px   | Tight inline spacing    |
| --ts-2   | 8px   | Default element gap     |
| --ts-3   | 12px  | Between related items   |
| --ts-4   | 16px  | Section inner padding   |
| --ts-6   | 24px  | Card padding            |
| --ts-8   | 32px  | Section gaps            |
| --ts-12  | 48px  | Major section dividers  |

## Glass Effect Formula
```css
.ts-glass-panel {
  background: rgba(10, 15, 26, 0.7);
  backdrop-filter: blur(40px);
  border: 1px solid rgba(255, 255, 255, 0.03);
  box-shadow: 0 0 30px rgba(0, 229, 255, 0.03);
}
```

## Typography
| Role        | Font           | Size  | Weight | Tracking |
|-------------|----------------|-------|--------|----------|
| Display     | Inter          | 32px  | 700    | -0.02em  |
| Heading     | Inter          | 24px  | 600    | -0.01em  |
| Subheading  | Inter          | 18px  | 600    | 0        |
| Body        | Inter          | 14px  | 400    | 0        |
| Caption     | Inter          | 12px  | 400    | 0.02em   |
| Code/Data   | JetBrains Mono | 13px  | 400    | 0        |

## Motion Principles
- Entrance: fade-in + translateY(8px), 200ms ease-out
- Exit: fade-out, 150ms ease-in
- Hover: scale(1.02), 100ms
- Data transitions: 300ms ease-in-out (never instant)
- Loading: subtle pulse on accent-cyan, 1.5s infinite
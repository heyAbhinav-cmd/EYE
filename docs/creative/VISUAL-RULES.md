# ThreatSage Visual Rules

## Branding

- Logo: ThreatSage / TS mark
- Logo placement: top-left in Sidebar, centre on Login, header on exported reports
- Logo colour: red gradient on dark

## Colour Palette

### Base Surfaces (layered dark — NOT flat black)
```css
--bg-base:     #020408;     /* deepest background */
--bg-panel:    #0b0f15;     /* card/panel background */
--bg-hover:    #131821;     /* hover state */
--bg-elevated: #1a1f2e;     /* elevated elements */
```

### Threat Accent Colours
```css
--critical:    #ff2b2b;
--high:        #ff6a00;
--medium:      #ffc400;
--low:         #4da6ff;
--info:        #9aa3b2;
```

### Text
```css
--text-primary:   #e8eaed;
--text-secondary: #8b95a5;
--text-muted:     #555e6e;
```

### Red Brand Accent
```css
--accent:         #ff2b2b;
--accent-glow:    rgba(255, 43, 43, 0.3);
```

## Background Layout (4 layers)

```
Layer 1: Background image (red-black ThreatSage theme)
Layer 2: Dark gradient overlay — rgba(0,0,0,0.55)
Layer 3: Glass UI container (AppShell)
Layer 4: Widgets and graphs
```

The background image must always remain subtly visible. Never use a pure solid background that covers it completely.

## Glass Panel Style (GlassCard)

```css
.glass-card {
  background: rgba(20, 20, 25, 0.65);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 14px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
}
```

## Sidebar

- Position: left, vertical, fixed
- Style: glass (same as panels)
- Width: 240px (expanded), 64px (collapsed)
- Menu items:
  - Dashboard
  - Alerts
  - Incidents
  - Cases
  - Intruder Live
  - Threat Intel
  - Servers
  - Deception
  - Identity & Access
  - Reports
  - Audit Logs
  - Settings
- Active item: red glow left border + slightly brighter background
- Logo at top

## Topbar

- Height: 56px
- Contains: search input, notification bell, user avatar + name
- Glass style, sits above main content

## AI Copilot Panel (Right Drawer)

- Position: right side, slides in/out
- Width: 380px
- Glass style
- Contents: AI analysis, suggested response, threat explanation, MITRE mapping
- Toggle button visible on Topbar

## Chart Styling

- Charts sit inside GlassCard containers
- Line/area charts use glow effect: `filter: drop-shadow(0 0 4px var(--critical))`
- Chart colours follow threat accent palette
- Axis labels use `--text-secondary`
- Grid lines use `rgba(255,255,255,0.04)`

## Table Styling

- Dense rows (36px height)
- Alternating row backgrounds: `--bg-panel` and `--bg-base`
- Severity badges: coloured pill with threat accent colour
- Hover: `--bg-hover`
- No heavy borders — use subtle bottom border `rgba(255,255,255,0.04)`

## Login Page

- Full-screen background image
- Centre glass card (420px wide)
- Contents: logo, "ThreatSage" title, email field, password field, login button
- Login button: red gradient, hover glow
- Footer text: "Secure SOC Command Centre"

## Things to AVOID
- Flat black backgrounds with no depth
- Empty pages with no widgets
- SaaS marketing-style card dashboards
- Generic fonts (Arial, Inter, Roboto)
- Purple/blue gradient default themes
- Low-density layouts
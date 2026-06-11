# EchoField Design System

Aligned with Echo marketing: calm, operational, AI-native enterprise SaaS.

---

## Principles

1. **Whitespace is a feature** — prefer breathing room over boxing content
2. **Depth through shadow, not borders** — borders are `rgba(15,23,42,0.07)` max
3. **One primary blue** — actions and links use brand blue, not orange
4. **Color sparingly** — status only (recording red, success teal, warning amber)
5. **Typography does hierarchy** — size and weight before color and caps

---

## Color tokens

| Token | Value | Use |
|-------|-------|-----|
| `--color-bg` | `#e8eef6` | Page canvas |
| `--color-surface` | `#ffffff` | Cards, nav, inputs |
| `--color-raised` | `#f4f7fb` | Subtle fills, table hover |
| `--color-text` | `#0f172a` | Primary copy |
| `--color-muted` | `#5b6578` | Body secondary |
| `--color-faint` | `#8b95a8` | Metadata |
| `--color-ember` | `#3d6fd9` | **Primary brand / CTA** (legacy name) |
| `--color-verify` | `#0d9488` | Success, on-site |
| `--color-record` | `#e11d48` | Live recording only |
| `--color-warn` | `#d97706` | Review needed, compliance |
| `--color-info` | `#3d6fd9` | AI / informational |

Background gradient (body): soft blue radial at top, optional teal accent corner.

---

## Typography

| Level | Class / component | Spec |
|-------|-------------------|------|
| Overline | `.text-overline` / `SectionLabel` | 11px, 600, +0.12em tracking, brand blue, uppercase |
| Page title | `PageHeader` | Bricolage 28–32px, bold, tight tracking |
| Section title | `.text-section-title` | Bricolage 18px bold |
| Card title | `font-semibold text-sm` | Instrument Sans |
| Body | `text-sm text-muted` | 14px, relaxed leading |
| Metadata | `text-xs text-faint` | Timestamps, IDs |

**Fonts:** Bricolage Grotesque (display), Instrument Sans (UI), JetBrains Mono (data).

---

## Spacing

| Context | Value |
|---------|-------|
| Page section gap | `space-y-8` |
| Card padding | `p-5` (20px) |
| Panel header | `px-5 py-4` |
| Table cell | `px-5 py-4` |
| Dashboard grid gap | `gap-6` |

---

## Radius & elevation

| Element | Radius | Shadow |
|---------|--------|--------|
| Cards | `1.25rem` (`--radius-card`) | `--shadow-card` |
| Card hover | — | `--shadow-card-hover` |
| Buttons | `rounded-full` (pill) | Primary: blue glow |
| Inputs | `0.875rem` | Focus ring: blue 12% |
| Badges | `rounded-full` | — |

---

## Components

### Button
- **Primary:** brand blue, white text, pill, soft shadow
- **Secondary:** white surface, hairline border
- **Ghost:** no border, raised hover

### Card
- White surface, hairline border, soft shadow
- Optional `hover` prop for interactive tiles

### Input
- `Input` component / `.input-field`
- 44px height, focus ring

### Badge
- Pill, semantic tone backgrounds at 10% opacity

### PageHeader
- Overline + title + description + optional action slot

### AiInsight
- Light blue gradient panel for AI-generated content
- No neon, no sparkles — operational trust

### Table (modern)
- Class `table-modern` on `<table>`
- No vertical gridlines
- Row hover background
- Hidden row actions until `:hover`

---

## AI design language

**Do:**
- Summaries in `AiInsight` panels
- “AI insights” / “Opportunity feed” section labels
- Confidence and revenue as monospace metadata

**Don’t:**
- Glowing gradients, chat bubbles, robot icons
- Purple “AI slop” palettes
- Animated sparkles on load

---

## Mobile (technician)

- Glass header: `bg-surface/90 backdrop-blur-xl`
- Touch targets: buttons `min-h-[52px]` on primary actions
- Full-width cards with `rounded-2xl`
- Safe area: `safe-top`, `safe-bottom`

---

## File reference

| File | Role |
|------|------|
| `app/globals.css` | Tokens, utilities, table, input |
| `components/ui/index.tsx` | Primitives |
| `components/AppNav.tsx` | Global chrome |
| `components/dashboard/*` | Operations patterns |

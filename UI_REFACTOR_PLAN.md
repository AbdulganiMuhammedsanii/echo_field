# EchoField UI Refactor Plan

Prioritized implementation roadmap. **Phase 1 completed** in this pass.

---

## Phase 1 — Foundation & dashboard (done)

- [x] Light Echo token system (`globals.css`)
- [x] UI primitives: pill buttons, Input, PageHeader, AiInsight, PanelHeader
- [x] AppNav: glass bar, pill nav, EchoField branding
- [x] Dashboard mission control layout
- [x] Commercial Watchlist component
- [x] AI Insights panel + revenue metric
- [x] Technician table modernization
- [x] Panel spacing and card refinement
- [x] Call review: PageHeader + AI summary
- [x] Audio player primary button → brand blue
- [x] Documentation: audit, system, plan

---

## Phase 2 — Remaining surfaces (next)

| Priority | Task | Files |
|----------|------|-------|
| P0 | Landing page full Echo hero (light, voice cards pattern) | `app/page.tsx` |
| P0 | Technician panels spacing pass | `GeofencePanel`, `RecordingPanel`, `ResultsPanel`, `JobList` |
| P1 | Job detail page → CRM layout | `components/dashboard/JobDetail.tsx` |
| P1 | Settings forms → Stripe-style | `components/settings/*` |
| P1 | RoleGuard / empty states polish | `components/RoleGuard.tsx` |
| P2 | Transcript reader typography | `components/calls/Transcript.tsx` |
| P2 | Toast position + spring on mobile | `components/Toast.tsx` |
| P2 | Manifest theme colors + icons refresh | `app/manifest.ts`, icons |

---

## Phase 3 — Polish & demo readiness

- [ ] Kanban tab switcher on commercial watchlist (Echo reference)
- [ ] Date range pill on dashboard header
- [ ] Skeleton loaders match new card radii
- [ ] Dark mode token set (optional, low priority — Echo brand is light-first)
- [ ] Storybook or internal component gallery

---

## Phase 4 — Production design ops

- [ ] Figma variables synced to CSS tokens
- [ ] Accessibility audit (contrast on muted text, focus rings)
- [ ] Motion reduction preferences
- [ ] Print stylesheet for call review exports

---

## Testing checklist

After each phase:

1. `/dashboard` — metrics, watchlist, table hover, search
2. `/dashboard/calls/[id]` — player, transcript, AI summary
3. `/technician` on iPhone — header, geofence, recording states
4. `/settings` — forms, Twilio block
5. Capacitor iOS shell — status bar on light theme (`appleWebApp.statusBarStyle` → `default`)

---

## Non-goals

- No workflow or API changes
- No new features beyond presentation of existing data
- No mockup-only deliverables — all changes ship in code

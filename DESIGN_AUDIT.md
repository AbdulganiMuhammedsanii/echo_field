# EchoField Design Audit

## Executive summary

EchoField was built as a functional MVP with a **dark field-ops console** aesthetic (ember orange, dense borders, 11px uppercase labels). It worked for internal demos but did not align with the **Echo marketing language**: soft blue-gray canvas, premium whitespace, operational calm, and enterprise SaaS trust.

This audit documents gaps addressed in the EchoField elevation pass.

---

## Global visual issues (before)

| Issue | Impact |
|-------|--------|
| Dark `#0a0c11` canvas | Felt like a developer tool, not a venture-backed SaaS product |
| Orange (`#ff6a3d`) as primary | Clashed with Echo brand blue; read as “alert” not “action” |
| Heavy inset borders on every card | Bootstrap-admin noise; reduced hierarchy |
| 11px ALL-CAPS section labels everywhere | Crowded, shouty metadata; poor scan path |
| Tight padding (`px-4 py-3`) | Tables and panels felt cramped |
| Pure semantic color overload | Record red, verify green, ember orange competing at once |

---

## Page-level issues

### Operations dashboard
- Stat row used five equal cards with no narrative grouping
- No **commercial watchlist** — a flagship Echo pattern
- No **AI insights / revenue impact** panel
- Technician table: small row height, visible gridlines, no hover row actions
- Search input visually disconnected from page header

### Call review
- Header buried metadata; no AI summary above transcript
- Player and transcript same visual weight as side rail
- Opportunity cards used heavy ember borders

### Technician app
- Dark chrome on mobile felt non-native on iOS
- Functional but not touch-premium (adequate spacing, light surfaces needed)

### Landing page
- Dark hero misaligned with Echo marketing screenshots
- Product name “FieldCall Capture” vs EchoField brand

---

## UX / consistency issues

- **Duplicate information**: job type shown in header, badge, and side panel without hierarchy
- **Inconsistent card radii**: mix of `rounded-xl` and `rounded-2xl`
- **No overline → title → body typographic ladder** on dashboard sections
- **Tables**: uppercase 10px column headers (Linear/Stripe use sentence case, larger rows)
- **Forms**: raw Tailwind on inputs; no shared `Input` component
- **AI language**: intelligence existed in data but not as first-class UI (summary blocks, insight panels)

---

## What was preserved

All workflows, integrations, permissions, RBAC, GPS verification, Twilio ride-along, transcription pipeline, and local-first store behavior remain unchanged. This pass is **visual and information architecture only**.

---

## Post-refactor status

| Area | Status |
|------|--------|
| Light Echo-aligned token system | ✅ `app/globals.css` |
| Shared components (Button, Card, Input, PageHeader, AiInsight) | ✅ `components/ui/index.tsx` |
| Mission control dashboard | ✅ Commercial watchlist, AI insights, metrics |
| Modern tables | ✅ Hover actions, taller rows |
| Call review | ✅ AI summary, PageHeader |
| Brand rename in chrome | ✅ EchoField |
| Technician mobile | ✅ Light surfaces, glass header |
| Settings / job detail | ⚠️ Inherit tokens; minor pass recommended |
| Landing page | ⚠️ Partial; inherits global tokens |

See `DESIGN_SYSTEM.md` and `UI_REFACTOR_PLAN.md` for standards and remaining work.

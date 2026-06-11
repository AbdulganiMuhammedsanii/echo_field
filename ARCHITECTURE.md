# FieldCall Capture — Architecture Notes

## Overview

FieldCall Capture is a local-first Next.js PWA structured so every demo-mode subsystem (data store, GPS verification, audio capture, transcription, integrations) has a production-shaped seam behind it. The MVP runs entirely in the browser; production swaps each seam without reshaping the UI.

```
┌─────────────────────────────────────────────────────────────┐
│  Next.js App Router (all client-rendered surfaces)          │
│                                                             │
│  /technician          /dashboard(+/calls,/jobs)  /settings  │
│       │                        │                     │      │
│       └────────────┬───────────┴─────────────────────┘      │
│                    ▼                                        │
│        lib/store.tsx — single reducer, typed actions        │
│        (persisted to localStorage, audio in IndexedDB)      │
│                    │                                        │
│   ┌────────────────┼──────────────────────┐                 │
│   ▼                ▼                      ▼                 │
│ lib/geo.ts    lib/recorder.ts    services/* (demo mode)     │
│ geofence      MediaRecorder      serviceTitan / callBridge  │
│ + dwell       + simulated        / transcription            │
└─────────────────────────────────────────────────────────────┘
```

## PWA model

- **Manifest** (`app/manifest.ts`) → `manifest.webmanifest`: standalone display, portrait, dark theme, `start_url: /technician` (the surface a field tech installs).
- **Service worker** (`public/sw.js`, registered only in production builds): network-first for navigations with a cached fallback and a precached `/offline` page; stale-while-revalidate for `_next/static`, fonts, and icons. Application *data* is never in the SW cache — it lives in localStorage/IndexedDB, so the app is fully usable offline once loaded.
- **iOS specifics:** `apple-touch-icon`, `black-translucent` status bar, `viewport-fit=cover` + `safe-area-inset` padding so the standalone app respects the notch/home indicator. An `OfflineBanner` listens to `online/offline` events for honest offline UI.

## State & persistence (Supabase-ready)

`lib/store.tsx` holds the entire tenant dataset in one `useReducer` store:

- **Typed actions** (`UPSERT_ONSITE_SESSION`, `UPSERT_CALL_SESSION`, `ATTACH_INTELLIGENCE`, `SET_OPPORTUNITY_STATUS`, `ADD_AUDIT`, …) are the exact mutation vocabulary a Supabase data layer needs — each becomes an insert/update plus a realtime subscription.
- **Persistence:** debounced JSON snapshot to `localStorage` under a versioned key. On hydration, if the snapshot is from a previous day, job schedule times are pulled forward so the demo always shows "today's jobs" while preserving user progress.
- **Audio:** captured blobs go to IndexedDB (`lib/audioStore.ts`) keyed by `call_session_id`; `recording_url` stores an `idb:` URI the player resolves to an object URL. Swaps directly for Supabase Storage keys.
- Seed data (`data/seed.ts`) provides a fully populated tenant on first run: jobs, technicians, customers, one completed ride-along with full AI intelligence, one live recording, and audit history — so the dashboard and review page demo immediately.

## GPS verification

`lib/geo.ts` implements the arrival policy:

1. **Geofence:** haversine distance from the GPS fix to the job's coordinates must be ≤ 250 ft.
2. **Dwell:** the fix must stay inside the fence for 15 s (timer resets on exit) — filters drive-bys.
3. **Schedule match:** "now" must fall within the job's window ± 2 h grace.

All three signals (plus distance, observed dwell, GPS source, and any **manual override + reason**) are frozen into `OnSiteSession.verification_signals` — an auditable record of *why* the app believed the tech was on site. Overrides set status `flagged` and surface in the dashboard's compliance panel and the audit log.

Because demos rarely happen at the real address, demo mode generates fixes: **Simulate Arrival** (~40 ft from the job) and **Simulate Departure** (~2 mi away). Simulated fixes are first-class — labeled `source: "simulated"` end to end, never disguised as device GPS. Geolocation failures (denied/unsupported/timeout) are caught and routed to demo mode; nothing crashes.

## Twilio phone ride-along (recorded call)

When GPS auto-verify fires, the server places a **recorded outbound call** to the technician (`lib/twilioServer.ts` → `placeRideAlongCall`):

```
Auto-verify / on-site session
        │
        ▼
POST placeRideAlongCall ──► Twilio dials tech's mobile
        │                      record: true (full call)
        ▼
GET /api/twilio/voice/ride-along   ◄── Twilio fetches TwiML on answer
        │   <Say> intro + <Pause length="7200"/>  (line stays open)
        ▼
Tech hangs up
        │
        ├── POST /api/twilio/call-status      (call completed)
        └── POST /api/twilio/recording-status (RecordingUrl ready)
                    │
                    ▼
        lib/server/twilioCallStore.ts  (in-memory; swap for DB)
                    │
                    ▼
POST /api/twilio/recording-status
        │
        ▼
enqueueCallIntelligence (async, server-side)
        │
        ├── fetchTwilioRecordingMp3
        ├── Whisper ASR (OPENAI_API_KEY) → TranscriptSegment[]
        └── LLM analysis → chapters / findings / opportunities
        │
        ▼
lib/server/twilioCallStore.ts  (intelligence + in-memory; swap for DB)
        │
        ▼
Client polls GET /api/twilio/call-session
        │
        ▼
useTwilioRideAlongSync → ATTACH_INTELLIGENCE → Results / review UI
```

**Requirements:** `TWILIO_*` credentials plus a **public HTTPS** `TWILIO_WEBHOOK_BASE_URL` (ngrok or production). LAN-only `http://10.x` works for the WebView but **not** for Twilio webhooks. **`OPENAI_API_KEY`** enables real transcripts from phone recordings; without it the server uses the scaled demo template.

**Playback:** `GET /api/twilio/recording/[sid]` proxies Twilio's MP3 with server credentials (same-origin path stored in `recording_url`).

**Reprocess:** `POST /api/twilio/intelligence/reprocess` re-runs the pipeline (e.g. after adding API keys).

**One call per job** until "Reset arrival verification" in Settings (server `triggered` flag + local session cleared).

## Recording model

Two explicitly separated capture modes (`lib/recorder.ts`):

- **Real:** `getUserMedia` + `MediaRecorder`, mime negotiated per browser (`audio/mp4` on iOS Safari, `audio/webm;codecs=opus` elsewhere). Chunked into memory, blobbed on stop, persisted to IndexedDB.
- **Simulated:** identical `RecorderHandle` interface with no audio bytes. Used when MediaRecorder is missing, permission is denied, or the page isn't a secure context. Sessions are labeled "Simulated capture" in the technician UI, the dashboard, the review page, and compliance flags — honesty is a feature.

A reload mid-recording orphans the in-memory recorder; the UI detects this, restores the elapsed clock from `started_at`, and lets the tech finish the session as simulated.

**Deliberately out of scope:** background native call recording. The production path for real phone-call capture is the **controlled call bridge** (`services/callBridge.ts`): the backend dials both legs through a Twilio/Telnyx number, plays a recording disclosure, records the conference, and posts a webhook. The MVP mocks every function in that flow with the production signatures.

## Transcription & AI pipeline

Two paths share the same output shapes (`TranscriptSegment[]`, `AIChapter[]`, `AIFinding[]`, `Opportunity[]`):

| Path | Trigger | Where |
|---|---|---|
| **Phone ride-along (Twilio)** | `recording-status` webhook | `lib/server/intelligence/` — Whisper ASR + LLM analysis on the server |
| **In-app microphone / simulated** | Technician stops recording | `services/transcription.ts` — client-side demo pipeline |

**Server pipeline** (`lib/server/intelligence/pipeline.ts`):

```
recording MP3 → asr.ts (Whisper) → analyze.ts (gpt-4o-mini JSON) → CallIntelligence
```

Without `OPENAI_API_KEY`, the server falls back to `materializeTemplate` from `data/transcriptTemplate.ts` (scaled demo HVAC content).

**Client microphone path:** `services/transcription.ts` still simulates upload → transcribe → analyze with staged progress for the foreground recorder UX.

`AIFinding`s are anchored to transcript segments via `finding_ids`, which drives transcript highlighting and the grouped "Detected moments" rail (Relevant Call Moments / Parts Mentioned / Pricing Discussion / Follow-Up Needed / Customer Concern).

## Call review & the unified playback clock

`components/calls/usePlayer.ts` provides one playback abstraction:

- **Real mode** drives an `<audio>` element from the IndexedDB blob.
- **Virtual mode** runs a simulated clock over the known duration.

Chapters, opportunities, findings, notes, and transcript segments all `seek()` the same clock, so timestamp navigation works identically whether or not audio bytes exist. A `seekEpoch` counter lets the transcript auto-scroll only on deliberate jumps (not every tick). Deep links (`?t=seconds`) from the opportunity feed land on the exact moment.

## Dashboard

The operations view derives everything live from the store: stat cards (techs on site, active ride-alongs, opportunities, calls needing review, completed jobs), the technician table (status from on-site sessions, GPS recency, recording indicator, opportunity counts), active-recording panel with pipeline status, the opportunity feed (deep-linking into call review), recent calls, and compliance flags (manual overrides + simulated captures). A technician finishing a session on a phone updates the dashboard on the same device instantly; with Supabase realtime, cross-device works the same way.

## RBAC & tenant isolation

- `lib/rbac.ts` maps the four roles to a permission vocabulary (`technician_app.use`, `dashboard.view`, `calls.review`, `opportunities.manage`, `settings.view/manage`, `audit.view`). `RoleGuard` wraps each route surface and renders a friendly access panel instead of the page. In production these same permissions move server-side (middleware + RLS).
- Every record carries `tenant_id` (`demo_service_company`). The future Supabase schema gets RLS `tenant_id = auth.jwt() ->> 'tenant_id'` on every table — the data layer is already shaped for it.
- **Audit log:** location checks, on-site verifications, recording start/stop, transcript views, opportunity reviews, manual overrides, syncs, and demo resets all append `AuditEvent`s attributed to the acting role, viewable in Settings (manager/admin) and per-job.

## Future integrations

| Seam | MVP | Production |
|---|---|---|
| `services/serviceTitan.ts` | seeded data behind async fns | OAuth client-credentials sync; `attachCallToJob` → job note/attachment; `createOpportunityNote` → tagged CSR note |
| `services/callBridge.ts` | mocked bridge lifecycle | Twilio/Telnyx conference w/ disclosure; signature-verified recording webhooks |
| `services/transcription.ts` | template materialization | ASR + diarization → LLM chapters/findings/opportunities (same types) |
| `lib/store.tsx` | reducer + localStorage | Supabase Postgres + RLS + realtime |
| `lib/audioStore.ts` | IndexedDB blobs | Supabase Storage (resumable uploads) |

# FieldCall Capture

Private field-operations intelligence MVP for service businesses. A technician arrives at a customer site, the app **verifies arrival with GPS/geofence logic**, opens an **on-site session**, captures a **ride-along recording** (real microphone audio where supported, simulated otherwise), and generates a **transcript + AI chapters + revenue opportunities** that CSRs and managers review in a web dashboard.

Built as an installable **PWA** with Next.js 15, TypeScript (strict), and Tailwind CSS 4. All data is local-first (localStorage + IndexedDB) and shaped for a later Supabase backend.

> **Important:** this MVP never records native phone calls in the background. It records **foreground ride-along audio only, with disclosure**, and simulates the controlled-call-bridge (Twilio/Telnyx) flow.

---

## Setup

```bash
npm install
npm run dev
```

Open http://localhost:3000.

| Route | What it is |
|---|---|
| `/` | Landing page / product overview |
| `/technician` | Mobile technician app (GPS, on-site session, ride-along recording) |
| `/dashboard` | CSR/manager operations command center |
| `/dashboard/calls/[id]` | Ride-along call review (transcript, chapters, opportunities) |
| `/dashboard/jobs/[id]` | Job detail (sessions, verification signals, audit trail) |
| `/settings` | Tenant, team, integrations, audit log, demo reset |

Use the **role switcher** (avatar, top right) to switch between Technician, CSR/Dispatcher, Manager, and Admin. RBAC guards each surface — e.g. the CSR role cannot open the technician app.

## Testing on iPhone

1. Run a production build — the service worker only registers in production:

   ```bash
   npm run build && npm start
   ```

2. Find your Mac's LAN IP (`ipconfig getifaddr en0`) and open `http://<lan-ip>:3000` in iOS Safari, with the iPhone on the same Wi-Fi network.

   > **Note on HTTPS:** geolocation and microphone require a *secure context*. `localhost` counts, but a LAN IP does not — so on a plain LAN IP, GPS/mic permission prompts won't appear and the app automatically falls back to **Simulate Arrival** and **simulated recording** (both fully supported). To test real GPS + microphone on iPhone, tunnel with HTTPS, e.g.:
   >
   > ```bash
   > npx ngrok http 3000   # or: cloudflared tunnel --url http://localhost:3000
   > ```

3. **Install as PWA:** in Safari tap **Share → Add to Home Screen**. The app launches standalone (no browser chrome), portrait-locked, with the FieldCall icon and dark theme.

## Demo walkthrough

1. Open `/technician` (role: Technician).
2. Tap a job (e.g. *No Cool — Diagnostic*).
3. Tap **Check Location** — or, if you're not at 1804 Brackenridge St in Austin, tap **Simulate Arrival**.
4. Watch the three verification signals: within 250 ft geofence, dwell timer (15 s), schedule match. When all pass, **Start On-Site Session** enables. (Or use **Manual Override** with a reason — that flags the session for compliance review.)
5. Tap **Start Ride Along Recording**. Grant the mic (real capture) or deny it (simulated capture) — both work. Pause/resume, pin quick notes, then **Finish Session**.
6. The demo pipeline "uploads → transcribes → analyzes", then shows the transcript stats, AI chapters, and opportunities found.
7. Switch role to **CSR** or **Manager** and open `/dashboard`: live technician table, active recordings, opportunity feed, compliance flags.
8. Open the ride-along review page: play audio (real if captured), search the transcript, and click chapters/opportunities/findings to jump the playhead.
9. `/settings` shows tenant info, the team, ServiceTitan **Connected: Demo Mode** sync stats, the Twilio placeholder, the audit log, and **Reset demo data** (Admin role).

Everything persists locally — reload, go offline, reinstall: your sessions survive. Reset from Settings to start over.

## Location tracking (iPhone PWA)

On first open of `/technician`, the app asks **Allow Location Access** once and remembers your choice. After that it keeps GPS active (watch + 5 s poll) for the whole technician session, updates job distances live, and shows an **At site** banner when you're within 250 ft.

**iOS limitation:** web apps cannot read GPS when fully closed or force-quit — only while FieldCall is open or sitting in the app switcher. When you arrive, tap the home-screen icon if you closed the app; it will instantly refresh your position and detect the job site.

## Known iOS recording limitations

- `MediaRecorder` works in iOS Safari **14.5+** and records `audio/mp4` (AAC). Older iOS versions fall back to simulated capture automatically.
- Microphone access requires HTTPS (or localhost) and an explicit user grant. Denial is handled gracefully — the session continues in simulated mode and is labeled as such everywhere.
- iOS suspends background tabs: leaving the PWA mid-recording may stop capture. The app detects interrupted recordings and lets you finish the session as a simulated capture.
- There is **no API for recording native phone calls** on iOS, by design. Real customer-call capture ships later through the Twilio/Telnyx controlled call bridge (both legs dialed through our number, disclosure played, recording delivered by webhook).

## Project structure

```
app/                  Routes (App Router)
components/
  technician/         Mobile technician flow (geofence, recording, results)
  dashboard/          Operations dashboard + job detail
  calls/              Ride-along review (player, transcript, chapters)
  settings/           Settings surface
  ui/                 Design-system primitives
lib/                  Store (reducer + persistence), geo, recorder, RBAC, formats
services/             serviceTitan.ts, callBridge.ts, transcription.ts (demo-mode)
types/                All domain interfaces (every record carries tenant_id)
data/                 Seed data + the transcript/AI template
public/sw.js          Service worker (offline shell)
scripts/              Dependency-free PNG icon generator (npm run icons)
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for design details.

## Environment variables

Copy `.env.example` to `.env.local`. All integration credentials are **placeholders** — nothing in the MVP uses them:

```
NEXT_PUBLIC_APP_URL
TWILIO_ACCOUNT_SID
TWILIO_AUTH_TOKEN
TWILIO_PHONE_NUMBER
SERVICETITAN_CLIENT_ID
SERVICETITAN_CLIENT_SECRET
```

## Twilio on-site call

When GPS verification passes and you tap **Start On-Site Session** (not manual override), Twilio places an outbound call to the mobile number you signed in with on `/technician`.

1. Copy `.env.example` → `.env.local` and set:
   ```
   TWILIO_ACCOUNT_SID=AC...
   TWILIO_AUTH_TOKEN=...
   TWILIO_PHONE_NUMBER=+1...   # your Twilio voice number
   ```
2. Restart `npm run dev` (or `npm start`).
3. Open `/technician` → **Sign in with your phone** (your real mobile, E.164 / US 10-digit).
4. Complete GPS verification → **Start On-Site Session** → your phone rings.

Without credentials, the app **simulates** the call (toast + audit log). On Twilio trial accounts, add your mobile as a [Verified Caller ID](https://console.twilio.com/us1/develop/phone-numbers/verified) to receive outbound calls.

Toggle calls in **Settings → Twilio on-site call**.

## Next steps

**Supabase**
- Tables mirror `types/index.ts` 1:1; every table gets RLS keyed on `tenant_id`.
- Replace the reducer actions in `lib/store.tsx` with inserts/updates + realtime subscriptions; replace IndexedDB audio with Supabase Storage uploads.
- Replace the demo role switcher with Supabase Auth + a `users.role` claim.

**Twilio/Telnyx**
- Implement `services/callBridge.ts` against real APIs: conference bridge with both legs dialed out, mandatory disclosure playback, recording webhooks (`handleRecordingWebhook`) verified by signature, recordings attached to `CallSession` records.

**ServiceTitan**
- Implement `services/serviceTitan.ts` with server-side OAuth (client credentials), scheduled job/technician/customer sync, `attachCallToJob` as job notes/attachments, and `createOpportunityNote` for CSR follow-up.

**Transcription/AI**
- Replace `services/transcription.ts` with a real pipeline: ASR with diarization (Whisper/Deepgram) → LLM pass producing the exact same `TranscriptSegment` / `AIChapter` / `AIFinding` / `Opportunity` shapes.

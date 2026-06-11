# iOS Native Shell (Capacitor)

Wraps the Next.js technician app in a native iOS shell with **background location** and **server-side dwell** so Twilio can fire while the app is in your pocket.

## Architecture

```
Native GPS (background) → POST /api/technician/location → server dwell → Twilio
```

The WebView UI stays the same. Dwell + calls are owned by the **server**, not browser timers.

## Prerequisites

- macOS with **Xcode 15+**
- **CocoaPods** (`brew install cocoapods`)
- **Apple Developer** account (for device testing / TestFlight)
- Next.js app running at a URL the phone can reach (production, or **ngrok** for dev)

## 1. Environment

```bash
cp .env.example .env
```

Set at minimum:

```env
NEXT_PUBLIC_APP_URL=https://your-ngrok-or-production-url.com
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_PHONE_NUMBER=+1...
```

Optional shared secret (recommended for production):

```env
TECHNICIAN_LOCATION_KEY=your-random-secret
NEXT_PUBLIC_TECHNICIAN_LOCATION_KEY=your-random-secret
```

## 2. Install & sync

```bash
npm install
npm run build
npm run cap:add:ios    # first time only
npm run cap:sync
npm run cap:ios        # opens Xcode
```

## 3. Xcode configuration

In **ios/App/App/Info.plist**, confirm:

```xml
<key>UIBackgroundModes</key>
<array>
  <string>location</string>
</array>
```

Privacy strings (required for App Store):

- `NSLocationAlwaysAndWhenInUseUsageDescription`
- `NSLocationWhenInUseUsageDescription`

Example text: *"FieldCall uses your location during active jobs to verify on-site arrival and place your confirmation call."*

In Xcode → **Signing & Capabilities** → add **Background Modes** → check **Location updates**.

## 4. Run on device

1. Start the Next.js server (`npm run dev` or production) at the URL in `NEXT_PUBLIC_APP_URL`.
2. Build & run from Xcode on a **physical iPhone** (simulator background GPS is unreliable).
3. Open the app → `/technician` → sign in with phone → grant **Always Allow** location.
4. Arrive on site; lock the phone. Within ~15–60s of server pings, Twilio should call.

## 5. Dev on a physical iPhone (important)

**`localhost` does not work on a real phone** — it means the phone itself, not your Mac.

### Same Wi-Fi (easiest)

```bash
# Terminal 1 — must listen on all interfaces
npm run dev

# Terminal 2
npm run cap:sync:dev
```

Then **Run** again in Xcode. The app will load e.g. `http://10.0.0.89:3000`.

### ngrok (HTTPS, works off Wi-Fi)

```bash
npm run dev
ngrok http 3000
```

Put the ngrok `https://` URL in `.env` as `NEXT_PUBLIC_APP_URL`, then `npm run cap:sync` and rebuild.

### Error: `Could not connect to the server` / `NSURLError -1004`

You forgot to sync after changing the URL, or `npm run dev` is not running. Run `npm run cap:sync:dev` and rebuild.

### Error: `Cannot find module './331.js'` (blank WebView)

Stale Next.js dev cache while the phone is connected. On your Mac:

```bash
# stop npm run dev (Ctrl+C), then:
npm run dev:clean
```

Then force-quit the app on iPhone and run again from Xcode. For fewer HMR glitches on device, use production mode:

```bash
npm run build && npm start -- --hostname 0.0.0.0
```

## API reference

### `POST /api/technician/location`

```json
{
  "technician_id": "tech_marcus",
  "latitude": 39.070701,
  "longitude": -76.950099,
  "accuracy_meters": 12,
  "phone_e164": "+13015551234",
  "source": "native"
}
```

Response includes `dwell_by_job` and optional `verification` with session + Twilio result.

### `GET /api/technician/location?technician_id=tech_marcus`

Returns current server dwell seconds per job.

## App Store notes

- Background location requires a clear field-service justification.
- Technicians must opt in to **Always** location permission.
- Battery: native pings default to ~30s intervals + 15m distance filter.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| No background GPS | Use physical device; enable Always location; check Background Modes in Xcode |
| Twilio doesn't ring | Verify caller ID on Twilio trial; check `phone_e164` in pings |
| WebView blank | `NEXT_PUBLIC_APP_URL` must match running server; run `cap sync` after URL change |
| 401 on location API | Set matching `TECHNICIAN_LOCATION_KEY` / `NEXT_PUBLIC_TECHNICIAN_LOCATION_KEY` |

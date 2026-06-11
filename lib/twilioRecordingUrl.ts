const RECORDING_PATH_RE = /\/api\/twilio\/recording\/([^/?#]+)/;

export function twilioRecordingPlaybackPath(recordingSid: string): string {
  return `/api/twilio/recording/${encodeURIComponent(recordingSid)}`;
}

/**
 * Resolve Twilio playback to a same-origin path so the Capacitor WebView
 * (LAN IP) can load audio even when webhooks were registered via ngrok.
 */
export function normalizeRecordingPlaybackUrl(url: string): string {
  if (url.startsWith("idb:")) return url;
  const match = url.match(RECORDING_PATH_RE);
  if (match) return twilioRecordingPlaybackPath(match[1]);
  return url;
}

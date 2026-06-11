/**
 * Public HTTPS base URL Twilio uses for voice + recording webhooks.
 * Must be reachable from the internet (ngrok or production deploy).
 */
export function getTwilioWebhookBaseUrl(): string | null {
  const base =
    process.env.TWILIO_WEBHOOK_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    null;
  if (!base) return null;
  return base.replace(/\/$/, "");
}

export function twilioWebhookUrl(path: string, query?: Record<string, string>): string | null {
  const base = getTwilioWebhookBaseUrl();
  if (!base) return null;
  const url = new URL(path, base.endsWith("/") ? base : `${base}/`);
  if (query) {
    for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  }
  return url.toString();
}

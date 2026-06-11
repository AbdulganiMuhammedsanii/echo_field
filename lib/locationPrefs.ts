import type { GpsFix } from "@/types";

const CONSENT_KEY = "fieldcall:v1:location-consent";
const LAST_FIX_KEY = "fieldcall:v1:last-gps-fix";

export function hasLocationConsent(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === "granted";
  } catch {
    return false;
  }
}

export function setLocationConsent(granted: boolean): void {
  try {
    if (granted) localStorage.setItem(CONSENT_KEY, "granted");
    else localStorage.removeItem(CONSENT_KEY);
  } catch {
    // private mode — consent lives for this session only
  }
}

export function loadLastFix(): GpsFix | null {
  try {
    const raw = localStorage.getItem(LAST_FIX_KEY);
    if (!raw) return null;
    const fix = JSON.parse(raw) as GpsFix;
    if (typeof fix.latitude !== "number" || typeof fix.longitude !== "number") return null;
    return fix;
  } catch {
    return null;
  }
}

export function saveLastFix(fix: GpsFix): void {
  try {
    localStorage.setItem(LAST_FIX_KEY, JSON.stringify(fix));
  } catch {
    // best-effort
  }
}

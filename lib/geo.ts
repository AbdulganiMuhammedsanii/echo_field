import type { GpsFix, Job } from "@/types";

const EARTH_RADIUS_FEET = 20_902_231;
const METERS_TO_FEET = 3.28084;

/** Default on-site radius for residential service calls (~25 m). */
export const GEOFENCE_RADIUS_FEET = 80;

/** Reject coarse GPS for auto-verification (iPhone outdoors is usually 5–15 m). */
export const GPS_MAX_ACCURACY_METERS = 25;

export const DWELL_SECONDS_REQUIRED = 15;

const GEO_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 20_000,
  maximumAge: 0,
};

/** Slightly relaxed for background watch to save battery between polls. */
const WATCH_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 20_000,
  maximumAge: 3_000,
};

export function getGeofenceRadius(job: Job): number {
  return job.geofence_radius_feet ?? GEOFENCE_RADIUS_FEET;
}

/** Great-circle distance between two coordinates, in feet. */
export function distanceFeet(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(EARTH_RADIUS_FEET * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export interface GeofenceCheck {
  distanceFeet: number;
  radiusFeet: number;
  withinGeofence: boolean;
  scheduleMatch: boolean;
  /** GPS horizontal accuracy in feet (from device). */
  gpsAccuracyFeet: number;
  /** Fix is precise enough to trust for arrival verification. */
  accuracySufficient: boolean;
}

export function isAccuracySufficient(fix: GpsFix): boolean {
  if (fix.source === "simulated") return true;
  return fix.accuracy_meters <= GPS_MAX_ACCURACY_METERS;
}

export function checkGeofence(fix: GpsFix, job: Job): GeofenceCheck {
  const radiusFeet = getGeofenceRadius(job);
  const distanceFeet = distanceFeetBetween(fix, job);
  const gpsAccuracyFeet = Math.round(fix.accuracy_meters * METERS_TO_FEET);
  const accuracySufficient = isAccuracySufficient(fix);

  return {
    distanceFeet,
    radiusFeet,
    withinGeofence: distanceFeet <= radiusFeet && accuracySufficient,
    scheduleMatch: isScheduleMatch(job),
    gpsAccuracyFeet,
    accuracySufficient,
  };
}

function distanceFeetBetween(fix: GpsFix, job: Job): number {
  return distanceFeet(fix.latitude, fix.longitude, job.latitude, job.longitude);
}

function isScheduleMatch(job: Job): boolean {
  const now = new Date();
  const start = new Date(job.scheduled_start);
  const end = new Date(job.scheduled_end);

  // Demo-friendly: any job scheduled for today counts as a match all day.
  const sameLocalDay =
    now.getFullYear() === start.getFullYear() &&
    now.getMonth() === start.getMonth() &&
    now.getDate() === start.getDate();
  if (sameLocalDay) return true;

  const grace = 2 * 60 * 60 * 1000;
  return (
    now.getTime() >= start.getTime() - grace &&
    now.getTime() <= end.getTime() + grace
  );
}

/** Physically at the job pin (distance only — ignores GPS accuracy jitter). */
export function isPhysicallyAtSite(check: GeofenceCheck): boolean {
  return check.distanceFeet <= check.radiusFeet && check.scheduleMatch;
}

/** True when the dwell timer should tick (proximity + schedule, not strict accuracy). */
export function canAccumulateDwell(check: GeofenceCheck): boolean {
  return isPhysicallyAtSite(check);
}

export type GeolocationResult =
  | { ok: true; fix: GpsFix }
  | { ok: false; reason: "unsupported" | "denied" | "unavailable" | "timeout" };

function positionToFix(pos: GeolocationPosition): GpsFix {
  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    accuracy_meters: Math.max(1, Math.round(pos.coords.accuracy)),
    captured_at: new Date().toISOString(),
    source: "device",
  };
}

function geolocationErrorReason(err: GeolocationPositionError): GeolocationResult & { ok: false } {
  const reason =
    err.code === err.PERMISSION_DENIED
      ? "denied"
      : err.code === err.TIMEOUT
        ? "timeout"
        : "unavailable";
  return { ok: false, reason };
}

/** Request a single high-accuracy GPS fix. Never throws. */
export function getCurrentPosition(): Promise<GeolocationResult> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve({ ok: false, reason: "unsupported" });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ ok: true, fix: positionToFix(pos) }),
      (err) => resolve(geolocationErrorReason(err)),
      GEO_OPTIONS,
    );
  });
}

export type GeolocationErrorReason = Extract<GeolocationResult, { ok: false }>["reason"];

export type WatchLocationCallbacks = {
  onFix: (fix: GpsFix) => void;
  onError?: (reason: GeolocationErrorReason) => void;
};

/**
 * Continuous high-accuracy GPS via watchPosition + polling fallback.
 * Returns a cleanup function — call on unmount.
 */
export function watchLocation(
  callbacks: WatchLocationCallbacks,
  pollIntervalMs = 5_000,
): () => void {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    callbacks.onError?.("unsupported");
    return () => {};
  }

  let watchId: number | null = null;

  const deliver = (fix: GpsFix) => callbacks.onFix(fix);

  watchId = navigator.geolocation.watchPosition(
    (pos) => deliver(positionToFix(pos)),
    (err) => callbacks.onError?.(geolocationErrorReason(err).reason),
    WATCH_OPTIONS,
  );

  const poll = setInterval(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => deliver(positionToFix(pos)),
      () => {},
      GEO_OPTIONS,
    );
  }, pollIntervalMs);

  return () => {
    if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    clearInterval(poll);
  };
}

/** Produce a simulated fix ~15 ft from the job pin (demo mode). */
export function simulatedArrivalFix(job: Job): GpsFix {
  return {
    latitude: job.latitude + 0.00004,
    longitude: job.longitude + 0.000015,
    accuracy_meters: 5,
    captured_at: new Date().toISOString(),
    source: "simulated",
  };
}

/** Produce a simulated fix ~2 miles from the job site (demo departure). */
export function simulatedDepartureFix(job: Job): GpsFix {
  return {
    latitude: job.latitude + 0.029,
    longitude: job.longitude - 0.011,
    accuracy_meters: 9,
    captured_at: new Date().toISOString(),
    source: "simulated",
  };
}

/** Display coords at ~1 m precision (5 decimal places). */
export function formatCoords(lat: number, lon: number): string {
  return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
}

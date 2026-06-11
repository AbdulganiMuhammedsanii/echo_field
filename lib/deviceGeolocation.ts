import type { GpsFix } from "@/types";
import { isCapacitorNative } from "@/lib/capacitor";
import {
  getCurrentPosition as getWebPosition,
  watchLocation as watchWebLocation,
  type GeolocationErrorReason,
  type GeolocationResult,
  type WatchLocationCallbacks,
} from "@/lib/geo";

function capacitorFix(coords: {
  latitude: number;
  longitude: number;
  accuracy: number;
}): GpsFix {
  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy_meters: Math.max(1, Math.round(coords.accuracy)),
    captured_at: new Date().toISOString(),
    source: "device",
  };
}

function permissionGranted(status: string | undefined): boolean {
  return status === "granted" || status === "limited";
}

/** Request OS location permission (Capacitor on native, implicit on web). */
export async function requestDeviceLocationPermission(): Promise<boolean> {
  if (!(await isCapacitorNative())) return true;

  try {
    const { Geolocation } = await import("@capacitor/geolocation");
    const perm = await Geolocation.requestPermissions();
    return permissionGranted(perm.location) || permissionGranted(perm.coarseLocation);
  } catch {
    return false;
  }
}

/** Single GPS fix — uses Capacitor on native, browser API on web. */
export async function getDevicePosition(): Promise<GeolocationResult> {
  if (!(await isCapacitorNative())) {
    return getWebPosition();
  }

  try {
    const { Geolocation } = await import("@capacitor/geolocation");
    const perm = await Geolocation.requestPermissions();
    const ok = permissionGranted(perm.location) || permissionGranted(perm.coarseLocation);

    if (!ok) {
      return { ok: false, reason: "denied" };
    }

    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 20_000,
    });

    return { ok: true, fix: capacitorFix(pos.coords) };
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : "";
    if (msg.includes("denied") || msg.includes("permission")) {
      return { ok: false, reason: "denied" };
    }
    if (msg.includes("timeout")) {
      return { ok: false, reason: "timeout" };
    }
    return { ok: false, reason: "unavailable" };
  }
}

/** Continuous GPS — Capacitor watch on native, browser watch on web. */
export function watchDeviceLocation(
  callbacks: WatchLocationCallbacks,
  pollIntervalMs = 5_000,
): () => void {
  let stopped = false;
  let cleanup: (() => void) | undefined;

  void (async () => {
    if (stopped) return;

    if (!(await isCapacitorNative())) {
      cleanup = watchWebLocation(callbacks, pollIntervalMs);
      return;
    }

    try {
      const { Geolocation } = await import("@capacitor/geolocation");
      const watchId = await Geolocation.watchPosition(
        { enableHighAccuracy: true, timeout: 20_000 },
        (position, err) => {
          if (stopped) return;
          if (err) {
            const reason: GeolocationErrorReason =
              err.message?.toLowerCase().includes("denied") ? "denied" : "unavailable";
            callbacks.onError?.(reason);
            return;
          }
          if (position) {
            callbacks.onFix(capacitorFix(position.coords));
          }
        },
      );

      cleanup = () => {
        void Geolocation.clearWatch({ id: watchId });
      };
    } catch {
      callbacks.onError?.("unsupported");
    }
  })();

  return () => {
    stopped = true;
    cleanup?.();
  };
}

/** Open iOS Settings for this app (native only). */
export async function openAppLocationSettings(): Promise<void> {
  if (!(await isCapacitorNative())) return;
  try {
    const { BackgroundGeolocation } = await import("@/lib/native/backgroundGeolocation");
    await BackgroundGeolocation.openSettings();
  } catch {
    // ignore
  }
}

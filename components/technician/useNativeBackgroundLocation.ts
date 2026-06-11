"use client";

import { useEffect, useRef } from "react";
import { postLocationPing } from "@/lib/serverLocationPing";
import { isCapacitorNative } from "@/lib/capacitor";

const NATIVE_PING_MS = 30_000;

/**
 * Capacitor-only: native background geolocation → server dwell + Twilio.
 * Runs independently of the WebView JS timer (survives app backgrounding).
 */
export function useNativeBackgroundLocation({
  enabled,
  technicianId,
  phoneE164,
}: {
  enabled: boolean;
  technicianId: string | null;
  phoneE164: string | null;
}) {
  const watcherIdRef = useRef<string | null>(null);
  const techRef = useRef(technicianId);
  const phoneRef = useRef(phoneE164);
  techRef.current = technicianId;
  phoneRef.current = phoneE164;

  useEffect(() => {
    if (!enabled || !technicianId || !phoneE164) return;

    let cancelled = false;
    let interval: ReturnType<typeof setInterval> | null = null;

    const sendNativePing = async (lat: number, lng: number, accuracy: number) => {
      const tech = techRef.current;
      const phone = phoneRef.current;
      if (!tech) return;

      await postLocationPing({
        technicianId: tech,
        latitude: lat,
        longitude: lng,
        accuracyMeters: accuracy,
        phoneE164: phone,
        source: "native",
      });
    };

    (async () => {
      const native = await isCapacitorNative();
      if (!native || cancelled) return;

      try {
        const { BackgroundGeolocation } = await import("@/lib/native/backgroundGeolocation");
        const { Geolocation } = await import("@capacitor/geolocation");

        const perm = await Geolocation.requestPermissions();
        if (perm.location !== "granted" && perm.coarseLocation !== "granted") return;

        const id = await BackgroundGeolocation.addWatcher(
          {
            backgroundMessage: "Tracking your location for on-site arrival verification.",
            backgroundTitle: "FieldCall Capture",
            requestPermissions: true,
            stale: false,
            distanceFilter: 15,
          },
          (location, error) => {
            if (cancelled || error || !location) return;
            void sendNativePing(location.latitude, location.longitude, location.accuracy);
          },
        );

        watcherIdRef.current = id;

        interval = setInterval(async () => {
          try {
            const pos = await Geolocation.getCurrentPosition({
              enableHighAccuracy: true,
              timeout: 15_000,
            });
            await sendNativePing(
              pos.coords.latitude,
              pos.coords.longitude,
              pos.coords.accuracy,
            );
          } catch {
            // background poll best-effort
          }
        }, NATIVE_PING_MS);
      } catch {
        // Plugin unavailable — web sync still handles foreground pings.
      }
    })();

    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
      void (async () => {
        const id = watcherIdRef.current;
        if (!id) return;
        try {
          const { BackgroundGeolocation } = await import("@/lib/native/backgroundGeolocation");
          await BackgroundGeolocation.removeWatcher({ id });
        } catch {
          // ignore
        }
        watcherIdRef.current = null;
      })();
    };
  }, [enabled, technicianId, phoneE164]);
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GpsFix } from "@/types";
import type { GeolocationErrorReason } from "@/lib/geo";
import {
  getDevicePosition,
  openAppLocationSettings,
  requestDeviceLocationPermission,
  watchDeviceLocation,
} from "@/lib/deviceGeolocation";
import {
  hasLocationConsent,
  loadLastFix,
  saveLastFix,
  setLocationConsent,
} from "@/lib/locationPrefs";
import { useStore } from "@/lib/store";

/** Aggressive poll while "always on" consent is granted (seconds). */
const LIVE_POLL_MS = 5_000;

export function useTechnicianLocation(technicianId: string | null, enabled: boolean) {
  const { dispatch } = useStore();
  const [consentGranted, setConsentGranted] = useState<boolean | null>(null);
  const [fix, setFix] = useState<GpsFix | null>(null);
  const [checking, setChecking] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [gpsError, setGpsError] = useState<GeolocationErrorReason | null>(null);
  const [isNativeShell, setIsNativeShell] = useState(false);
  const stopWatchRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    void import("@/lib/capacitor").then(({ isCapacitorNative }) => {
      void isCapacitorNative().then(setIsNativeShell);
    });
  }, []);

  const applyFix = useCallback(
    (newFix: GpsFix) => {
      setFix(newFix);
      setGpsError(null);
      saveLastFix(newFix);
      if (technicianId) {
        dispatch({ type: "UPDATE_TECH_GPS", technicianId, fix: newFix });
      }
    },
    [dispatch, technicianId],
  );

  const handleError = useCallback((reason: GeolocationErrorReason) => {
    setGpsError(reason);
    if (reason === "denied") setTracking(false);
  }, []);

  const startWatch = useCallback(() => {
    stopWatchRef.current?.();
    stopWatchRef.current = watchDeviceLocation(
      {
        onFix: (f) => {
          applyFix(f);
          setTracking(true);
        },
        onError: handleError,
      },
      LIVE_POLL_MS,
    );
    setTracking(true);
  }, [applyFix, handleError]);

  const requestLocationAccess = useCallback(async (): Promise<boolean> => {
    setChecking(true);

    const permitted = await requestDeviceLocationPermission();
    if (!permitted) {
      setChecking(false);
      handleError("denied");
      setLocationConsent(false);
      setConsentGranted(false);
      return false;
    }

    setLocationConsent(true);
    setConsentGranted(true);

    const result = await getDevicePosition();
    setChecking(false);

    if (result.ok) {
      applyFix(result.fix);
      startWatch();
      return true;
    }

    handleError(result.reason);
    if (result.reason === "denied") {
      setLocationConsent(false);
      setConsentGranted(false);
    }
    return false;
  }, [applyFix, handleError, startWatch]);

  useEffect(() => {
    setConsentGranted(hasLocationConsent());
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const cached = loadLastFix();
    if (cached) {
      setFix(cached);
      if (technicianId) {
        dispatch({ type: "UPDATE_TECH_GPS", technicianId, fix: cached });
      }
    }
  }, [enabled, technicianId, dispatch]);

  useEffect(() => {
    if (!enabled || !technicianId || consentGranted !== true) return;

    let cancelled = false;

    (async () => {
      setChecking(true);
      const result = await getDevicePosition();
      if (cancelled) return;
      setChecking(false);

      if (result.ok) applyFix(result.fix);
      else handleError(result.reason);

      if (!cancelled) startWatch();
    })();

    return () => {
      cancelled = true;
      stopWatchRef.current?.();
      stopWatchRef.current = null;
    };
  }, [enabled, technicianId, consentGranted, applyFix, handleError, startWatch]);

  useEffect(() => {
    if (!enabled || consentGranted !== true) return;

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      void getDevicePosition().then((result) => {
        if (result.ok) {
          applyFix(result.fix);
          if (!stopWatchRef.current) startWatch();
        }
      });
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [enabled, consentGranted, applyFix, startWatch]);

  const refreshLocation = useCallback(async (): Promise<GpsFix | null> => {
    setChecking(true);
    const result = await getDevicePosition();
    setChecking(false);
    if (result.ok) {
      applyFix(result.fix);
      if (!stopWatchRef.current) startWatch();
      return result.fix;
    }
    handleError(result.reason);
    return null;
  }, [applyFix, handleError, startWatch]);

  return {
    fix,
    checking,
    tracking,
    gpsError,
    consentGranted,
    consentPending: consentGranted === false,
    isNativeShell,
    requestLocationAccess,
    refreshLocation,
    applyFix,
    openLocationSettings: openAppLocationSettings,
  };
}

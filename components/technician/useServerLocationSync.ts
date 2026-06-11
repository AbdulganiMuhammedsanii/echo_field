"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GpsFix, Job, Technician } from "@/types";
import { postLocationPing, fetchServerDwell, type LocationPingResponse } from "@/lib/serverLocationPing";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/Toast";
const PING_INTERVAL_MS = 30_000;

/**
 * Posts GPS to the server on every fix + periodic interval.
 * Server owns dwell + Twilio — works while the native shell runs in background.
 */
export function useServerLocationSync({
  enabled,
  fix,
  technician,
  phoneE164,
  jobs,
  onVerified,
}: {
  enabled: boolean;
  fix: GpsFix | null;
  technician: Technician | null;
  phoneE164: string | null;
  jobs: Job[];
  onVerified: (jobId: string) => void;
}) {
  const { dispatch, logAudit } = useStore();
  const { toast } = useToast();
  const [serverDwell, setServerDwell] = useState<Record<string, number>>({});
  const [serverActive, setServerActive] = useState(false);
  const lastPingRef = useRef(0);
  const appliedSessions = useRef<Set<string>>(new Set());

  const applyVerification = useCallback(
    (data: NonNullable<LocationPingResponse["verification"]>) => {
      if (appliedSessions.current.has(data.session.id)) return;
      appliedSessions.current.add(data.session.id);

      dispatch({ type: "UPSERT_ONSITE_SESSION", session: data.session });
      dispatch({ type: "UPDATE_JOB_STATUS", jobId: data.job_id, status: "in_progress" });

      if (data.call_session) {
        dispatch({ type: "UPSERT_CALL_SESSION", session: data.call_session });
      }

      logAudit(
        "on_site_verification",
        `Server auto-verified on site (dwell ${data.session.verification_signals.dwell_seconds_observed}s).`,
        { job_id: data.job_id, on_site_session_id: data.session.id },
      );

      toast("success", "Auto-verified on site", "Server confirmed arrival — check your phone.");

      const tw = data.twilio;
      if (tw.attempted && tw.mode === "live" && tw.call_sid) {
        logAudit(
          "twilio_on_site_call",
          `Server Twilio call placed (SID ${tw.call_sid}).`,
          { job_id: data.job_id, on_site_session_id: data.session.id },
        );
        toast(
          "success",
          "Twilio is calling your phone",
          "Answer — stay on the line. Hang up when done to save the recording.",
        );
      } else if (tw.attempted && tw.mode === "demo") {
        toast("info", "On-site call simulated", "Twilio credentials missing or demo mode.");
      } else if (tw.error) {
        toast("warning", "Could not place Twilio call", tw.error);
      } else if (tw.mode === "skipped" && phoneE164) {
        toast("warning", "No phone on ping", "Sign in with your mobile number.");
      }

      onVerified(data.job_id);
    },
    [dispatch, logAudit, toast, onVerified, phoneE164],
  );

  const ping = useCallback(async () => {
    if (!enabled || !fix || !technician) return;

    const result = await postLocationPing({
      technicianId: technician.id,
      latitude: fix.latitude,
      longitude: fix.longitude,
      accuracyMeters: fix.accuracy_meters,
      capturedAt: fix.captured_at,
      phoneE164,
      source: fix.source === "simulated" ? "simulated" : "device",
    });

    if (!result) return;

    setServerActive(true);
    setServerDwell(result.dwell_by_job);
    if (result.verification) applyVerification(result.verification);
  }, [enabled, fix, technician, phoneE164, applyVerification]);

  useEffect(() => {
    if (!enabled || !fix) return;
    const now = Date.now();
    if (now - lastPingRef.current < 2_000) return;
    lastPingRef.current = now;
    void ping();
  }, [enabled, fix, ping]);

  useEffect(() => {
    if (!enabled || !technician) return;
    const interval = setInterval(() => void ping(), PING_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [enabled, technician, ping]);

  useEffect(() => {
    if (!enabled || !technician) return;

    const syncOnResume = () => {
      if (document.visibilityState !== "visible") return;
      void fetchServerDwell(technician.id).then((dwell) => {
        if (Object.keys(dwell).length > 0) {
          setServerActive(true);
          setServerDwell(dwell);
        }
      });
      void ping();
    };

    document.addEventListener("visibilitychange", syncOnResume);
    window.addEventListener("focus", syncOnResume);
    window.addEventListener("pageshow", syncOnResume);
    return () => {
      document.removeEventListener("visibilitychange", syncOnResume);
      window.removeEventListener("focus", syncOnResume);
      window.removeEventListener("pageshow", syncOnResume);
    };
  }, [enabled, technician, ping]);

  const getDwell = useCallback(
    (jobId: string) => {
      if (serverActive && serverDwell[jobId] !== undefined) return serverDwell[jobId];
      return serverDwell[jobId] ?? 0;
    },
    [serverActive, serverDwell],
  );

  return { serverDwell, serverActive, getDwell, pingServerNow: ping };
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GpsFix, Job, Technician } from "@/types";
import {
  canAccumulateDwell,
  checkGeofence,
  DWELL_SECONDS_REQUIRED,
  isPhysicallyAtSite,
} from "@/lib/geo";
import { clearDwell, getDwellSeconds, loadActiveDwells, touchDwell } from "@/lib/dwellState";
import { isFullyVerified, startOnSiteSession } from "@/lib/onSiteSession";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/Toast";

/**
 * Auto on-site verification using wall-clock dwell (not interval ticks).
 * Dwell keeps counting via persisted timestamps while the app is backgrounded;
 * on resume we re-check GPS and fire Twilio immediately if ≥15s elapsed on site.
 */
export function useAutoOnSiteVerification({
  enabled,
  fix,
  jobs,
  technician,
  customerNameForJob,
  onAutoStarted,
}: {
  enabled: boolean;
  fix: GpsFix | null;
  jobs: Job[];
  technician: Technician | null;
  customerNameForJob: (job: Job) => string;
  onAutoStarted: (jobId: string) => void;
}) {
  const { state, dispatch, logAudit } = useStore();
  const { toast } = useToast();
  const [dwellByJob, setDwellByJob] = useState<Record<string, number>>({});
  const [startingJobId, setStartingJobId] = useState<string | null>(null);

  const fixRef = useRef(fix);
  fixRef.current = fix;
  const startedJobs = useRef<Set<string>>(new Set());
  const startingJobs = useRef<Set<string>>(new Set());

  const eligibleJobs = useMemo(
    () => jobs.filter((j) => j.status !== "completed" && j.status !== "canceled"),
    [jobs],
  );
  const eligibleJobsRef = useRef(eligibleJobs);
  eligibleJobsRef.current = eligibleJobs;

  const skipJobIds = useRef<Set<string>>(new Set());
  useEffect(() => {
    const skip = new Set<string>();
    for (const s of state.onSiteSessions) {
      if (technician && s.technician_id !== technician.id) continue;
      if (s.status !== "pending") skip.add(s.job_id);
    }
    skipJobIds.current = skip;
  }, [state.onSiteSessions, technician]);

  // Hydrate dwell from persisted wall-clock state.
  useEffect(() => {
    if (!technician) return;
    const active = loadActiveDwells(technician.id);
    if (Object.keys(active).length > 0) {
      setDwellByJob(active);
    }
  }, [technician?.id]);

  const getDwell = useCallback(
    (jobId: string) => {
      if (!technician) return dwellByJob[jobId] ?? 0;
      return dwellByJob[jobId] ?? getDwellSeconds(technician.id, jobId);
    },
    [dwellByJob, technician],
  );

  const tryAutoStart = useCallback(
    (job: Job, dwellSeconds: number) => {
      const currentFix = fixRef.current;
      if (!currentFix || !technician) return;
      if (
        startedJobs.current.has(job.id) ||
        startingJobs.current.has(job.id) ||
        skipJobIds.current.has(job.id)
      ) {
        return;
      }

      const { verified, check } = isFullyVerified(currentFix, job, dwellSeconds);
      if (!verified) {
        if (check && dwellSeconds >= DWELL_SECONDS_REQUIRED && isPhysicallyAtSite(check)) {
          return;
        }
        return;
      }
      if (!check) return;

      startingJobs.current.add(job.id);
      setStartingJobId(job.id);

      void startOnSiteSession({
        job,
        technician,
        fix: currentFix,
        check,
        dwellSeconds,
        customerName: customerNameForJob(job),
        override: false,
        dispatch,
        updateJob: (jobId) =>
          dispatch({ type: "UPDATE_JOB_STATUS", jobId, status: "in_progress" }),
        logAudit,
        toast,
        mode: "auto",
        onCommitted: () => {
          startedJobs.current.add(job.id);
          startingJobs.current.delete(job.id);
          clearDwell(technician.id, job.id);
          setStartingJobId(null);
          onAutoStarted(job.id);
        },
      });
    },
    [technician, customerNameForJob, dispatch, logAudit, toast, onAutoStarted],
  );

  const evaluateAll = useCallback(() => {
    const currentFix = fixRef.current;
    if (!enabled || !currentFix || !technician) return;

    const updates: Record<string, number> = {};

    for (const job of eligibleJobsRef.current) {
      if (skipJobIds.current.has(job.id) || startedJobs.current.has(job.id)) continue;

      const check = checkGeofence(currentFix, job);
      const atSite = canAccumulateDwell(check);
      const dwell = touchDwell(technician.id, job.id, atSite);
      updates[job.id] = dwell;

      if (dwell >= DWELL_SECONDS_REQUIRED) {
        tryAutoStart(job, dwell);
      } else if (!atSite && dwell === 0) {
        clearDwell(technician.id, job.id);
      }
    }

    setDwellByJob((prev) => ({ ...prev, ...updates }));
  }, [enabled, technician, tryAutoStart]);

  // Re-evaluate on every GPS fix (foreground).
  useEffect(() => {
    if (!fix || !enabled) return;
    evaluateAll();
  }, [fix, enabled, evaluateAll]);

  // Foreground tick — keeps UI in sync + catches threshold while app is open.
  useEffect(() => {
    if (!enabled || !technician) return;
    const interval = setInterval(evaluateAll, 1000);
    return () => clearInterval(interval);
  }, [enabled, technician, evaluateAll]);

  // Critical: on resume from background, wall-clock may have crossed 15s — fire immediately.
  useEffect(() => {
    if (!enabled || !technician) return;

    const onResume = () => {
      if (document.visibilityState !== "visible") return;
      // Brief delay lets useTechnicianLocation deliver a fresh fix first.
      window.setTimeout(evaluateAll, 300);
      window.setTimeout(evaluateAll, 1200);
    };

    document.addEventListener("visibilitychange", onResume);
    window.addEventListener("pageshow", onResume);
    window.addEventListener("focus", onResume);

    return () => {
      document.removeEventListener("visibilitychange", onResume);
      window.removeEventListener("pageshow", onResume);
      window.removeEventListener("focus", onResume);
    };
  }, [enabled, technician, evaluateAll]);

  const isVerified = useCallback(
    (job: Job) => {
      const dwell = getDwell(job.id);
      return isFullyVerified(fixRef.current, job, dwell).verified;
    },
    [getDwell],
  );

  return {
    getDwell,
    isVerified,
    startingJobId,
    isAutoStarting: startingJobId !== null,
  };
}

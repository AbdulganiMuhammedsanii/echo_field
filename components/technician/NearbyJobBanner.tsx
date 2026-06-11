"use client";

import type { GpsFix, Job } from "@/types";
import { canAccumulateDwell, checkGeofence, DWELL_SECONDS_REQUIRED } from "@/lib/geo";
import { formatDistanceFeet } from "@/lib/format";
import { Button, Spinner } from "@/components/ui";

export function NearbyJobBanner({
  jobs,
  fix,
  getDwell,
  startingJobId,
  onOpen,
}: {
  jobs: Job[];
  fix: GpsFix | null;
  getDwell: (jobId: string) => number;
  startingJobId: string | null;
  onOpen: (jobId: string) => void;
}) {
  if (!fix) return null;

  const ranked = jobs
    .filter((j) => j.status !== "completed" && j.status !== "canceled")
    .map((job) => ({ job, check: checkGeofence(fix, job) }))
    .sort((a, b) => a.check.distanceFeet - b.check.distanceFeet);

  const nearest = ranked[0];
  if (!nearest) return null;

  const { job, check } = nearest;
  const dwell = getDwell(job.id);
  const dwellActive = canAccumulateDwell(check);
  const autoStarting = startingJobId === job.id;

  if (dwellActive || check.withinGeofence) {
    const dwellPct = Math.min(dwell / DWELL_SECONDS_REQUIRED, 1);

    return (
      <div className="rounded-2xl border border-verify/30 bg-verify-soft p-4 animate-fade-up">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-verify">
            {autoStarting ? "Verifying on site…" : "Auto-verify active"}
          </p>
          {autoStarting && <Spinner className="h-3.5 w-3.5 text-verify" />}
        </div>
        <p className="mt-1 font-display text-[15px] font-bold leading-snug">{job.job_type}</p>
        <p className="mt-0.5 text-xs text-muted">
          {formatDistanceFeet(check.distanceFeet)} away · timer keeps counting while app is in the background
        </p>

        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-verify">
            <span>Dwell timer</span>
            <span className="tabular-nums">
              {Math.min(dwell, DWELL_SECONDS_REQUIRED)}s / {DWELL_SECONDS_REQUIRED}s
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-bg/60">
            <div
              className="h-full rounded-full bg-verify transition-all duration-1000 ease-linear"
              style={{ width: `${dwellPct * 100}%` }}
            />
          </div>
        </div>

        {dwell >= DWELL_SECONDS_REQUIRED && (
          <p className="mt-2 text-xs font-semibold text-verify">
            {autoStarting ? "Placing your Twilio call now…" : "Requirements met — calling your phone…"}
          </p>
        )}

        <Button variant="ghost" size="sm" className="mt-3 w-full border border-verify/20" onClick={() => onOpen(job.id)}>
          View job details
        </Button>
      </div>
    );
  }

  if (check.distanceFeet <= 2_640) {
    return (
      <div className="rounded-2xl border border-info/25 bg-info-soft px-4 py-3 animate-fade-up">
        <p className="text-xs font-semibold text-info">En route to {job.job_type}</p>
        <p className="mt-0.5 text-[11px] text-muted">
          {formatDistanceFeet(check.distanceFeet)} away · auto-verify starts when you arrive
        </p>
      </div>
    );
  }

  return null;
}

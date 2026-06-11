"use client";

import { useState } from "react";
import type { GpsFix, Job, Technician } from "@/types";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/Toast";
import {
  canAccumulateDwell,
  checkGeofence,
  DWELL_SECONDS_REQUIRED,
  formatCoords,
  getGeofenceRadius,
  GPS_MAX_ACCURACY_METERS,
  simulatedArrivalFix,
  simulatedDepartureFix,
} from "@/lib/geo";
import { startOnSiteSession } from "@/lib/onSiteSession";
import { formatDistanceFeet } from "@/lib/format";
import { Badge, Button, Card, SectionLabel, Spinner, StatusDot } from "@/components/ui";

export function GeofencePanel({
  job,
  technician,
  customerName,
  fix,
  checking,
  tracking,
  gpsError,
  refreshLocation,
  applyFix,
  dwellSeconds,
  autoStarting,
  autoVerified,
  isNativeShell,
  onOpenLocationSettings,
}: {
  job: Job;
  technician: Technician;
  customerName: string;
  fix: GpsFix | null;
  checking: boolean;
  tracking: boolean;
  gpsError: string | null;
  refreshLocation: () => Promise<GpsFix | null>;
  applyFix: (fix: GpsFix) => void;
  dwellSeconds: number;
  autoStarting: boolean;
  /** Session already auto-started or requirements fully met. */
  autoVerified: boolean;
  isNativeShell?: boolean;
  onOpenLocationSettings?: () => void;
}) {
  const { dispatch, logAudit } = useStore();
  const { toast } = useToast();

  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const [overrideStarting, setOverrideStarting] = useState(false);

  const check = fix ? checkGeofence(fix, job) : null;
  const radiusFeet = check?.radiusFeet ?? getGeofenceRadius(job);
  const withinFence = check?.withinGeofence ?? false;
  const physicallyNear =
    check !== null && check.distanceFeet <= radiusFeet && (check?.scheduleMatch ?? true);
  const accuracyBlocked = physicallyNear && check !== null && !check.accuracySufficient;
  const dwellEligible = check ? canAccumulateDwell(check) : false;
  const dwellSatisfied = dwellSeconds >= DWELL_SECONDS_REQUIRED;
  const requirementsMet = dwellEligible && dwellSatisfied;

  const applySimulatedFix = (newFix: GpsFix, label: string) => {
    applyFix(newFix);
    const result = checkGeofence(newFix, job);
    logAudit(
      "location_check",
      `${label}: ${formatDistanceFeet(result.distanceFeet)} from job site (${newFix.source} GPS).`,
      { job_id: job.id },
    );
  };

  const handleCheckLocation = async () => {
    const newFix = await refreshLocation();
    if (newFix) {
      const result = checkGeofence(newFix, job);
      logAudit(
        "location_check",
        `Manual location check: ${formatDistanceFeet(result.distanceFeet)} from job site.`,
        { job_id: job.id },
      );
      toast("success", "Location refreshed");
    }
  };

  const handleSimulateArrival = () => {
    applySimulatedFix(simulatedArrivalFix(job), "Simulated arrival");
    toast("info", "Arrival simulated", "Demo GPS fix placed ~15 ft from the job pin.");
  };

  const handleSimulateDeparture = () => {
    applySimulatedFix(simulatedDepartureFix(job), "Simulated departure");
    toast("info", "Departure simulated", "Demo GPS fix moved ~2 miles away.");
  };

  const handleOverride = async () => {
    if (!fix || !check) return;
    setOverrideStarting(true);
    await startOnSiteSession({
      job,
      technician,
      fix,
      check,
      dwellSeconds,
      customerName,
      override: true,
      overrideReason,
      dispatch,
      updateJob: (jobId) => dispatch({ type: "UPDATE_JOB_STATUS", jobId, status: "in_progress" }),
      logAudit,
      toast,
      mode: "manual",
    });
    setOverrideStarting(false);
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 animate-fade-up">
        <div className="flex items-center justify-between">
          <SectionLabel>GPS status</SectionLabel>
          <div className="flex items-center gap-1.5">
            {tracking && fix?.source === "device" && (
              <Badge tone="verify">
                <StatusDot tone="verify" pulse /> Live
              </Badge>
            )}
            {fix ? (
              <Badge tone={fix.source === "device" ? "verify" : "info"}>
                {fix.source === "device" ? "Device GPS" : "Simulated"}
              </Badge>
            ) : (
              <Badge tone="neutral">{checking ? "Locating…" : "No fix yet"}</Badge>
            )}
          </div>
        </div>

        {fix ? (
          <div className="mt-3 flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                withinFence ? "bg-verify-soft text-verify" : "bg-raised text-muted"
              }`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 21s7-6.6 7-12a7 7 0 1 0-14 0c0 5.4 7 12 7 12z" stroke="currentColor" strokeWidth="1.6" />
                <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="font-display text-xl font-bold tabular-nums">
                {formatDistanceFeet(check?.distanceFeet ?? null)}
                <span className="ml-1.5 text-xs font-medium text-faint">from job site</span>
              </p>
              <p className="text-[11px] text-faint">
                GPS ±{fix.accuracy_meters}m ({check?.gpsAccuracyFeet ?? "—"} ft) · updates live
              </p>
              <p className="mt-1 font-mono text-[10px] text-faint">
                You: {formatCoords(fix.latitude, fix.longitude)}
              </p>
              <p className="font-mono text-[10px] text-faint">
                Job pin: {formatCoords(job.latitude, job.longitude)}
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">
            {checking
              ? "Requesting your location… Allow access when prompted."
              : "Location will update automatically once permission is granted."}
          </p>
        )}

        {accuracyBlocked && (
          <div className="mt-3 rounded-xl border border-warn/30 bg-warn-soft px-3 py-2.5 text-xs leading-relaxed text-warn">
            You&apos;re {formatDistanceFeet(check!.distanceFeet)} from the pin, but GPS accuracy is
            ±{fix?.accuracy_meters}m (need ≤{GPS_MAX_ACCURACY_METERS}m). Step outside or tap{" "}
            <span className="font-semibold">Refresh Location</span> for a tighter fix.
          </div>
        )}

        {gpsError && (
          <div className="mt-3 space-y-2 rounded-xl border border-warn/30 bg-warn-soft px-3 py-2.5 text-xs leading-relaxed text-warn">
            <p>
              {gpsError === "denied"
                ? isNativeShell
                  ? "Location was denied or set to While Using only. Open Settings → FieldCall Capture → Location → Always Allow."
                  : "Location permission was denied. Enable it in Settings → Safari → Location, or use Simulate Arrival below."
                : gpsError === "unsupported"
                  ? "This browser doesn't expose geolocation. Use Simulate Arrival below."
                  : "Couldn't get a GPS fix. We'll keep trying — or use Simulate Arrival."}
            </p>
            {gpsError === "denied" && isNativeShell && onOpenLocationSettings && (
              <Button variant="secondary" size="sm" className="w-full" onClick={onOpenLocationSettings}>
                Open iOS Settings
              </Button>
            )}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-2">
          <Button variant="secondary" size="lg" onClick={handleCheckLocation} disabled={checking}>
            {checking ? <Spinner /> : <CrosshairIcon />}
            {checking ? "Getting GPS fix…" : "Refresh Location"}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost" size="md" onClick={handleSimulateArrival} className="border border-dashed border-line">
              Simulate Arrival
            </Button>
            <Button variant="ghost" size="md" onClick={handleSimulateDeparture} className="border border-dashed border-line">
              Simulate Departure
            </Button>
          </div>
        </div>
      </Card>

      <Card className="p-4 animate-fade-up" style={{ animationDelay: "60ms" }}>
        <SectionLabel>Arrival verification</SectionLabel>

        {/* Auto-verify status banner */}
        <div
          className={`mt-3 rounded-xl border px-3 py-3 ${
            autoVerified || autoStarting
              ? "border-verify/30 bg-verify-soft"
              : "border-line bg-raised"
          }`}
        >
          {autoStarting ? (
            <div className="flex items-center gap-2.5">
              <Spinner className="h-4 w-4 text-verify" />
              <p className="text-sm font-semibold text-verify">Auto-verifying on site…</p>
            </div>
          ) : autoVerified ? (
            <p className="text-sm font-semibold text-verify">
              Verified — on-site session started automatically. Twilio call triggered.
            </p>
          ) : requirementsMet ? (
            <p className="text-sm font-semibold text-verify">All requirements met — auto-starting now…</p>
          ) : (
            <p className="text-sm text-muted">
              <span className="font-semibold text-text">Automatic:</span> when you&apos;re on site
              and dwell completes ({DWELL_SECONDS_REQUIRED}s), your session starts and Twilio calls
              you — no tap needed.
            </p>
          )}
        </div>

        <div className="mt-3 space-y-2.5">
          <VerificationRow
            ok={withinFence}
            label={`Within ${radiusFeet} ft of job pin`}
            value={
              check
                ? withinFence
                  ? "Yes"
                  : `${formatDistanceFeet(check.distanceFeet)} away`
                : "—"
            }
          />
          <VerificationRow
            ok={check?.accuracySufficient ?? false}
            label={`GPS accuracy ≤ ${GPS_MAX_ACCURACY_METERS}m`}
            value={fix ? `±${fix.accuracy_meters}m` : "—"}
          />
          <VerificationRow
            ok={dwellSatisfied}
            label={`Dwell time (${DWELL_SECONDS_REQUIRED}s required)`}
            value={
              dwellEligible
                ? `${Math.min(dwellSeconds, DWELL_SECONDS_REQUIRED)}s / ${DWELL_SECONDS_REQUIRED}s`
                : withinFence && !(check?.scheduleMatch ?? false)
                  ? "Waiting on schedule"
                  : physicallyNear && accuracyBlocked
                    ? "GPS too coarse"
                    : "—"
            }
            progress={dwellEligible ? Math.min(dwellSeconds / DWELL_SECONDS_REQUIRED, 1) : 0}
          />
          <VerificationRow
            ok={check?.scheduleMatch ?? false}
            label="Matches scheduled job"
            value={check ? (check.scheduleMatch ? "Yes" : "No") : "—"}
          />
        </div>

        {!autoVerified && !autoStarting && (
          <div className="mt-4">
            {!overrideOpen ? (
              <Button variant="ghost" size="md" className="w-full" onClick={() => setOverrideOpen(true)}>
                Manual Override…
              </Button>
            ) : (
              <div className="rounded-xl border border-warn/30 bg-warn-soft p-3 animate-fade-up">
                <p className="text-xs font-semibold text-warn">Manual override reason (required)</p>
                <textarea
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  rows={2}
                  placeholder="e.g. GPS blocked inside warehouse; confirmed with customer at door"
                  className="mt-2 w-full resize-none rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none placeholder:text-faint focus:border-warn/50"
                />
                <div className="mt-2 flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    disabled={overrideReason.trim().length < 8 || !fix || overrideStarting}
                    onClick={handleOverride}
                  >
                    {overrideStarting ? <Spinner /> : "Start with override"}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setOverrideOpen(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

function VerificationRow({
  ok,
  label,
  value,
  progress,
}: {
  ok: boolean;
  label: string;
  value: string;
  progress?: number;
}) {
  return (
    <div className="rounded-xl border border-line bg-raised px-3 py-2.5">
      <div className="flex items-center gap-2.5">
        <StatusDot tone={ok ? "verify" : "neutral"} />
        <span className="flex-1 text-[13px] font-medium">{label}</span>
        <span className={`text-xs font-semibold tabular-nums ${ok ? "text-verify" : "text-faint"}`}>
          {value}
        </span>
      </div>
      {progress !== undefined && progress > 0 && progress < 1 && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-bg">
          <div
            className="h-full rounded-full bg-verify transition-all duration-1000 ease-linear"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}

function CrosshairIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="8" r="4.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 1v2.5M8 12.5V15M1 8h2.5M12.5 8H15" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="8" cy="8" r="1.2" fill="currentColor" />
    </svg>
  );
}

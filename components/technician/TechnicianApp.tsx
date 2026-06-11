"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CallSession, Job, OnSiteSession } from "@/types";
import { useStore } from "@/lib/store";
import { Logo } from "@/components/AppNav";
import { RoleSwitcher } from "@/components/RoleSwitcher";
import { Badge, Skeleton } from "@/components/ui";
import { JobList } from "./JobList";
import { JobHeader } from "./JobHeader";
import { GeofencePanel } from "./GeofencePanel";
import { RecordingPanel } from "./RecordingPanel";
import { ResultsPanel } from "./ResultsPanel";
import { useTechnicianLocation } from "./useTechnicianLocation";
import { LocationConsent } from "./LocationConsent";
import { NearbyJobBanner } from "./NearbyJobBanner";
import { PhoneSignIn, PhoneSignInSummary } from "./PhoneSignIn";
import { StatusDot } from "@/components/ui";
import { getTechnicianPhone } from "@/lib/technicianPhone";
import { DWELL_SECONDS_REQUIRED } from "@/lib/geo";
import { useCustomer } from "@/lib/store";
import { useAutoOnSiteVerification } from "./useAutoOnSiteVerification";
import { useServerLocationSync } from "./useServerLocationSync";
import { useNativeBackgroundLocation } from "./useNativeBackgroundLocation";
import { useTwilioRideAlongSync } from "./useTwilioRideAlongSync";

/**
 * Mobile technician app. Phases per job:
 *   arrive  → GPS / geofence verification (GeofencePanel)
 *   ready   → verified on site, recording not started (RecordingPanel idle)
 *   capture → ride-along in progress / processing (RecordingPanel active)
 *   results → transcript + AI intelligence ready (ResultsPanel)
 */
type Phase = "arrive" | "ready" | "capture" | "results";

export function TechnicianApp() {
  const { state, hydrated } = useStore();
  const [selectedJobId, _setSelectedJobId] = useState<string | null>(null);
  // Incremented to start a fresh on-site session on an already-completed job.
  const [sessionEpoch, setSessionEpoch] = useState(0);

  const setSelectedJobId = (id: string | null) => {
    setSessionEpoch(0);
    _setSelectedJobId(id);
  };

  const technician = state.technicians.find((t) => t.id === state.activeTechnicianId) ?? null;

  const [phoneE164, setPhoneE164] = useState<string | null>(null);
  const [phonePrompt, setPhonePrompt] = useState(false);

  useEffect(() => {
    if (!technician) return;
    const saved = getTechnicianPhone(technician.id);
    setPhoneE164(saved);
    setPhonePrompt(!saved);
  }, [technician?.id]);

  const todaysJobs = useMemo(() => {
    if (!technician) return [];
    return state.jobs
      .filter((j) => j.technician_id === technician.id)
      .sort((a, b) => a.scheduled_start.localeCompare(b.scheduled_start));
  }, [state.jobs, technician]);

  const selectedJob = todaysJobs.find((j) => j.id === selectedJobId) ?? null;
  const selectedCustomer = useCustomer(selectedJob?.customer_id ?? null);

  const trackingEnabled = hydrated && !phonePrompt && phoneE164 !== null;
  const location = useTechnicianLocation(technician?.id ?? null, trackingEnabled);

  const customerNameForJob = useCallback(
    (job: Job) => state.customers.find((c) => c.id === job.customer_id)?.name ?? "Customer",
    [state.customers],
  );

  const autoVerifyEnabled = trackingEnabled && location.consentGranted === true;

  const serverSync = useServerLocationSync({
    enabled: autoVerifyEnabled,
    fix: location.fix,
    technician,
    phoneE164,
    jobs: todaysJobs,
    onVerified: setSelectedJobId,
  });

  useNativeBackgroundLocation({
    enabled: autoVerifyEnabled,
    technicianId: technician?.id ?? null,
    phoneE164,
  });

  const clientAuto = useAutoOnSiteVerification({
    enabled: autoVerifyEnabled && !serverSync.serverActive,
    fix: location.fix,
    jobs: todaysJobs,
    technician,
    customerNameForJob,
    onAutoStarted: setSelectedJobId,
  });

  const getDwell = (jobId: string) =>
    serverSync.serverActive ? serverSync.getDwell(jobId) : clientAuto.getDwell(jobId);
  const isVerified = (job: Job) =>
    serverSync.serverActive
      ? serverSync.getDwell(job.id) >= DWELL_SECONDS_REQUIRED
      : clientAuto.isVerified(job);
  const startingJobId = clientAuto.startingJobId;

  const { session, call, phase } = useDerivedPhase(selectedJob, sessionEpoch);

  useTwilioRideAlongSync({ job: selectedJob, session, call });

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-md space-y-3 px-4 pt-16">
        <Skeleton className="h-24" />
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      {phonePrompt && technician && (
        <PhoneSignIn
          technicianId={technician.id}
          technicianName={technician.name}
          onComplete={(e164) => {
            setPhoneE164(e164);
            setPhonePrompt(false);
          }}
        />
      )}
      {!phonePrompt && location.consentPending && (
        <LocationConsent
          onEnable={() => void location.requestLocationAccess()}
          enabling={location.checking}
          isNativeShell={location.isNativeShell}
          onOpenSettings={() => void location.openLocationSettings()}
        />
      )}
      {/* App bar */}
      <header className="sticky top-0 z-40 border-b border-line/80 bg-surface/90 backdrop-blur-xl safe-top shadow-[0_1px_0_rgba(255,255,255,0.8)_inset]">
        <div className="flex h-14 items-center gap-3 px-4">
          {selectedJob ? (
            <button
              onClick={() => setSelectedJobId(null)}
              className="-ml-1 flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-raised hover:text-text"
              aria-label="Back to jobs"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M11 4L6 9l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ) : (
            <Link href="/" aria-label="Home">
              <Logo size={30} />
            </Link>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-bold leading-tight">
              {selectedJob ? selectedJob.job_type : `Hey, ${technician?.name.split(" ")[0] ?? "Tech"}`}
            </p>
            <p className="truncate text-[11px] text-faint leading-tight">
              {selectedJob
                ? selectedJob.address
                : new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
            </p>
          </div>
          {location.consentGranted && (
            <div
              className={`flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-semibold ${
                location.tracking && location.fix?.source === "device"
                  ? "border-verify/30 bg-verify-soft text-verify"
                  : "border-line bg-raised text-faint"
              }`}
              title="Live GPS while app is open"
            >
              {location.tracking && location.fix?.source === "device" && (
                <StatusDot tone="verify" pulse />
              )}
              GPS
            </div>
          )}
          <RoleSwitcher compact />
        </div>
      </header>

      <main className="flex-1 px-4 pb-10 safe-bottom">
        {!technician ? (
          <p className="pt-10 text-center text-sm text-muted">No technician profile found.</p>
        ) : !selectedJob ? (
          <div className="space-y-4 pt-4">
            {location.consentGranted && (
              <NearbyJobBanner
                jobs={todaysJobs}
                fix={location.fix}
                getDwell={getDwell}
                startingJobId={startingJobId}
                onOpen={setSelectedJobId}
              />
            )}
            <JobList jobs={todaysJobs} fix={location.fix} onSelect={setSelectedJobId} />
          </div>
        ) : (
          <div className="space-y-4 pt-4">
            <JobHeader job={selectedJob} session={session} />

            {phase === "arrive" && (
              <GeofencePanel
                job={selectedJob}
                technician={technician}
                customerName={selectedCustomer?.name ?? "Customer"}
                fix={location.fix}
                checking={location.checking}
                tracking={location.tracking}
                gpsError={location.gpsError}
                refreshLocation={location.refreshLocation}
                applyFix={location.applyFix}
                dwellSeconds={getDwell(selectedJob.id)}
                autoStarting={startingJobId === selectedJob.id}
                autoVerified={isVerified(selectedJob) && (session?.status === "verified_on_site" || session?.status === "flagged")}
                isNativeShell={location.isNativeShell}
                onOpenLocationSettings={() => void location.openLocationSettings()}
              />
            )}

            {(phase === "ready" || phase === "capture") && session && (
              <RecordingPanel
                job={selectedJob}
                technician={technician}
                session={session}
                call={call}
              />
            )}

            {phase === "results" && call && (
              <ResultsPanel
                job={selectedJob}
                call={call}
                onBackToJobs={() => setSelectedJobId(null)}
                onNewSession={() => setSessionEpoch((e) => e + 1)}
              />
            )}
          </div>
        )}
      </main>

      {/* Bottom hint bar (native feel) */}
      {!selectedJob && (
        <footer className="space-y-2 border-t border-line px-4 py-3 safe-bottom">
          {phoneE164 && (
            <PhoneSignInSummary
              e164={phoneE164}
              onChange={() => technician && setPhonePrompt(true)}
            />
          )}
          <div className="flex items-center justify-between">
            <Badge tone="neutral">Demo Service Company</Badge>
            <Link href="/dashboard" className="text-xs font-medium text-muted hover:text-text">
              Operations view →
            </Link>
          </div>
        </footer>
      )}
    </div>
  );
}

function useDerivedPhase(
  job: Job | null,
  sessionEpoch: number,
): { session: OnSiteSession | null; call: CallSession | null; phase: Phase } {
  const { state } = useStore();

  return useMemo(() => {
    if (!job) return { session: null, call: null, phase: "arrive" as Phase };

    const sessions = state.onSiteSessions
      .filter((s) => s.job_id === job.id && s.technician_id === state.activeTechnicianId)
      .sort((a, b) => (b.arrived_at ?? "").localeCompare(a.arrived_at ?? ""));
    const calls = state.callSessions
      .filter((c) => c.job_id === job.id && c.technician_id === state.activeTechnicianId)
      .sort((a, b) => b.started_at.localeCompare(a.started_at));

    const session = sessions[0] ?? null;
    const call = calls[0] ?? null;

    // A bumped epoch forces a brand-new arrival flow on a completed job.
    if (sessionEpoch > 0 && session?.status === "completed") {
      return { session: null, call: null, phase: "arrive" as Phase };
    }

    if (!session || session.status === "pending") {
      return { session, call, phase: "arrive" as Phase };
    }
    if (session.status === "verified_on_site" || session.status === "flagged") {
      // If a recording is mid-flight or processing, stay in capture.
      if (call && (call.status === "recording" || call.status === "paused" || call.status === "processing")) {
        return { session, call, phase: "capture" as Phase };
      }
      return { session, call, phase: "ready" as Phase };
    }
    if (session.status === "active_recording") {
      return { session, call, phase: "capture" as Phase };
    }
    // completed
    if (call && call.status === "completed") {
      return { session, call, phase: "results" as Phase };
    }
    return { session, call, phase: "arrive" as Phase };
  }, [job, state.onSiteSessions, state.callSessions, state.activeTechnicianId, sessionEpoch]);
}

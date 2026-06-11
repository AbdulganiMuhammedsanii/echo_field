import { jobs as seedJobs, customers as seedCustomers } from "@/data/seed";
import {
  canAccumulateDwell,
  checkGeofence,
  DWELL_SECONDS_REQUIRED,
  isPhysicallyAtSite,
} from "@/lib/geo";
import { buildOnSiteSession } from "@/lib/onSiteSession";
import { isTwilioConfigured, placeRideAlongCall } from "@/lib/twilioServer";
import type { CallSession, GpsFix, Job, OnSiteSession } from "@/types";
import {
  getAllDwells,
  isTriggered,
  markTriggered,
  touchDwellRecord,
} from "./dwellStore";

export interface LocationPingInput {
  technician_id: string;
  latitude: number;
  longitude: number;
  accuracy_meters: number;
  captured_at?: string;
  /** E.164 — required for Twilio when verification fires. */
  phone_e164?: string | null;
  source?: "device" | "simulated" | "native";
}

export interface LocationPingResult {
  ok: true;
  dwell_by_job: Record<string, number>;
  nearest_job_id: string | null;
  verification: VerificationPayload | null;
}

export interface VerificationPayload {
  job_id: string;
  session: OnSiteSession;
  call_session: CallSession | null;
  twilio: {
    attempted: boolean;
    mode: "live" | "demo" | "skipped";
    call_sid?: string;
    call_session_id?: string;
    error?: string;
  };
}

function isFullyVerifiedServer(fix: GpsFix, job: Job, dwellSeconds: number): boolean {
  const check = checkGeofence(fix, job);
  return (
    check.withinGeofence &&
    check.scheduleMatch &&
    dwellSeconds >= DWELL_SECONDS_REQUIRED
  );
}

function jobsForTechnician(technicianId: string): Job[] {
  return seedJobs.filter(
    (j) =>
      j.technician_id === technicianId &&
      j.status !== "completed" &&
      j.status !== "canceled",
  );
}

function customerName(job: Job): string {
  return seedCustomers.find((c) => c.id === job.customer_id)?.name ?? "Customer";
}

export async function processLocationPing(
  input: LocationPingInput,
): Promise<LocationPingResult> {
  const fix: GpsFix = {
    latitude: input.latitude,
    longitude: input.longitude,
    accuracy_meters: Math.max(1, Math.round(input.accuracy_meters)),
    captured_at: input.captured_at ?? new Date().toISOString(),
    source: input.source === "simulated" ? "simulated" : "device",
  };

  const techJobs = jobsForTechnician(input.technician_id);
  let nearestJobId: string | null = null;
  let nearestDist = Infinity;

  for (const job of techJobs) {
    const check = checkGeofence(fix, job);
    if (check.distanceFeet < nearestDist) {
      nearestDist = check.distanceFeet;
      nearestJobId = job.id;
    }

    const atSite = canAccumulateDwell(check);
    touchDwellRecord(input.technician_id, job.id, atSite);
  }

  const dwellByJob = getAllDwells(
    input.technician_id,
    techJobs.map((j) => j.id),
  );

  let verification: VerificationPayload | null = null;

  for (const job of techJobs) {
    if (isTriggered(input.technician_id, job.id)) continue;

    const dwellSeconds = dwellByJob[job.id] ?? 0;
    if (dwellSeconds < DWELL_SECONDS_REQUIRED) continue;

    const check = checkGeofence(fix, job);
    if (!isFullyVerifiedServer(fix, job, dwellSeconds)) {
      // Dwell done but accuracy coarse — hold until next ping.
      if (isPhysicallyAtSite(check)) continue;
      continue;
    }

    const session = buildOnSiteSession({
      job,
      technician: {
        id: input.technician_id,
        tenant_id: job.tenant_id,
        user_id: "",
        name: "",
        trade: job.trade,
        phone: input.phone_e164 ?? "",
        truck_number: "",
        avatar_initials: "",
      },
      fix,
      check,
      dwellSeconds,
      customerName: customerName(job),
      override: false,
      dispatch: () => {},
      updateJob: () => {},
      logAudit: () => {},
      toast: () => {},
      mode: "auto",
    });

    markTriggered(input.technician_id, job.id, session.id);

    const twilio: VerificationPayload["twilio"] = {
      attempted: false,
      mode: "skipped",
    };
    let callSession: CallSession | null = null;
    const verifiedSession: OnSiteSession = {
      ...session,
      status: "verified_on_site",
      recording_started_at: null,
    };

    if (input.phone_e164) {
      twilio.attempted = true;
      if (!isTwilioConfigured()) {
        twilio.mode = "demo";
      } else {
        try {
          const result = await placeRideAlongCall({
            to: input.phone_e164,
            job,
            technicianId: input.technician_id,
            onSiteSessionId: session.id,
            customerName: customerName(job),
          });
          twilio.mode = "live";
          twilio.call_sid = result.callSid;
          twilio.call_session_id = result.callSession.id;
          callSession = result.callSession;
          verifiedSession.status = "active_recording";
          verifiedSession.recording_started_at = new Date().toISOString();
        } catch (err) {
          twilio.mode = "live";
          twilio.error = err instanceof Error ? err.message : "Twilio call failed";
        }
      }
    }

    verification = {
      job_id: job.id,
      session: verifiedSession,
      call_session: callSession,
      twilio,
    };
    break;
  }

  return {
    ok: true,
    dwell_by_job: dwellByJob,
    nearest_job_id: nearestJobId,
    verification,
  };
}

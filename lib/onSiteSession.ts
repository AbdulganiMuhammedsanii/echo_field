import type { CallSession, Job, OnSiteSession, Technician } from "@/types";
import {
  checkGeofence,
  DWELL_SECONDS_REQUIRED,
  getGeofenceRadius,
  type GeofenceCheck,
} from "@/lib/geo";
import { generateId } from "@/lib/id";
import { formatDistanceFeet } from "@/lib/format";
import { formatPhoneDisplay } from "@/lib/phone";
import { getTechnicianPhone, isOnSiteCallEnabled } from "@/lib/technicianPhone";
import { triggerOnSiteVerifiedCall } from "@/services/twilioOnSiteCall";
import { updateJobStatus } from "@/services/serviceTitan";
import type { GpsFix } from "@/types";

export interface StartOnSiteSessionParams {
  job: Job;
  technician: Technician;
  fix: GpsFix;
  check: GeofenceCheck;
  dwellSeconds: number;
  customerName: string;
  override: boolean;
  overrideReason?: string;
  dispatch: (
    action:
      | { type: "UPSERT_ONSITE_SESSION"; session: OnSiteSession }
      | { type: "UPSERT_CALL_SESSION"; session: CallSession },
  ) => void;
  updateJob: (jobId: string) => void;
  logAudit: (
    type: "on_site_verification" | "manual_override_used" | "twilio_on_site_call",
    detail: string,
    refs?: { job_id?: string; on_site_session_id?: string },
  ) => void;
  toast: (kind: "success" | "error" | "info" | "warning", title: string, detail?: string) => void;
  /** "auto" changes the success copy slightly. */
  mode?: "manual" | "auto";
  /** Fires right after the session is written to the store (before Twilio). */
  onCommitted?: (session: OnSiteSession) => void;
}

export function buildOnSiteSession(params: StartOnSiteSessionParams): OnSiteSession {
  const { job, technician, fix, check, dwellSeconds, override, overrideReason } = params;
  const radiusFeet = getGeofenceRadius(job);

  return {
    id: generateId("oss"),
    tenant_id: job.tenant_id,
    job_id: job.id,
    technician_id: technician.id,
    status: override ? "flagged" : "verified_on_site",
    arrival_latitude: fix.latitude,
    arrival_longitude: fix.longitude,
    geofence_radius_feet: radiusFeet,
    dwell_seconds_required: DWELL_SECONDS_REQUIRED,
    arrived_at: new Date().toISOString(),
    recording_started_at: null,
    completed_at: null,
    verification_signals: {
      gps_within_geofence: check.withinGeofence,
      distance_feet: check.distanceFeet,
      dwell_satisfied: dwellSeconds >= DWELL_SECONDS_REQUIRED,
      dwell_seconds_observed: dwellSeconds,
      schedule_match: check.scheduleMatch,
      manual_override: override,
      override_reason: override ? overrideReason?.trim() : undefined,
      gps_source: fix.source,
    },
  };
}

export async function startOnSiteSession(params: StartOnSiteSessionParams): Promise<OnSiteSession> {
  const {
    job,
    technician,
    fix,
    check,
    dwellSeconds,
    customerName,
    override,
    overrideReason,
    dispatch,
    updateJob,
    logAudit,
    toast,
    mode = "manual",
    onCommitted,
  } = params;

  const radiusFeet = getGeofenceRadius(job);
  const session = buildOnSiteSession(params);

  dispatch({ type: "UPSERT_ONSITE_SESSION", session });
  updateJob(job.id);
  void updateJobStatus(job.id, "in_progress");
  onCommitted?.(session);

  if (override) {
    logAudit(
      "manual_override_used",
      `Manual override: "${overrideReason?.trim() ?? ""}" — ${formatDistanceFeet(check.distanceFeet)} from site.`,
      { job_id: job.id, on_site_session_id: session.id },
    );
    toast("warning", "On-site session started with override", "This session is flagged for review.");
    return session;
  }

  logAudit(
    "on_site_verification",
    `${mode === "auto" ? "Auto-verified" : "Verified"} on site: within ${radiusFeet} ft, dwell ${dwellSeconds}s, schedule match.`,
    { job_id: job.id, on_site_session_id: session.id },
  );

  toast(
    "success",
    mode === "auto" ? "Auto-verified on site" : "On-site session started",
    mode === "auto"
      ? "GPS + dwell satisfied — Twilio call incoming."
      : "Arrival verified by GPS geofence.",
  );

  const placeTwilioCall = async () => {
    if (!isOnSiteCallEnabled()) return;
    const phone = getTechnicianPhone(technician.id);
    if (!phone) {
      toast("warning", "No phone number saved", "Sign in with your mobile number to receive on-site calls.");
      return;
    }

      const result = await triggerOnSiteVerifiedCall({
        technicianPhone: phone,
        jobId: job.id,
        technicianId: technician.id,
        jobType: job.job_type,
        customerName,
        address: job.address,
        onSiteSessionId: session.id,
      });

      if (result.ok && result.mode === "live") {
        if (result.callSession) {
          dispatch({ type: "UPSERT_CALL_SESSION", session: result.callSession });
          dispatch({
            type: "UPSERT_ONSITE_SESSION",
            session: {
              ...session,
              status: "active_recording",
              recording_started_at: new Date().toISOString(),
            },
          });
        }
        logAudit(
          "twilio_on_site_call",
          `Twilio ride-along call placed to ${formatPhoneDisplay(phone)} (SID ${result.callSid}).`,
          { job_id: job.id, on_site_session_id: session.id },
        );
        toast(
          "success",
          "Twilio is calling your phone",
          "Answer — stay on the line. Hang up when done to save the recording.",
        );
    } else if (result.ok && result.mode === "demo") {
      logAudit(
        "twilio_on_site_call",
        `On-site call simulated for ${formatPhoneDisplay(phone)} — Twilio not configured.`,
        { job_id: job.id, on_site_session_id: session.id },
      );
      toast("info", "On-site call simulated", "Twilio credentials missing or demo mode.");
    } else if (!result.ok) {
      toast("warning", "Could not place Twilio call", result.error);
    }
  };

  // Auto-verify: ring the phone immediately — don't block on the API round-trip.
  if (mode === "auto") {
    void placeTwilioCall();
    return session;
  }

  await placeTwilioCall();
  return session;
}

export function isFullyVerified(
  fix: GpsFix | null,
  job: Job,
  dwellSeconds: number,
): { verified: boolean; check: GeofenceCheck | null } {
  if (!fix) return { verified: false, check: null };
  const check = checkGeofence(fix, job);
  const verified =
    check.withinGeofence &&
    check.scheduleMatch &&
    dwellSeconds >= DWELL_SECONDS_REQUIRED;
  return { verified, check };
}

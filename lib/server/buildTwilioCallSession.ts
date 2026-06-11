import type { CallSession, Job } from "@/types";
import { generateId } from "@/lib/id";

export function buildTwilioRideAlongCallSession(params: {
  job: Job;
  technicianId: string;
  twilioCallSid: string;
}): CallSession {
  const now = new Date().toISOString();
  return {
    id: generateId("call"),
    tenant_id: params.job.tenant_id,
    job_id: params.job.id,
    technician_id: params.technicianId,
    source: "twilio_phone_ride_along",
    status: "recording",
    started_at: now,
    ended_at: null,
    recording_url: null,
    twilio_call_sid: params.twilioCallSid,
    transcript_status: "pending",
    ai_status: "pending",
    duration_seconds: 0,
    simulated: false,
    notes: [],
    needs_review: true,
    reviewed_at: null,
  };
}

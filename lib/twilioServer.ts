import twilio from "twilio";
import type { CallSession } from "@/types";
import { buildTwilioRideAlongCallSession } from "@/lib/server/buildTwilioCallSession";
import { registerTwilioCall } from "@/lib/server/twilioCallStore";
import { twilioWebhookUrl } from "@/lib/twilioWebhooks";
import type { Job } from "@/types";

export interface TwilioConfig {
  accountSid: string;
  authToken: string;
  fromNumber: string;
}

export function getTwilioConfig(): TwilioConfig | null {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;
  if (!accountSid || !authToken || !fromNumber) return null;
  return { accountSid, authToken, fromNumber };
}

export function isTwilioConfigured(): boolean {
  return getTwilioConfig() !== null;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export interface RideAlongCallParams {
  to: string;
  job: Job;
  technicianId: string;
  onSiteSessionId: string;
  customerName: string;
}

export interface RideAlongCallResult {
  callSid: string;
  status: string;
  callSession: CallSession;
}

/**
 * Outbound ride-along call: rings the tech, stays open until hang-up, records audio.
 * Twilio posts recording + call-status webhooks when the call ends.
 */
export async function placeRideAlongCall(
  params: RideAlongCallParams,
): Promise<RideAlongCallResult> {
  const config = getTwilioConfig();
  if (!config) {
    throw new Error("Twilio is not configured");
  }

  const recordingCallback = twilioWebhookUrl("/api/twilio/recording-status");
  const statusCallback = twilioWebhookUrl("/api/twilio/call-status");

  if (!recordingCallback || !statusCallback) {
    throw new Error(
      "TWILIO_WEBHOOK_BASE_URL or NEXT_PUBLIC_APP_URL must be a public HTTPS URL for recorded calls",
    );
  }

  const client = twilio(config.accountSid, config.authToken);

  const callSession = buildTwilioRideAlongCallSession({
    job: params.job,
    technicianId: params.technicianId,
    twilioCallSid: "pending",
  });

  const voiceUrl = twilioWebhookUrl("/api/twilio/voice/ride-along", {
    job_type: params.job.job_type,
    customer_name: params.customerName,
    call_session_id: callSession.id,
    on_site_session_id: params.onSiteSessionId,
  });

  if (!voiceUrl) {
    throw new Error("Could not build Twilio voice webhook URL");
  }

  const call = await client.calls.create({
    to: params.to,
    from: config.fromNumber,
    url: voiceUrl,
    record: true,
    recordingChannels: "mono",
    recordingStatusCallback: `${recordingCallback}?call_session_id=${encodeURIComponent(callSession.id)}`,
    recordingStatusCallbackMethod: "POST",
    recordingStatusCallbackEvent: ["completed"],
    statusCallback: `${statusCallback}?call_session_id=${encodeURIComponent(callSession.id)}`,
    statusCallbackMethod: "POST",
    statusCallbackEvent: ["initiated", "ringing", "answered", "completed"],
  });

  callSession.twilio_call_sid = call.sid;

  registerTwilioCall({
    call_session: callSession,
    on_site_session_id: params.onSiteSessionId,
    twilio_call_sid: call.sid,
    recording_sid: null,
    recording_playback_url: null,
    twilio_recording_url: null,
    call_status: "queued",
    job_context: {
      job_type: params.job.job_type,
      customer_name: params.customerName,
    },
    intelligence: null,
    intelligence_status: "pending",
    intelligence_error: null,
    intelligence_mode: null,
  });

  return { callSid: call.sid, status: call.status, callSession };
}

/** TwiML spoken intro + long pause so the call stays up until the tech hangs up. */
export function buildRideAlongTwiml(jobType: string, customerName: string): string {
  const intro = [
    "FieldCall Capture ride along is now live.",
    `Job: ${jobType}.`,
    `Customer: ${customerName}.`,
    "This call is being recorded.",
    "Use speakerphone during your visit.",
    "Hang up when you are finished to save the recording.",
  ].join(" ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">${escapeXml(intro)}</Say>
  <Pause length="7200"/>
</Response>`;
}

/** @deprecated Use placeRideAlongCall — kept for type compat during migration. */
export async function placeOnSiteVerifiedCall(
  params: { to: string; jobType: string; customerName: string; address: string },
): Promise<{ callSid: string; status: string }> {
  const config = getTwilioConfig();
  if (!config) throw new Error("Twilio is not configured");

  const client = twilio(config.accountSid, config.authToken);
  const message = [
    "FieldCall Capture.",
    "You are GPS verified on site.",
    `Job: ${params.jobType}.`,
    `Customer: ${params.customerName}.`,
    "Your on-site session has started.",
  ].join(" ");

  const call = await client.calls.create({
    to: params.to,
    from: config.fromNumber,
    twiml: `<Response><Say voice="Polly.Joanna">${escapeXml(message)}</Say></Response>`,
  });

  return { callSid: call.sid, status: call.status };
}

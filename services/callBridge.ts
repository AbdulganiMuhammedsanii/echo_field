/**
 * Controlled call bridge — Twilio/Telnyx placeholder, DEMO MODE.
 *
 * Production model: when a technician needs a recorded, disclosed call with a
 * customer or the office, the app asks the backend to create a conference
 * bridge. Twilio dials both legs, plays a recording disclosure, records the
 * bridge, and posts a recording webhook back to us. Nothing here touches the
 * device's native dialer or records phone calls in the background.
 *
 * No real credentials are used in the MVP. Env placeholders:
 *   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER
 */

export interface CallBridge {
  bridge_id: string;
  call_session_id: string;
  status: "created" | "ringing" | "in_progress" | "recording" | "completed";
  participant_numbers: string[];
  disclosure_played: boolean;
  created_at: string;
}

export interface RecordingWebhookPayload {
  bridge_id: string;
  recording_sid: string;
  recording_url: string;
  duration_seconds: number;
  status: "completed" | "failed";
}

const DEMO_LATENCY_MS = 400;

function demoDelay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), DEMO_LATENCY_MS));
}

export async function createOnSiteCallBridge(params: {
  callSessionId: string;
  technicianPhone: string;
  customerPhone: string;
}): Promise<CallBridge> {
  // Production: POST /api/bridge → Twilio Conference with both legs dialed out.
  return demoDelay({
    bridge_id: `bridge_${Date.now()}`,
    call_session_id: params.callSessionId,
    status: "created",
    participant_numbers: [params.technicianPhone, params.customerPhone],
    disclosure_played: true,
    created_at: new Date().toISOString(),
  });
}

export async function startRecording(bridgeId: string): Promise<{ ok: true; bridge_id: string; recording_sid: string }> {
  // Production: POST /Conferences/{sid}/Recordings (after disclosure plays).
  return demoDelay({ ok: true, bridge_id: bridgeId, recording_sid: `RE_demo_${Date.now()}` });
}

export async function stopRecording(bridgeId: string): Promise<{ ok: true; bridge_id: string }> {
  // Production: pause/stop the conference recording resource.
  return demoDelay({ ok: true, bridge_id: bridgeId });
}

export async function handleRecordingWebhook(
  payload: RecordingWebhookPayload,
): Promise<{ ok: true; call_session_id_resolved: boolean }> {
  // Production: verify Twilio signature, persist recording metadata, enqueue
  // the transcription pipeline. Demo mode simply acknowledges.
  void payload;
  return demoDelay({ ok: true, call_session_id_resolved: true });
}

export async function attachRecordingToCallSession(
  callSessionId: string,
  recordingUrl: string,
): Promise<{ ok: true; call_session_id: string; recording_url: string }> {
  // Production: update the call_sessions row + kick transcription.
  return demoDelay({ ok: true, call_session_id: callSessionId, recording_url: recordingUrl });
}

export function getBridgeIntegrationStatus() {
  return {
    provider: "twilio" as const,
    state: "disconnected" as const,
    last_sync_at: null,
    counts: { bridges_created: 1, recordings_received: 1, on_site_calls: 0 },
  };
}

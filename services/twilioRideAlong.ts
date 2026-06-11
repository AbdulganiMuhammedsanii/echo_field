import type { CallIntelligence } from "@/lib/server/intelligence/types";
import type { CallSession, PipelineStatus } from "@/types";

export interface TwilioCallSessionState {
  ok: true;
  call_session: CallSession;
  on_site_session_id: string;
  twilio_call_sid: string;
  call_status: string;
  recording_ready: boolean;
  intelligence_ready: boolean;
  intelligence_status: PipelineStatus;
  intelligence_error: string | null;
  intelligence_mode: "live" | "demo" | null;
  intelligence: CallIntelligence | null;
}

export async function fetchTwilioCallSession(params: {
  callSessionId?: string;
  onSiteSessionId?: string;
  callSid?: string;
}): Promise<TwilioCallSessionState | null> {
  const q = new URLSearchParams();
  if (params.callSessionId) q.set("call_session_id", params.callSessionId);
  if (params.onSiteSessionId) q.set("on_site_session_id", params.onSiteSessionId);
  if (params.callSid) q.set("call_sid", params.callSid);

  try {
    const res = await fetch(`/api/twilio/call-session?${q}`);
    if (!res.ok) return null;
    return (await res.json()) as TwilioCallSessionState;
  } catch {
    return null;
  }
}

export async function reprocessTwilioIntelligence(callSessionId: string): Promise<boolean> {
  try {
    const res = await fetch("/api/twilio/intelligence/reprocess", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ call_session_id: callSessionId }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

import type { CallSession, PipelineStatus } from "@/types";
import type { CallIntelligence } from "@/lib/server/intelligence/types";
import type { IntelligenceMode } from "@/lib/server/intelligence/pipeline";

export interface TwilioCallJobContext {
  job_type: string;
  customer_name: string;
}

export interface TwilioCallRecord {
  call_session: CallSession;
  on_site_session_id: string;
  twilio_call_sid: string;
  recording_sid: string | null;
  /** Proxy URL served by this app (auth handled server-side). */
  recording_playback_url: string | null;
  twilio_recording_url: string | null;
  call_status: "queued" | "ringing" | "in-progress" | "completed" | "failed" | "busy" | "no-answer";
  job_context: TwilioCallJobContext | null;
  intelligence: CallIntelligence | null;
  intelligence_status: PipelineStatus;
  intelligence_error: string | null;
  intelligence_mode: IntelligenceMode | null;
}

type Store = Map<string, TwilioCallRecord>;

const globalStore = globalThis as unknown as { __fieldcallTwilioCalls?: Store };

function store(): Store {
  if (!globalStore.__fieldcallTwilioCalls) {
    globalStore.__fieldcallTwilioCalls = new Map();
  }
  return globalStore.__fieldcallTwilioCalls;
}

export function registerTwilioCall(record: TwilioCallRecord): void {
  store().set(record.call_session.id, record);
  store().set(`sid:${record.twilio_call_sid}`, record);
}

export function getByCallSessionId(id: string): TwilioCallRecord | null {
  return store().get(id) ?? null;
}

export function getByTwilioCallSid(sid: string): TwilioCallRecord | null {
  return store().get(`sid:${sid}`) ?? null;
}

export function getByOnSiteSessionId(onSiteSessionId: string): TwilioCallRecord | null {
  for (const [key, record] of store()) {
    if (key.startsWith("sid:")) continue;
    if (record.on_site_session_id === onSiteSessionId) return record;
  }
  return null;
}

export function updateCallSession(callSessionId: string, patch: Partial<CallSession>): TwilioCallRecord | null {
  const record = getByCallSessionId(callSessionId);
  if (!record) return null;
  record.call_session = { ...record.call_session, ...patch };
  return record;
}

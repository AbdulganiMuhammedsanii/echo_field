import { NextRequest, NextResponse } from "next/server";
import { getByCallSessionId } from "@/lib/server/twilioCallStore";
import { enqueueCallIntelligence } from "@/lib/server/intelligence/processCallIntelligence";

/** Re-run ASR + analysis for an existing Twilio recording (e.g. after adding API keys). */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { call_session_id?: string } | null;
  const callSessionId = body?.call_session_id?.trim();
  if (!callSessionId) {
    return NextResponse.json({ ok: false, error: "call_session_id required" }, { status: 400 });
  }

  const record = getByCallSessionId(callSessionId);
  if (!record?.recording_sid) {
    return NextResponse.json({ ok: false, error: "recording not found for session" }, { status: 404 });
  }

  record.intelligence = null;
  record.intelligence_status = "pending";
  record.intelligence_error = null;
  enqueueCallIntelligence(callSessionId);

  return NextResponse.json({ ok: true, call_session_id: callSessionId });
}

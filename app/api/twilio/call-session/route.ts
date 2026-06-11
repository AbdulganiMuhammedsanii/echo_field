import { NextRequest, NextResponse } from "next/server";
import {
  getByCallSessionId,
  getByOnSiteSessionId,
  getByTwilioCallSid,
} from "@/lib/server/twilioCallStore";
import { enqueueCallIntelligence } from "@/lib/server/intelligence/processCallIntelligence";

/** Client poll — sync Twilio ride-along state + intelligence into the local store. */
export async function GET(req: NextRequest) {
  const callSessionId = req.nextUrl.searchParams.get("call_session_id");
  const onSiteSessionId = req.nextUrl.searchParams.get("on_site_session_id");
  const callSid = req.nextUrl.searchParams.get("call_sid");

  const record = callSessionId
    ? getByCallSessionId(callSessionId)
    : onSiteSessionId
      ? getByOnSiteSessionId(onSiteSessionId)
      : callSid
        ? getByTwilioCallSid(callSid)
        : null;

  if (!record) {
    return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  }

  // Recover pipeline if the server restarted after recording landed.
  if (
    record.recording_sid &&
    record.intelligence_status === "pending" &&
    !record.intelligence
  ) {
    enqueueCallIntelligence(record.call_session.id);
  }

  return NextResponse.json({
    ok: true,
    call_session: record.call_session,
    on_site_session_id: record.on_site_session_id,
    twilio_call_sid: record.twilio_call_sid,
    call_status: record.call_status,
    recording_ready: Boolean(record.call_session.recording_url),
    intelligence_ready: record.intelligence_status === "completed" && Boolean(record.intelligence),
    intelligence_status: record.intelligence_status,
    intelligence_error: record.intelligence_error,
    intelligence_mode: record.intelligence_mode,
    intelligence: record.intelligence,
  });
}

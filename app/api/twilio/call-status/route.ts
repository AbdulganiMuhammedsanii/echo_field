import { NextRequest, NextResponse } from "next/server";
import { getByCallSessionId, updateCallSession } from "@/lib/server/twilioCallStore";

/** Twilio call status callback — marks the ride-along leg completed on hang-up. */
export async function POST(req: NextRequest) {
  const callSessionId = req.nextUrl.searchParams.get("call_session_id");
  if (!callSessionId) {
    return NextResponse.json({ ok: false, error: "call_session_id required" }, { status: 400 });
  }

  const form = await req.formData();
  const callStatus = String(form.get("CallStatus") ?? "");
  const duration = Number(form.get("CallDuration") ?? 0);

  const record = getByCallSessionId(callSessionId);
  if (!record) {
    return NextResponse.json({ ok: false, error: "unknown call session" }, { status: 404 });
  }

  record.call_status = callStatus as typeof record.call_status;

  if (callStatus === "completed" || callStatus === "failed" || callStatus === "busy" || callStatus === "no-answer") {
    const endedAt = new Date().toISOString();
    const nextStatus =
      record.call_session.recording_url || callStatus === "completed" ? "processing" : "failed";

    updateCallSession(callSessionId, {
      ended_at: endedAt,
      duration_seconds: duration || record.call_session.duration_seconds,
      status: record.call_session.status === "recording" ? nextStatus : record.call_session.status,
    });
  }

  return NextResponse.json({ ok: true, call_status: callStatus });
}

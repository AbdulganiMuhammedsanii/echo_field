import { NextRequest, NextResponse } from "next/server";
import { getByCallSessionId, updateCallSession } from "@/lib/server/twilioCallStore";
import { enqueueCallIntelligence } from "@/lib/server/intelligence/processCallIntelligence";
import { twilioRecordingPlaybackPath } from "@/lib/twilioRecordingUrl";

/**
 * Twilio recording status callback — fires when the call recording is ready.
 * @see https://www.twilio.com/docs/voice/api/recording#recordingstatuscallback
 */
export async function POST(req: NextRequest) {
  const callSessionId = req.nextUrl.searchParams.get("call_session_id");
  if (!callSessionId) {
    return NextResponse.json({ ok: false, error: "call_session_id required" }, { status: 400 });
  }

  const form = await req.formData();
  const recordingStatus = String(form.get("RecordingStatus") ?? "");
  const recordingSid = String(form.get("RecordingSid") ?? "");
  const recordingUrl = String(form.get("RecordingUrl") ?? "");
  const duration = Number(form.get("RecordingDuration") ?? 0);

  if (recordingStatus !== "completed" || !recordingSid) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const record = getByCallSessionId(callSessionId);
  if (!record) {
    return NextResponse.json({ ok: false, error: "unknown call session" }, { status: 404 });
  }

  // Same-origin path — the WebView loads the app from LAN/ngrok; Twilio only needs webhooks.
  const playbackUrl = twilioRecordingPlaybackPath(recordingSid);

  record.recording_sid = recordingSid;
  record.twilio_recording_url = recordingUrl;
  record.recording_playback_url = playbackUrl;

  updateCallSession(callSessionId, {
    recording_url: playbackUrl,
    duration_seconds: duration,
    status: record.call_session.status === "recording" ? "processing" : record.call_session.status,
    ended_at: record.call_session.ended_at ?? new Date().toISOString(),
    transcript_status: "pending",
    ai_status: "pending",
  });

  record.intelligence_status = "pending";
  enqueueCallIntelligence(callSessionId);

  return NextResponse.json({ ok: true, call_session_id: callSessionId, recording_sid: recordingSid });
}

import { NextRequest, NextResponse } from "next/server";
import { getTwilioConfig } from "@/lib/twilioServer";
import { fetchTwilioRecordingMp3 } from "@/lib/server/fetchTwilioRecording";

/** Streams a Twilio recording through our server (credentials stay server-side). */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ sid: string }> },
) {
  const { sid } = await params;
  if (!getTwilioConfig()) {
    return NextResponse.json({ error: "Twilio not configured" }, { status: 503 });
  }

  let bytes: ArrayBuffer;
  try {
    bytes = await fetchTwilioRecordingMp3(sid);
  } catch {
    return NextResponse.json({ error: "recording not found" }, { status: 404 });
  }

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "private, max-age=3600",
    },
  });
}

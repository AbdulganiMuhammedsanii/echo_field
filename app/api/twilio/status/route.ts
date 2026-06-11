import { NextResponse } from "next/server";
import { isTwilioConfigured, getTwilioConfig } from "@/lib/twilioServer";

export async function GET() {
  const configured = isTwilioConfigured();
  const from = getTwilioConfig()?.fromNumber ?? null;

  return NextResponse.json({
    configured,
    mode: configured ? "live" : "demo",
    from_number: from,
    on_site_call_enabled: true,
  });
}

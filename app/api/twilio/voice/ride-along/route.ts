import { NextRequest, NextResponse } from "next/server";
import { buildRideAlongTwiml } from "@/lib/twilioServer";

/** Twilio fetches this when the technician answers — keeps the line open + records. */
export async function POST(req: NextRequest) {
  const jobType = req.nextUrl.searchParams.get("job_type") ?? "Service call";
  const customerName = req.nextUrl.searchParams.get("customer_name") ?? "Customer";

  const twiml = buildRideAlongTwiml(jobType, customerName);
  return new NextResponse(twiml, {
    status: 200,
    headers: { "Content-Type": "text/xml" },
  });
}

export async function GET(req: NextRequest) {
  return POST(req);
}

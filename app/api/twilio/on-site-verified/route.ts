import { NextRequest, NextResponse } from "next/server";
import { jobs as seedJobs } from "@/data/seed";
import { isValidE164 } from "@/lib/phone";
import { isTwilioConfigured, placeRideAlongCall } from "@/lib/twilioServer";

interface Body {
  to?: string;
  job_id?: string;
  technician_id?: string;
  job_type?: string;
  customer_name?: string;
  address?: string;
  on_site_session_id?: string;
}

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const { to, job_id, technician_id, job_type, customer_name, on_site_session_id } = body;

  if (!to || !isValidE164(to)) {
    return NextResponse.json(
      { ok: false, error: "A valid E.164 phone number is required (e.g. +13015550123)" },
      { status: 400 },
    );
  }

  if (!on_site_session_id?.trim()) {
    return NextResponse.json({ ok: false, error: "on_site_session_id is required" }, { status: 400 });
  }

  const job =
    (job_id ? seedJobs.find((j) => j.id === job_id) : null) ??
    (job_type ? seedJobs.find((j) => j.job_type === job_type) : null);

  if (!job) {
    return NextResponse.json({ ok: false, error: "job_id or known job_type required" }, { status: 400 });
  }

  if (!technician_id?.trim()) {
    return NextResponse.json({ ok: false, error: "technician_id is required" }, { status: 400 });
  }

  if (!isTwilioConfigured()) {
    return NextResponse.json({
      ok: true,
      mode: "demo" as const,
      message: `Simulated ride-along call to ${to} for "${job.job_type}". Add TWILIO_* env vars + public webhook URL.`,
      on_site_session_id,
    });
  }

  try {
    const result = await placeRideAlongCall({
      to,
      job,
      technicianId: technician_id.trim(),
      onSiteSessionId: on_site_session_id.trim(),
      customerName: (customer_name ?? "Customer").trim(),
    });

    return NextResponse.json({
      ok: true,
      mode: "live" as const,
      call_sid: result.callSid,
      status: result.status,
      call_session: result.callSession,
      on_site_session_id,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Twilio call failed";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}

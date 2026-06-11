import { NextRequest, NextResponse } from "next/server";
import { isValidE164 } from "@/lib/phone";
import { getAllDwells, resetJobDwell, resetTechnicianDwell } from "@/lib/server/dwellStore";
import { processLocationPing } from "@/lib/server/processLocationPing";
import { jobs as seedJobs } from "@/data/seed";

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.TECHNICIAN_LOCATION_KEY;
  if (!secret) return true;
  return req.headers.get("x-technician-key") === secret;
}

interface PostBody {
  technician_id?: string;
  latitude?: number;
  longitude?: number;
  accuracy_meters?: number;
  captured_at?: string;
  phone_e164?: string;
  source?: "device" | "simulated" | "native";
}

/** POST — ingest a GPS ping, update server dwell, optionally trigger Twilio. */
export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body: PostBody;
  try {
    body = (await req.json()) as PostBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const { technician_id, latitude, longitude, accuracy_meters, captured_at, phone_e164, source } =
    body;

  if (!technician_id?.trim()) {
    return NextResponse.json({ ok: false, error: "technician_id is required" }, { status: 400 });
  }

  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    typeof accuracy_meters !== "number"
  ) {
    return NextResponse.json(
      { ok: false, error: "latitude, longitude, and accuracy_meters are required numbers" },
      { status: 400 },
    );
  }

  if (phone_e164 && !isValidE164(phone_e164)) {
    return NextResponse.json({ ok: false, error: "Invalid phone_e164" }, { status: 400 });
  }

  try {
    const result = await processLocationPing({
      technician_id: technician_id.trim(),
      latitude,
      longitude,
      accuracy_meters,
      captured_at,
      phone_e164: phone_e164 ?? null,
      source,
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Location processing failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

/** GET — read current server dwell (sync on app resume). */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const technicianId = req.nextUrl.searchParams.get("technician_id");
  if (!technicianId) {
    return NextResponse.json({ ok: false, error: "technician_id query param required" }, { status: 400 });
  }

  const jobIds = seedJobs
    .filter(
      (j) =>
        j.technician_id === technicianId &&
        j.status !== "completed" &&
        j.status !== "canceled",
    )
    .map((j) => j.id);

  return NextResponse.json({
    ok: true,
    dwell_by_job: getAllDwells(technicianId, jobIds),
  });
}

/** DELETE — reset dwell state for a technician (demo / testing). */
export async function DELETE(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const technicianId = req.nextUrl.searchParams.get("technician_id");
  const jobId = req.nextUrl.searchParams.get("job_id");
  if (!technicianId) {
    return NextResponse.json({ ok: false, error: "technician_id required" }, { status: 400 });
  }

  if (jobId) resetJobDwell(technicianId, jobId);
  else resetTechnicianDwell(technicianId);

  return NextResponse.json({ ok: true, reset: jobId ?? "all" });
}

import type { CallSession, OnSiteSession } from "@/types";

export interface LocationPingResponse {
  ok: true;
  dwell_by_job: Record<string, number>;
  nearest_job_id: string | null;
  verification: {
    job_id: string;
    session: OnSiteSession;
    call_session: CallSession | null;
    twilio: {
      attempted: boolean;
      mode: "live" | "demo" | "skipped";
      call_sid?: string;
      call_session_id?: string;
      error?: string;
    };
  } | null;
}

export interface LocationPingParams {
  technicianId: string;
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  capturedAt?: string;
  phoneE164?: string | null;
  source?: "device" | "simulated" | "native";
}

function apiHeaders(): HeadersInit {
  const key = process.env.NEXT_PUBLIC_TECHNICIAN_LOCATION_KEY;
  const headers: HeadersInit = { "Content-Type": "application/json" };
  if (key) headers["x-technician-key"] = key;
  return headers;
}

export async function postLocationPing(
  params: LocationPingParams,
): Promise<LocationPingResponse | null> {
  try {
    const res = await fetch("/api/technician/location", {
      method: "POST",
      headers: apiHeaders(),
      body: JSON.stringify({
        technician_id: params.technicianId,
        latitude: params.latitude,
        longitude: params.longitude,
        accuracy_meters: params.accuracyMeters,
        captured_at: params.capturedAt,
        phone_e164: params.phoneE164 ?? undefined,
        source: params.source ?? "device",
      }),
    });

    if (!res.ok) return null;
    return (await res.json()) as LocationPingResponse;
  } catch {
    return null;
  }
}

export async function fetchServerDwell(technicianId: string): Promise<Record<string, number>> {
  try {
    const url = `/api/technician/location?technician_id=${encodeURIComponent(technicianId)}`;
    const headers: HeadersInit = {};
    const key = process.env.NEXT_PUBLIC_TECHNICIAN_LOCATION_KEY;
    if (key) headers["x-technician-key"] = key;

    const res = await fetch(url, { headers });
    if (!res.ok) return {};
    const data = (await res.json()) as { dwell_by_job?: Record<string, number> };
    return data.dwell_by_job ?? {};
  } catch {
    return {};
  }
}

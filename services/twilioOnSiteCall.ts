/**
 * Client service: trigger a Twilio recorded ride-along call on on-site verification.
 */

import type { CallSession } from "@/types";

export interface OnSiteVerifiedCallParams {
  technicianPhone: string;
  technicianId: string;
  jobId: string;
  jobType: string;
  customerName: string;
  address: string;
  onSiteSessionId: string;
}

export type OnSiteCallResult =
  | { ok: true; mode: "live"; callSid: string; status: string; callSession: CallSession }
  | { ok: true; mode: "demo"; message: string }
  | { ok: false; error: string };

export async function triggerOnSiteVerifiedCall(
  params: OnSiteVerifiedCallParams,
): Promise<OnSiteCallResult> {
  try {
    const res = await fetch("/api/twilio/on-site-verified", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: params.technicianPhone,
        job_id: params.jobId,
        technician_id: params.technicianId,
        job_type: params.jobType,
        customer_name: params.customerName,
        address: params.address,
        on_site_session_id: params.onSiteSessionId,
      }),
    });

    const data = (await res.json()) as Record<string, unknown>;

    if (!res.ok || !data.ok) {
      return { ok: false, error: String(data.error ?? "Call request failed") };
    }

    if (data.mode === "live") {
      return {
        ok: true,
        mode: "live",
        callSid: String(data.call_sid),
        status: String(data.status),
        callSession: data.call_session as CallSession,
      };
    }

    return {
      ok: true,
      mode: "demo",
      message: String(data.message ?? "Simulated call"),
    };
  } catch {
    return { ok: false, error: "Network error — could not reach Twilio API" };
  }
}

export interface TwilioStatus {
  configured: boolean;
  mode: "live" | "demo";
  from_number: string | null;
}

export async function fetchTwilioStatus(): Promise<TwilioStatus> {
  try {
    const res = await fetch("/api/twilio/status");
    if (!res.ok) throw new Error("status failed");
    return (await res.json()) as TwilioStatus;
  } catch {
    return { configured: false, mode: "demo", from_number: null };
  }
}

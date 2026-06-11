import { clearAllDwell, clearDwell } from "@/lib/dwellState";

type ArrivalResetDispatch = (action: {
  type: "RESET_ARRIVAL_VERIFICATION";
  technicianId: string;
  jobId?: string;
}) => void;

function apiHeaders(): HeadersInit {
  const key = process.env.NEXT_PUBLIC_TECHNICIAN_LOCATION_KEY;
  const headers: HeadersInit = {};
  if (key) headers["x-technician-key"] = key;
  return headers;
}

/** Clear server-side dwell + trigger lock so Twilio can fire again. */
export async function resetServerVerification(
  technicianId: string,
  jobId?: string,
): Promise<boolean> {
  try {
    const params = new URLSearchParams({ technician_id: technicianId });
    if (jobId) params.set("job_id", jobId);

    const res = await fetch(`/api/technician/location?${params}`, {
      method: "DELETE",
      headers: apiHeaders(),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Clear client-side dwell timestamps (wall-clock fallback). */
export function resetClientDwell(technicianId: string, jobId?: string): void {
  if (jobId) clearDwell(technicianId, jobId);
  else clearAllDwell(technicianId);
}

/** Full reset so auto-verify + Twilio can fire again for the same job. */
export async function resetArrivalVerification(
  dispatch: ArrivalResetDispatch,
  technicianId: string,
  jobId?: string,
): Promise<boolean> {
  resetClientDwell(technicianId, jobId);
  dispatch({ type: "RESET_ARRIVAL_VERIFICATION", technicianId, jobId });
  return resetServerVerification(technicianId, jobId);
}

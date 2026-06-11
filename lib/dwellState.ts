/**
 * Wall-clock dwell tracking for on-site auto-verify.
 *
 * iOS suspends JS in background — interval counters freeze. Instead we record
 * when the tech entered the geofence and compute elapsed real time on resume.
 */

const DWELL_KEY_PREFIX = "fieldcall:v1:dwell-start:";

/** Max gap without a foreground GPS check before we discard a stale dwell. */
export const DWELL_STALE_MS = 30 * 60 * 1000;

type DwellRecord = {
  started_at: number;
  last_seen_at: number;
};

function storageKey(technicianId: string): string {
  return `${DWELL_KEY_PREFIX}${technicianId}`;
}

function readAll(technicianId: string): Record<string, DwellRecord> {
  try {
    const raw = localStorage.getItem(storageKey(technicianId));
    return raw ? (JSON.parse(raw) as Record<string, DwellRecord>) : {};
  } catch {
    return {};
  }
}

function writeAll(technicianId: string, data: Record<string, DwellRecord>): void {
  try {
    if (Object.keys(data).length === 0) {
      localStorage.removeItem(storageKey(technicianId));
    } else {
      localStorage.setItem(storageKey(technicianId), JSON.stringify(data));
    }
  } catch {
    // private mode
  }
}

export function clearDwell(technicianId: string, jobId: string): void {
  const all = readAll(technicianId);
  delete all[jobId];
  writeAll(technicianId, all);
}

export function clearAllDwell(technicianId: string): void {
  writeAll(technicianId, {});
}

/** Mark the tech as inside the geofence; returns elapsed dwell seconds. */
export function touchDwell(technicianId: string, jobId: string, atSite: boolean): number {
  const now = Date.now();
  const all = readAll(technicianId);

  if (!atSite) {
    if (all[jobId]) {
      delete all[jobId];
      writeAll(technicianId, all);
    }
    return 0;
  }

  const existing = all[jobId];
  if (!existing || now - existing.last_seen_at > DWELL_STALE_MS) {
    all[jobId] = { started_at: now, last_seen_at: now };
    writeAll(technicianId, all);
    return 0;
  }

  existing.last_seen_at = now;
  writeAll(technicianId, all);
  return Math.floor((now - existing.started_at) / 1000);
}

export function getDwellSeconds(technicianId: string, jobId: string): number {
  const record = readAll(technicianId)[jobId];
  if (!record) return 0;
  const now = Date.now();
  if (now - record.last_seen_at > DWELL_STALE_MS) {
    clearDwell(technicianId, jobId);
    return 0;
  }
  return Math.floor((now - record.started_at) / 1000);
}

export function loadActiveDwells(technicianId: string): Record<string, number> {
  const all = readAll(technicianId);
  const now = Date.now();
  const out: Record<string, number> = {};
  for (const [jobId, record] of Object.entries(all)) {
    if (now - record.last_seen_at > DWELL_STALE_MS) continue;
    out[jobId] = Math.floor((now - record.started_at) / 1000);
  }
  return out;
}

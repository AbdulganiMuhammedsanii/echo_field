/**
 * In-memory server-side dwell state (per technician + job).
 * Survives hot reload in dev via globalThis; swap for Redis/DB in production.
 */

const STALE_MS = 30 * 60 * 1000;

export interface DwellRecord {
  started_at: number;
  last_seen_at: number;
  triggered: boolean;
  session_id: string | null;
}

type Store = Map<string, DwellRecord>;

const globalStore = globalThis as unknown as { __fieldcallDwell?: Store };

function store(): Store {
  if (!globalStore.__fieldcallDwell) {
    globalStore.__fieldcallDwell = new Map();
  }
  return globalStore.__fieldcallDwell;
}

function key(technicianId: string, jobId: string): string {
  return `${technicianId}:${jobId}`;
}

export function touchDwellRecord(
  technicianId: string,
  jobId: string,
  atSite: boolean,
): { dwellSeconds: number; record: DwellRecord | null } {
  const k = key(technicianId, jobId);
  const now = Date.now();
  const s = store();

  if (!atSite) {
    s.delete(k);
    return { dwellSeconds: 0, record: null };
  }

  let record = s.get(k);
  if (!record || now - record.last_seen_at > STALE_MS) {
    record = { started_at: now, last_seen_at: now, triggered: false, session_id: null };
    s.set(k, record);
    return { dwellSeconds: 0, record };
  }

  record.last_seen_at = now;
  const dwellSeconds = Math.floor((now - record.started_at) / 1000);
  return { dwellSeconds, record };
}

export function markTriggered(
  technicianId: string,
  jobId: string,
  sessionId: string,
): void {
  const k = key(technicianId, jobId);
  const record = store().get(k);
  if (record) {
    record.triggered = true;
    record.session_id = sessionId;
  }
}

export function isTriggered(technicianId: string, jobId: string): boolean {
  return store().get(key(technicianId, jobId))?.triggered ?? false;
}

export function getDwellSeconds(technicianId: string, jobId: string): number {
  const record = store().get(key(technicianId, jobId));
  if (!record) return 0;
  const now = Date.now();
  if (now - record.last_seen_at > STALE_MS) {
    store().delete(key(technicianId, jobId));
    return 0;
  }
  return Math.floor((now - record.started_at) / 1000);
}

export function getAllDwells(technicianId: string, jobIds: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const jobId of jobIds) {
    const secs = getDwellSeconds(technicianId, jobId);
    if (secs > 0) out[jobId] = secs;
  }
  return out;
}

export function resetTechnicianDwell(technicianId: string): void {
  const s = store();
  for (const k of s.keys()) {
    if (k.startsWith(`${technicianId}:`)) s.delete(k);
  }
}

export function resetJobDwell(technicianId: string, jobId: string): void {
  store().delete(key(technicianId, jobId));
}

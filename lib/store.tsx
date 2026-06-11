"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from "react";
import type {
  AIChapter,
  AIFinding,
  AuditEvent,
  AuditEventType,
  CallNote,
  CallSession,
  Customer,
  GpsFix,
  Job,
  JobStatus,
  OnSiteSession,
  Opportunity,
  OpportunityStatus,
  Role,
  Technician,
  TranscriptSegment,
  User,
} from "@/types";
import * as seed from "@/data/seed";
import { generateId } from "@/lib/id";
import { ROLE_DEFAULT_USER } from "@/lib/rbac";

/**
 * Local-first state store.
 *
 * The entire demo dataset lives in a single reducer persisted to
 * localStorage. Every mutation flows through typed actions, which maps 1:1
 * onto a future Supabase data layer (each action becomes an insert/update +
 * realtime subscription instead of a reducer case).
 */

const STORAGE_KEY = "fieldcall:v1:state";

export interface AppState {
  role: Role;
  activeTechnicianId: string;
  users: User[];
  technicians: Technician[];
  customers: Customer[];
  jobs: Job[];
  onSiteSessions: OnSiteSession[];
  callSessions: CallSession[];
  transcriptSegments: TranscriptSegment[];
  aiChapters: AIChapter[];
  aiFindings: AIFinding[];
  opportunities: Opportunity[];
  auditEvents: AuditEvent[];
}

function buildSeedState(): AppState {
  return {
    role: "technician",
    activeTechnicianId: "tech_marcus",
    users: seed.users,
    technicians: seed.technicians,
    customers: seed.customers,
    jobs: seed.jobs,
    onSiteSessions: seed.onSiteSessions,
    callSessions: seed.callSessions,
    transcriptSegments: seed.transcriptSegments,
    aiChapters: seed.aiChapters,
    aiFindings: seed.aiFindings,
    opportunities: seed.opportunities,
    auditEvents: seed.auditEvents,
  };
}

type Action =
  | { type: "HYDRATE"; state: AppState }
  | { type: "SET_ROLE"; role: Role }
  | { type: "UPDATE_TECH_GPS"; technicianId: string; fix: GpsFix }
  | { type: "UPSERT_ONSITE_SESSION"; session: OnSiteSession }
  | { type: "UPDATE_JOB_STATUS"; jobId: string; status: JobStatus }
  | { type: "UPSERT_CALL_SESSION"; session: CallSession }
  | { type: "ADD_CALL_NOTE"; callSessionId: string; note: CallNote }
  | {
      type: "ATTACH_INTELLIGENCE";
      callSessionId: string;
      segments: TranscriptSegment[];
      chapters: AIChapter[];
      findings: AIFinding[];
      opportunities: Opportunity[];
    }
  | { type: "SET_OPPORTUNITY_STATUS"; opportunityId: string; status: OpportunityStatus }
  | { type: "MARK_CALL_REVIEWED"; callSessionId: string }
  | { type: "ADD_AUDIT"; event: AuditEvent }
  | { type: "RESET_ARRIVAL_VERIFICATION"; technicianId: string; jobId?: string }
  | { type: "RESET" };

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const idx = list.findIndex((x) => x.id === item.id);
  if (idx === -1) return [...list, item];
  const next = [...list];
  next[idx] = item;
  return next;
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "HYDRATE":
      return action.state;
    case "SET_ROLE":
      return { ...state, role: action.role };
    case "UPDATE_TECH_GPS":
      return {
        ...state,
        technicians: state.technicians.map((t) =>
          t.id === action.technicianId ? { ...t, last_gps: action.fix } : t,
        ),
      };
    case "UPSERT_ONSITE_SESSION":
      return { ...state, onSiteSessions: upsert(state.onSiteSessions, action.session) };
    case "RESET_ARRIVAL_VERIFICATION": {
      const { technicianId, jobId } = action;
      const onSiteSessions = state.onSiteSessions.filter((s) => {
        if (s.technician_id !== technicianId) return true;
        if (jobId && s.job_id !== jobId) return true;
        return s.status !== "verified_on_site" && s.status !== "flagged" && s.status !== "pending";
      });
      const jobs = state.jobs.map((j) => {
        if (j.technician_id !== technicianId) return j;
        if (jobId && j.id !== jobId) return j;
        if (j.status === "in_progress") return { ...j, status: "dispatched" as const };
        return j;
      });
      return { ...state, onSiteSessions, jobs };
    }
    case "UPDATE_JOB_STATUS":
      return {
        ...state,
        jobs: state.jobs.map((j) =>
          j.id === action.jobId ? { ...j, status: action.status } : j,
        ),
      };
    case "UPSERT_CALL_SESSION":
      return { ...state, callSessions: upsert(state.callSessions, action.session) };
    case "ADD_CALL_NOTE":
      return {
        ...state,
        callSessions: state.callSessions.map((c) =>
          c.id === action.callSessionId ? { ...c, notes: [...c.notes, action.note] } : c,
        ),
      };
    case "ATTACH_INTELLIGENCE":
      return {
        ...state,
        transcriptSegments: [
          ...state.transcriptSegments.filter((s) => s.call_session_id !== action.callSessionId),
          ...action.segments,
        ],
        aiChapters: [
          ...state.aiChapters.filter((c) => c.call_session_id !== action.callSessionId),
          ...action.chapters,
        ],
        aiFindings: [
          ...state.aiFindings.filter((f) => f.call_session_id !== action.callSessionId),
          ...action.findings,
        ],
        opportunities: [
          ...state.opportunities.filter((o) => o.call_session_id !== action.callSessionId),
          ...action.opportunities,
        ],
      };
    case "SET_OPPORTUNITY_STATUS":
      return {
        ...state,
        opportunities: state.opportunities.map((o) =>
          o.id === action.opportunityId ? { ...o, status: action.status } : o,
        ),
      };
    case "MARK_CALL_REVIEWED":
      return {
        ...state,
        callSessions: state.callSessions.map((c) =>
          c.id === action.callSessionId
            ? { ...c, needs_review: false, reviewed_at: new Date().toISOString() }
            : c,
        ),
      };
    case "ADD_AUDIT":
      return { ...state, auditEvents: [action.event, ...state.auditEvents].slice(0, 500) };
    case "RESET":
      return buildSeedState();
    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

interface PersistedPayload {
  version: 1;
  saved_on: string; // YYYY-MM-DD, used to refresh "today's schedule" dates
  state: AppState;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadPersisted(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const payload = JSON.parse(raw) as PersistedPayload;
    if (payload.version !== 1 || !payload.state?.jobs) return null;

    const state = payload.state;
    // Merge seed job metadata (schedule, address, coordinates) so demo updates
    // apply without wiping local session progress.
    const seedJobs = new Map(seed.jobs.map((j) => [j.id, j]));
    state.jobs = state.jobs.map((j) => {
      const fresh = seedJobs.get(j.id);
      if (!fresh) return j;
      return {
        ...j,
        scheduled_start: fresh.scheduled_start,
        scheduled_end: fresh.scheduled_end,
        address: fresh.address,
        latitude: fresh.latitude,
        longitude: fresh.longitude,
        geofence_radius_feet: fresh.geofence_radius_feet,
      };
    });
    const seedCustomers = new Map(seed.customers.map((c) => [c.id, c]));
    state.customers = state.customers.map((c) => {
      const fresh = seedCustomers.get(c.id);
      return fresh ? { ...c, address: fresh.address, phone: fresh.phone } : c;
    });
    return state;
  } catch {
    return null;
  }
}

function persist(state: AppState) {
  try {
    const payload: PersistedPayload = { version: 1, saved_on: todayKey(), state };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage full / private mode — app keeps working in-memory.
  }
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface StoreContextValue {
  state: AppState;
  hydrated: boolean;
  dispatch: React.Dispatch<Action>;
  /** Append an audit event attributed to the current role's demo user. */
  logAudit: (
    type: AuditEventType,
    detail: string,
    refs?: { job_id?: string; call_session_id?: string; on_site_session_id?: string },
  ) => void;
  resetDemo: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, buildSeedState);
  const [hydrated, setHydrated] = React.useState(false);
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const persisted = loadPersisted();
    if (persisted) dispatch({ type: "HYDRATE", state: persisted });
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (persistTimer.current) clearTimeout(persistTimer.current);
    persistTimer.current = setTimeout(() => persist(state), 250);
    return () => {
      if (persistTimer.current) clearTimeout(persistTimer.current);
    };
  }, [state, hydrated]);

  const value = useMemo<StoreContextValue>(() => {
    const logAudit: StoreContextValue["logAudit"] = (type, detail, refs) => {
      const event: AuditEvent = {
        id: generateId("audit"),
        tenant_id: seed.TENANT_ID,
        type,
        actor_user_id: ROLE_DEFAULT_USER[state.role],
        actor_role: state.role,
        detail,
        created_at: new Date().toISOString(),
        ...refs,
      };
      dispatch({ type: "ADD_AUDIT", event });
    };

    return {
      state,
      hydrated,
      dispatch,
      logAudit,
      resetDemo: () => {
        dispatch({ type: "RESET" });
        const event: AuditEvent = {
          id: generateId("audit"),
          tenant_id: seed.TENANT_ID,
          type: "demo_reset",
          actor_user_id: ROLE_DEFAULT_USER[state.role],
          actor_role: state.role,
          detail: "Demo data reset to seed state.",
          created_at: new Date().toISOString(),
        };
        dispatch({ type: "ADD_AUDIT", event });
      },
    };
  }, [state, hydrated]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

// ---------------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------------

export function useJob(jobId: string | null | undefined) {
  const { state } = useStore();
  return state.jobs.find((j) => j.id === jobId) ?? null;
}

export function useCustomer(customerId: string | null | undefined) {
  const { state } = useStore();
  return state.customers.find((c) => c.id === customerId) ?? null;
}

export function useTechnician(technicianId: string | null | undefined) {
  const { state } = useStore();
  return state.technicians.find((t) => t.id === technicianId) ?? null;
}

export function useCallIntelligence(callSessionId: string) {
  const { state } = useStore();
  return useMemo(
    () => ({
      segments: state.transcriptSegments
        .filter((s) => s.call_session_id === callSessionId)
        .sort((a, b) => a.timestamp_seconds - b.timestamp_seconds),
      chapters: state.aiChapters
        .filter((c) => c.call_session_id === callSessionId)
        .sort((a, b) => a.timestamp_seconds - b.timestamp_seconds),
      findings: state.aiFindings
        .filter((f) => f.call_session_id === callSessionId)
        .sort((a, b) => a.timestamp_seconds - b.timestamp_seconds),
      opportunities: state.opportunities
        .filter((o) => o.call_session_id === callSessionId)
        .sort((a, b) => a.timestamp_seconds - b.timestamp_seconds),
    }),
    [state, callSessionId],
  );
}

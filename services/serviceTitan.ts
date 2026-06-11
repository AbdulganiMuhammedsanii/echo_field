import type { Customer, IntegrationStatus, Job, JobStatus, Technician } from "@/types";
import { customers, jobs, technicians } from "@/data/seed";

/**
 * ServiceTitan integration — DEMO MODE.
 *
 * Every function here mirrors the shape of the eventual ServiceTitan v2 API
 * client. In production these become authenticated HTTP calls using
 * SERVICETITAN_CLIENT_ID / SERVICETITAN_CLIENT_SECRET (server-side only);
 * for the MVP they resolve seeded data after a simulated network delay so
 * the UI exercises real async paths.
 */

const DEMO_LATENCY_MS = 350;

function demoDelay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), DEMO_LATENCY_MS));
}

export async function fetchJobs(): Promise<Job[]> {
  return demoDelay(jobs.map((j) => ({ ...j })));
}

export async function fetchTechnicians(): Promise<Technician[]> {
  return demoDelay(technicians.map((t) => ({ ...t })));
}

export async function fetchCustomers(): Promise<Customer[]> {
  return demoDelay(customers.map((c) => ({ ...c })));
}

export async function updateJobStatus(
  jobId: string,
  status: JobStatus,
): Promise<{ ok: true; job_id: string; status: JobStatus }> {
  // Production: PATCH /jpm/v2/tenant/{tenant}/jobs/{id}
  return demoDelay({ ok: true, job_id: jobId, status });
}

export async function attachCallToJob(
  jobId: string,
  callSessionId: string,
): Promise<{ ok: true; job_id: string; call_session_id: string; note_id: string }> {
  // Production: create a job note + attachment referencing the recording.
  return demoDelay({
    ok: true,
    job_id: jobId,
    call_session_id: callSessionId,
    note_id: `st_note_${Date.now()}`,
  });
}

export async function createOpportunityNote(
  jobId: string,
  opportunityTitle: string,
): Promise<{ ok: true; job_id: string; note_id: string }> {
  // Production: POST a tagged job note so CSRs see the opportunity inside ST.
  void opportunityTitle;
  return demoDelay({ ok: true, job_id: jobId, note_id: `st_opp_${Date.now()}` });
}

export function getIntegrationStatus(): IntegrationStatus {
  return {
    provider: "servicetitan",
    state: "connected_demo",
    last_sync_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    counts: {
      jobs_synced: jobs.length,
      technicians_synced: technicians.length,
      customers_synced: customers.length,
    },
  };
}

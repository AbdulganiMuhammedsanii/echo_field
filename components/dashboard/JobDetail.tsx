"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useStore } from "@/lib/store";
import {
  formatClock,
  formatCurrency,
  formatDateTime,
  formatDistanceFeet,
  formatRelative,
  formatTime,
} from "@/lib/format";
import { Avatar, Badge, Button, Card, EmptyState, SectionLabel, type Tone } from "@/components/ui";

const JOB_STATUS_TONE: Record<string, Tone> = {
  scheduled: "neutral",
  dispatched: "info",
  in_progress: "ember",
  completed: "verify",
  canceled: "neutral",
};

export function JobDetail({ jobId }: { jobId: string }) {
  const { state, hydrated } = useStore();

  const job = state.jobs.find((j) => j.id === jobId) ?? null;
  const customer = state.customers.find((c) => c.id === job?.customer_id) ?? null;
  const technician = state.technicians.find((t) => t.id === job?.technician_id) ?? null;

  const sessions = useMemo(
    () =>
      state.onSiteSessions
        .filter((s) => s.job_id === jobId)
        .sort((a, b) => (b.arrived_at ?? "").localeCompare(a.arrived_at ?? "")),
    [state.onSiteSessions, jobId],
  );
  const calls = useMemo(
    () =>
      state.callSessions
        .filter((c) => c.job_id === jobId)
        .sort((a, b) => b.started_at.localeCompare(a.started_at)),
    [state.callSessions, jobId],
  );
  const opportunities = state.opportunities.filter((o) => o.job_id === jobId);
  const audit = state.auditEvents.filter((e) => e.job_id === jobId).slice(0, 12);

  if (!hydrated) return null;

  if (!job) {
    return (
      <div className="mx-auto max-w-md pt-16">
        <EmptyState
          title="Job not found"
          detail="This job may have been removed when demo data was reset."
          action={
            <Link href="/dashboard">
              <Button variant="secondary" size="sm">Back to operations</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-faint">
            <Link href="/dashboard" className="hover:text-text">Operations</Link>
            <span>/</span>
            <span className="font-mono">{job.service_titan_job_id}</span>
          </div>
          <h1 className="mt-1 font-display text-xl font-bold tracking-tight">{job.job_type}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <Badge tone={JOB_STATUS_TONE[job.status] ?? "neutral"}>
              {job.status.replace("_", " ")}
            </Badge>
            <Badge tone="neutral">{job.trade.toUpperCase()}</Badge>
            {job.priority !== "normal" && (
              <Badge tone={job.priority === "emergency" ? "record" : "warn"}>{job.priority}</Badge>
            )}
            <span className="text-xs text-faint">
              {formatTime(job.scheduled_start)} – {formatTime(job.scheduled_end)} · {job.address}
            </span>
          </div>
        </div>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-4">
          {/* Summary */}
          <Card className="p-4">
            <SectionLabel>Job summary</SectionLabel>
            <p className="mt-2 text-sm leading-relaxed text-muted">{job.job_summary}</p>
          </Card>

          {/* On-site sessions */}
          <Card className="overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <SectionLabel>On-site sessions</SectionLabel>
            </div>
            <div className="space-y-3 p-4">
              {sessions.length === 0 && (
                <EmptyState
                  title="No on-site sessions"
                  detail="GPS-verified arrival sessions for this job will appear here."
                />
              )}
              {sessions.map((s) => {
                const v = s.verification_signals;
                return (
                  <div key={s.id} className="rounded-xl border border-line bg-raised p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold">
                        Arrived {formatDateTime(s.arrived_at)}
                        {s.completed_at && (
                          <span className="text-muted"> → completed {formatTime(s.completed_at)}</span>
                        )}
                      </p>
                      <Badge tone={v.manual_override ? "warn" : "verify"}>
                        {v.manual_override ? "Manual override" : "GPS verified"}
                      </Badge>
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                      <SignalCell label="Distance" value={formatDistanceFeet(v.distance_feet)} ok={v.gps_within_geofence} />
                      <SignalCell label={`Within ${s.geofence_radius_feet} ft`} value={v.gps_within_geofence ? "Yes" : "No"} ok={v.gps_within_geofence} />
                      <SignalCell label="Dwell" value={`${v.dwell_seconds_observed}s / ${s.dwell_seconds_required}s`} ok={v.dwell_satisfied} />
                      <SignalCell label="Schedule match" value={v.schedule_match ? "Yes" : "No"} ok={v.schedule_match} />
                    </div>
                    {v.manual_override && v.override_reason && (
                      <p className="mt-2 rounded-lg bg-warn-soft px-2.5 py-1.5 text-[11px] text-warn">
                        Override reason: {v.override_reason}
                      </p>
                    )}
                    <p className="mt-2 text-[10px] text-faint">
                      GPS source: {v.gps_source} · Session {s.id}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Calls */}
          <Card className="overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <SectionLabel>Ride-along calls</SectionLabel>
            </div>
            {calls.length === 0 ? (
              <div className="p-4">
                <EmptyState title="No calls yet" detail="Recordings attached to this job will appear here." />
              </div>
            ) : (
              <ul className="divide-y divide-line/60">
                {calls.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/dashboard/calls/${c.id}`}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-raised/50"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold">
                          {formatDateTime(c.started_at)} · {formatClock(c.duration_seconds)}
                        </p>
                        <p className="text-[11px] text-faint">
                          Transcript {c.transcript_status} · AI {c.ai_status} ·{" "}
                          {c.recording_url ? "audio captured" : "simulated"}
                        </p>
                      </div>
                      <Badge
                        tone={
                          c.status === "completed" ? "verify" : c.status === "failed" ? "record" : "info"
                        }
                      >
                        {c.status}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Right rail */}
        <div className="min-w-0 space-y-4">
          {/* Customer */}
          <Card className="p-4">
            <SectionLabel>Customer</SectionLabel>
            {customer ? (
              <div className="mt-2.5 space-y-2 text-xs">
                <p className="font-display text-base font-bold">{customer.name}</p>
                <InfoRow label="Phone" value={customer.phone} />
                <InfoRow label="Email" value={customer.email} />
                <InfoRow label="ST ID" value={customer.service_titan_customer_id} />
                <InfoRow
                  label="Membership"
                  value={customer.member_status === "member" ? "Member" : "Non-member"}
                />
                <InfoRow label="Lifetime value" value={formatCurrency(customer.lifetime_value)} />
                <p className="rounded-lg bg-raised px-2.5 py-2 text-[11px] leading-relaxed text-muted">
                  {customer.notes}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-faint">No customer linked.</p>
            )}
          </Card>

          {/* Technician */}
          <Card className="p-4">
            <SectionLabel>Assigned technician</SectionLabel>
            {technician ? (
              <div className="mt-2.5 flex items-center gap-3">
                <Avatar initials={technician.avatar_initials} size="lg" />
                <div>
                  <p className="text-sm font-semibold">{technician.name}</p>
                  <p className="text-[11px] text-faint">
                    {technician.truck_number} · {technician.trade.toUpperCase()} · {technician.phone}
                  </p>
                  <p className="text-[11px] text-faint">
                    Last GPS:{" "}
                    {technician.last_gps ? formatRelative(technician.last_gps.captured_at) : "no fix"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-faint">Unassigned.</p>
            )}
          </Card>

          {/* Opportunities */}
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <SectionLabel>Opportunities</SectionLabel>
              <span className="text-[11px] text-faint">{opportunities.length}</span>
            </div>
            <div className="space-y-2 p-4">
              {opportunities.length === 0 && <EmptyState title="None detected" />}
              {opportunities.map((o) => (
                <Link
                  key={o.id}
                  href={`/dashboard/calls/${o.call_session_id}?t=${o.timestamp_seconds}`}
                  className="block rounded-xl border border-ember/20 bg-ember-soft px-3 py-2.5 transition-colors hover:border-ember/40"
                >
                  <p className="text-xs font-semibold leading-snug">{o.title}</p>
                  <p className="mt-1 font-mono text-[10px] text-faint">
                    @ {formatClock(o.timestamp_seconds)} ·{" "}
                    {o.estimated_value > 0 ? formatCurrency(o.estimated_value) : "no est. value"} · {o.status}
                  </p>
                </Link>
              ))}
            </div>
          </Card>

          {/* Audit trail */}
          <Card className="overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <SectionLabel>Audit trail</SectionLabel>
            </div>
            <div className="p-4">
              {audit.length === 0 ? (
                <EmptyState title="No events" />
              ) : (
                <ul className="space-y-3">
                  {audit.map((e) => (
                    <li key={e.id} className="flex gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-faint" />
                      <div>
                        <p className="text-[11px] leading-snug text-muted">{e.detail}</p>
                        <p className="mt-0.5 text-[10px] text-faint">
                          {e.type} · {e.actor_role} · {formatRelative(e.created_at)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function SignalCell({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="rounded-lg bg-bg px-2.5 py-2">
      <p className="text-[10px] text-faint">{label}</p>
      <p className={`mt-0.5 font-semibold tabular-nums ${ok ? "text-verify" : "text-warn"}`}>{value}</p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0 text-faint">{label}</span>
      <span className="min-w-0 truncate text-right font-medium">{value}</span>
    </div>
  );
}

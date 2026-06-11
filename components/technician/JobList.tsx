"use client";

import type { GpsFix, Job } from "@/types";
import { useStore } from "@/lib/store";
import { checkGeofence } from "@/lib/geo";
import { Badge, EmptyState, SectionLabel, type Tone } from "@/components/ui";
import { formatDistanceFeet, formatTime } from "@/lib/format";

const STATUS_META: Record<Job["status"], { label: string; tone: Tone }> = {
  scheduled: { label: "Scheduled", tone: "neutral" },
  dispatched: { label: "Dispatched", tone: "info" },
  in_progress: { label: "In progress", tone: "ember" },
  completed: { label: "Completed", tone: "verify" },
  canceled: { label: "Canceled", tone: "neutral" },
};

const TRADE_LABELS: Record<Job["trade"], string> = {
  hvac: "HVAC",
  plumbing: "Plumbing",
  electrical: "Electrical",
  garage_door: "Garage Door",
};

export function JobList({
  jobs,
  fix,
  onSelect,
}: {
  jobs: Job[];
  fix: GpsFix | null;
  onSelect: (id: string) => void;
}) {
  const { state } = useStore();

  if (jobs.length === 0) {
    return (
      <div className="pt-8">
        <EmptyState
          title="No jobs assigned today"
          detail="When dispatch assigns you a job, it will show up here automatically."
        />
      </div>
    );
  }

  const active = jobs.filter((j) => j.status !== "completed" && j.status !== "canceled");
  const done = jobs.filter((j) => j.status === "completed" || j.status === "canceled");

  return (
    <div className="space-y-5 pt-4 animate-fade-up">
      <div>
        <div className="flex items-baseline justify-between">
          <SectionLabel>Today&apos;s jobs</SectionLabel>
          <span className="text-[11px] text-faint">
            {active.length} open · {done.length} done
          </span>
        </div>
        <div className="mt-2.5 space-y-2.5">
          {active.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              fix={fix}
              onSelect={onSelect}
              customerName={customerName(state, job)}
            />
          ))}
          {active.length === 0 && (
            <EmptyState title="All caught up" detail="Every job on today's board is complete." />
          )}
        </div>
      </div>

      {done.length > 0 && (
        <div>
          <SectionLabel>Completed</SectionLabel>
          <div className="mt-2.5 space-y-2.5">
            {done.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                fix={fix}
                onSelect={onSelect}
                customerName={customerName(state, job)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function customerName(state: ReturnType<typeof useStore>["state"], job: Job): string {
  return state.customers.find((c) => c.id === job.customer_id)?.name ?? "Unknown customer";
}

function JobCard({
  job,
  fix,
  customerName,
  onSelect,
}: {
  job: Job;
  fix: GpsFix | null;
  customerName: string;
  onSelect: (id: string) => void;
}) {
  const meta = STATUS_META[job.status];
  const geo = fix ? checkGeofence(fix, job) : null;
  const atSite = geo?.withinGeofence ?? false;

  return (
    <button
      onClick={() => onSelect(job.id)}
      className={`block w-full rounded-2xl border bg-surface p-4 text-left shadow-card transition-all active:scale-[0.985] hover:border-line-strong ${
        atSite ? "border-verify/40 ring-1 ring-verify/20" : "border-line"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] text-faint">{job.service_titan_job_id}</p>
          <p className="mt-0.5 truncate font-display text-[15px] font-bold leading-snug">
            {job.job_type}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted">{customerName}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {atSite && <Badge tone="verify">At site</Badge>}
          <Badge tone={meta.tone}>{meta.label}</Badge>
        </div>
      </div>
      {geo && (
        <p className={`mt-2 text-xs font-semibold tabular-nums ${atSite ? "text-verify" : "text-muted"}`}>
          {formatDistanceFeet(geo.distanceFeet)} from job
        </p>
      )}
      <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
        <span className="flex items-center gap-1.5 text-xs text-muted">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-faint">
            <circle cx="6" cy="6" r="4.6" stroke="currentColor" strokeWidth="1.2" />
            <path d="M6 3.5V6l1.8 1.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          {formatTime(job.scheduled_start)} – {formatTime(job.scheduled_end)}
        </span>
        <span className="flex items-center gap-2 text-[11px] text-faint">
          <span>{TRADE_LABELS[job.trade]}</span>
          {job.priority !== "normal" && (
            <Badge tone={job.priority === "emergency" ? "record" : "warn"}>
              {job.priority === "emergency" ? "Emergency" : "High priority"}
            </Badge>
          )}
        </span>
      </div>
    </button>
  );
}

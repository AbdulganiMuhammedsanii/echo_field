"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { Job, JobStatus } from "@/types";
import { useStore } from "@/lib/store";
import { formatCurrency, formatRelative } from "@/lib/format";
import { Badge, Card, EmptyState, PanelHeader, SectionLabel, type Tone } from "@/components/ui";

const TRADE_TAG: Record<string, { label: string; className: string }> = {
  hvac: { label: "Cooling", className: "bg-sky-100 text-sky-700" },
  plumbing: { label: "Plumbing", className: "bg-rose-100 text-rose-700" },
  electrical: { label: "Electrical", className: "bg-amber-100 text-amber-800" },
};

const STATUS_META: Record<JobStatus, { label: string; tone: Tone }> = {
  scheduled: { label: "New", tone: "neutral" },
  dispatched: { label: "Dispatched", tone: "info" },
  in_progress: { label: "In progress", tone: "verify" },
  completed: { label: "Completed", tone: "verify" },
  canceled: { label: "Canceled", tone: "neutral" },
};

function isCommercialWatch(job: Job, lifetimeValue: number, notes: string): boolean {
  if (job.priority === "high") return true;
  if (lifetimeValue >= 3000) return true;
  if (/rental|builder|commercial|property/i.test(notes)) return true;
  return false;
}

export function CommercialWatchlist({ query }: { query: string }) {
  const { state } = useStore();

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.jobs
      .filter((job) => job.status !== "canceled" && job.status !== "completed")
      .map((job) => {
        const customer = state.customers.find((c) => c.id === job.customer_id);
        const tech = state.technicians.find((t) => t.id === job.technician_id);
        const opps = state.opportunities.filter((o) => o.job_id === job.id && o.status === "new");
        const nte = opps.reduce((sum, o) => sum + o.estimated_value, 0) || job.priority === "high" ? 4000 : 1200;
        return {
          job,
          customer,
          tech,
          nte,
          commercial: isCommercialWatch(job, customer?.lifetime_value ?? 0, customer?.notes ?? ""),
        };
      })
      .filter((row) => row.commercial)
      .filter((row) => {
        if (!q) return true;
        return (
          row.customer?.name.toLowerCase().includes(q) ||
          row.job.job_type.toLowerCase().includes(q) ||
          row.job.address.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const pri = (j: Job) => (j.priority === "high" ? 0 : 1);
        return pri(a.job) - pri(b.job) || b.job.scheduled_start.localeCompare(a.job.scheduled_start);
      })
      .slice(0, 6);
  }, [state, query]);

  return (
    <Card className="overflow-hidden">
      <PanelHeader
        title={
          <div>
            <SectionLabel>Commercial watchlist</SectionLabel>
            <p className="mt-1 text-section-title">Priority accounts & high-value dispatch</p>
          </div>
        }
        action={<span className="text-xs font-medium text-muted">{items.length} active</span>}
        className="border-b border-line/60"
      />
      {items.length === 0 ? (
        <div className="p-5">
          <EmptyState title="Watchlist clear" detail="High-value and commercial jobs appear here when dispatched." />
        </div>
      ) : (
        <div className="grid gap-3 p-5 sm:grid-cols-2">
          {items.map(({ job, customer, tech, nte }) => {
            const trade = TRADE_TAG[job.trade] ?? TRADE_TAG.hvac;
            const status = STATUS_META[job.status];
            return (
              <Link
                key={job.id}
                href={`/dashboard/jobs/${job.id}`}
                className="group flex flex-col rounded-2xl border border-line/80 bg-raised/50 p-4 transition-all hover:border-ember/25 hover:bg-surface hover:shadow-card"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display text-base font-bold tracking-tight text-text group-hover:text-ember">
                    {customer?.name ?? "Customer"}
                  </p>
                  <Badge tone={status.tone}>{status.label}</Badge>
                </div>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{job.job_summary}</p>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-faint">
                  <span aria-hidden>📍</span>
                  <span className="line-clamp-1">{job.address}</span>
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${trade.className}`}>
                    {trade.label}
                  </span>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-muted border border-line">
                    {job.service_titan_job_id.replace("ST-J-", "CT")}
                  </span>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-muted border border-line">
                    NTE {formatCurrency(nte)}
                  </span>
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-line/60 pt-3 text-xs text-muted">
                  <span>{tech?.name ?? "Unassigned"}</span>
                  <span>{formatRelative(job.scheduled_start)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </Card>
  );
}

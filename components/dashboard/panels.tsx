"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { PipelineStatus } from "@/types";
import { useStore } from "@/lib/store";
import { formatClock, formatCurrency, formatRelative } from "@/lib/format";
import { Badge, Card, EmptyState, PanelHeader, SectionLabel, StatusDot, type Tone } from "@/components/ui";

const PIPELINE_META: Record<PipelineStatus, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "neutral" },
  processing: { label: "Processing", tone: "info" },
  completed: { label: "Ready", tone: "verify" },
  failed: { label: "Failed", tone: "record" },
};

// ---------------------------------------------------------------------------
// Active calls
// ---------------------------------------------------------------------------

export function ActiveCallsPanel() {
  const { state } = useStore();
  const active = state.callSessions
    .filter((c) => c.status === "recording" || c.status === "paused" || c.status === "processing")
    .sort((a, b) => b.started_at.localeCompare(a.started_at));

  return (
    <Card className="overflow-hidden">
      <PanelHeader
        title={<SectionLabel>Active recordings</SectionLabel>}
        action={active.length > 0 ? <StatusDot tone="record" pulse /> : null}
        className="border-b border-line/60"
      />
      <div className="space-y-3 p-5">
        {active.length === 0 && (
          <EmptyState
            title="No active ride-alongs"
            detail="When a technician starts recording on site, the session appears here live."
          />
        )}
        {active.map((call) => {
          const tech = state.technicians.find((t) => t.id === call.technician_id);
          const job = state.jobs.find((j) => j.id === call.job_id);
          const recBadge: { label: string; tone: Tone } =
            call.status === "recording"
              ? { label: "Recording", tone: "record" }
              : call.status === "paused"
                ? { label: "Paused", tone: "warn" }
                : { label: "Processing", tone: "info" };
          return (
            <div key={call.id} className="rounded-2xl border border-line/80 bg-raised/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[13px] font-semibold">{tech?.name ?? "Technician"}</p>
                <Badge tone={recBadge.tone}>{recBadge.label}</Badge>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-faint">
                {job?.job_type} · started {formatRelative(call.started_at)}
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
                <PipelineCell label="Transcript" status={call.transcript_status} />
                <PipelineCell label="AI analysis" status={call.ai_status} />
              </div>
              <Link
                href={`/dashboard/calls/${call.id}`}
                className="mt-2.5 block rounded-lg border border-line-strong bg-overlay px-3 py-1.5 text-center text-xs font-semibold transition-colors hover:border-faint"
              >
                Open Ride Along
              </Link>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function PipelineCell({ label, status }: { label: string; status: PipelineStatus }) {
  const meta = PIPELINE_META[status];
  return (
    <div className="flex items-center justify-between rounded-lg bg-bg px-2.5 py-1.5">
      <span className="text-faint">{label}</span>
      <span className="flex items-center gap-1.5">
        <StatusDot tone={meta.tone} pulse={status === "processing"} />
        <span className="font-medium">{meta.label}</span>
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Opportunity feed
// ---------------------------------------------------------------------------

const OPP_STATUS_META: Record<string, { label: string; tone: Tone }> = {
  new: { label: "New", tone: "ember" },
  reviewed: { label: "Reviewed", tone: "info" },
  dismissed: { label: "Dismissed", tone: "neutral" },
  converted: { label: "Converted", tone: "verify" },
};

export function OpportunityFeed({ query }: { query: string }) {
  const { state } = useStore();

  const opps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.opportunities
      .filter((o) => !q || o.title.toLowerCase().includes(q) || o.description.toLowerCase().includes(q))
      .sort((a, b) => (a.status === "new" ? -1 : 1) - (b.status === "new" ? -1 : 1) || b.confidence - a.confidence)
      .slice(0, 6);
  }, [state.opportunities, query]);

  return (
    <Card className="overflow-hidden">
      <PanelHeader
        title={<SectionLabel>Opportunity feed</SectionLabel>}
        action={
          <span className="text-xs font-medium text-muted">
            {state.opportunities.filter((o) => o.status === "new").length} new
          </span>
        }
        className="border-b border-line/60"
      />
      <div className="space-y-3 p-5">
        {opps.length === 0 && (
          <EmptyState title="No opportunities yet" detail="Opportunities detected in ride-along calls land here." />
        )}
        {opps.map((o) => {
          const meta = OPP_STATUS_META[o.status];
          return (
            <Link
              key={o.id}
              href={`/dashboard/calls/${o.call_session_id}?t=${o.timestamp_seconds}`}
              className="block rounded-2xl border border-line/80 bg-raised/50 p-4 transition-all hover:border-ember/30 hover:bg-surface hover:shadow-card"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-semibold leading-snug">{o.title}</p>
                <Badge tone={meta.tone}>{meta.label}</Badge>
              </div>
              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted">{o.description}</p>
              <div className="mt-2 flex items-center gap-3 text-[10px] text-faint">
                <span className="font-mono">@ {formatClock(o.timestamp_seconds)}</span>
                <span>{Math.round(o.confidence * 100)}% confidence</span>
                {o.estimated_value > 0 && (
                  <span className="ml-auto font-mono font-semibold text-ember">
                    {formatCurrency(o.estimated_value)}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Recent calls
// ---------------------------------------------------------------------------

export function RecentCalls({ query }: { query: string }) {
  const { state } = useStore();

  const calls = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.callSessions
      .filter((c) => c.status === "completed" || c.status === "failed")
      .map((c) => ({
        call: c,
        tech: state.technicians.find((t) => t.id === c.technician_id),
        job: state.jobs.find((j) => j.id === c.job_id),
      }))
      .filter(({ tech, job }) => {
        if (!q) return true;
        return (
          (tech?.name.toLowerCase().includes(q) ?? false) ||
          (job?.job_type.toLowerCase().includes(q) ?? false) ||
          (job?.address.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.call.started_at.localeCompare(a.call.started_at))
      .slice(0, 8);
  }, [state, query]);

  return (
    <Card className="overflow-hidden">
      <PanelHeader
        title={<SectionLabel>Recent activity</SectionLabel>}
        action={<span className="text-xs font-medium text-muted">{calls.length} shown</span>}
        className="border-b border-line/60"
      />
      {calls.length === 0 ? (
        <div className="p-4">
          <EmptyState title="No completed calls" detail="Finished ride-along sessions appear here for review." />
        </div>
      ) : (
        <ul className="divide-y divide-line/60">
          {calls.map(({ call, tech, job }) => (
            <li key={call.id}>
              <Link
                href={`/dashboard/calls/${call.id}`}
                className="group flex items-center gap-3 px-5 py-4 transition-colors hover:bg-raised/80"
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    call.needs_review ? "bg-warn-soft text-warn" : "bg-verify-soft text-verify"
                  }`}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">
                    {job?.job_type ?? "Job"} · {tech?.name ?? "Technician"}
                  </p>
                  <p className="text-[11px] text-faint">
                    {formatRelative(call.started_at)} · {formatClock(call.duration_seconds)} ·{" "}
                    {call.source === "ride_along_recording"
                      ? "Ride-along"
                      : call.source === "controlled_call_bridge"
                        ? "Call bridge"
                        : "Upload"}
                  </p>
                </div>
                {call.needs_review ? (
                  <Badge tone="warn">Needs review</Badge>
                ) : (
                  <Badge tone="verify">Reviewed</Badge>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Compliance flags
// ---------------------------------------------------------------------------

export function ComplianceFlags() {
  const { state } = useStore();

  const flags = useMemo(() => {
    const items: { id: string; title: string; detail: string; href: string }[] = [];
    for (const s of state.onSiteSessions) {
      if (s.verification_signals.manual_override) {
        const tech = state.technicians.find((t) => t.id === s.technician_id);
        items.push({
          id: s.id,
          title: `Manual override — ${tech?.name ?? "Technician"}`,
          detail: s.verification_signals.override_reason ?? "No reason recorded",
          href: `/dashboard/jobs/${s.job_id}`,
        });
      }
      if (s.status === "flagged") {
        // flagged sessions without override signal would already be covered above
      }
    }
    for (const c of state.callSessions) {
      if (c.status === "completed" && c.simulated && !c.recording_url) {
        const tech = state.technicians.find((t) => t.id === c.technician_id);
        items.push({
          id: c.id,
          title: `Simulated capture — ${tech?.name ?? "Technician"}`,
          detail: "Session completed without real audio (demo/fallback mode).",
          href: `/dashboard/calls/${c.id}`,
        });
      }
    }
    return items.slice(0, 5);
  }, [state]);

  return (
    <Card className="overflow-hidden">
      <PanelHeader
        title={<SectionLabel>Compliance</SectionLabel>}
        action={<span className="text-xs font-medium text-muted">{flags.length}</span>}
        className="border-b border-line/60"
      />
      <div className="space-y-2.5 p-5">
        {flags.length === 0 && (
          <EmptyState title="All clear" detail="No overrides or capture anomalies flagged." />
        )}
        {flags.map((f) => (
          <Link
            key={f.id}
            href={f.href}
            className="block rounded-xl border border-warn/25 bg-warn-soft px-3 py-2.5 transition-colors hover:border-warn/50"
          >
            <p className="text-xs font-semibold text-warn">{f.title}</p>
            <p className="mt-0.5 line-clamp-2 text-[11px] text-muted">{f.detail}</p>
          </Link>
        ))}
      </div>
    </Card>
  );
}

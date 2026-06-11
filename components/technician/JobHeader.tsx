"use client";

import type { Job, OnSiteSession } from "@/types";
import { useCustomer } from "@/lib/store";
import { Badge, Card, type Tone } from "@/components/ui";
import { formatTime } from "@/lib/format";

const SESSION_BADGE: Record<OnSiteSession["status"], { label: string; tone: Tone }> = {
  pending: { label: "Arrival pending", tone: "neutral" },
  verified_on_site: { label: "Verified on site", tone: "verify" },
  active_recording: { label: "Recording", tone: "record" },
  completed: { label: "Session complete", tone: "verify" },
  flagged: { label: "On site · manual override", tone: "warn" },
};

export function JobHeader({ job, session }: { job: Job; session: OnSiteSession | null }) {
  const customer = useCustomer(job.customer_id);
  const badge = session ? SESSION_BADGE[session.status] : null;

  return (
    <Card className="p-4 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] text-faint">{job.service_titan_job_id}</p>
          <h2 className="mt-0.5 font-display text-lg font-bold leading-snug">{job.job_type}</h2>
        </div>
        {badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
      </div>

      <p className="mt-2 text-[13px] leading-relaxed text-muted">{job.job_summary}</p>

      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-xs">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Customer</p>
          <p className="mt-0.5 font-medium">{customer?.name ?? "—"}</p>
          <p className="text-muted">{customer?.phone ?? ""}</p>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Window</p>
          <p className="mt-0.5 font-medium">
            {formatTime(job.scheduled_start)} – {formatTime(job.scheduled_end)}
          </p>
          <p className="text-muted">
            {customer?.member_status === "member" ? "Member" : "Non-member"}
          </p>
        </div>
      </div>
    </Card>
  );
}

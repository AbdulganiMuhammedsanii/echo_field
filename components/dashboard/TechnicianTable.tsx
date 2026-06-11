"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { OnSiteSessionStatus } from "@/types";
import { useStore } from "@/lib/store";
import { formatRelative } from "@/lib/format";
import { Avatar, Badge, Card, EmptyState, PanelHeader, SectionLabel, StatusDot, type Tone } from "@/components/ui";

const STATUS_META: Record<OnSiteSessionStatus | "idle", { label: string; tone: Tone }> = {
  idle: { label: "Idle", tone: "neutral" },
  pending: { label: "En route", tone: "info" },
  verified_on_site: { label: "On site", tone: "verify" },
  active_recording: { label: "Recording", tone: "record" },
  completed: { label: "Wrapped", tone: "neutral" },
  flagged: { label: "On site · override", tone: "warn" },
};

export function TechnicianTable({ query }: { query: string }) {
  const { state } = useStore();

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.technicians
      .map((tech) => {
        const sessions = state.onSiteSessions
          .filter((s) => s.technician_id === tech.id)
          .sort((a, b) => (b.arrived_at ?? "").localeCompare(a.arrived_at ?? ""));
        const activeSession = sessions.find((s) =>
          ["verified_on_site", "active_recording", "flagged"].includes(s.status),
        );
        const currentJob =
          state.jobs.find((j) => j.id === activeSession?.job_id) ??
          state.jobs.find((j) => j.technician_id === tech.id && j.status === "in_progress") ??
          state.jobs.find((j) => j.technician_id === tech.id && j.status === "dispatched") ??
          null;
        const recording = state.callSessions.some(
          (c) => c.technician_id === tech.id && (c.status === "recording" || c.status === "paused"),
        );
        const jobIds = new Set(state.jobs.filter((j) => j.technician_id === tech.id).map((j) => j.id));
        const oppCount = state.opportunities.filter((o) => jobIds.has(o.job_id)).length;
        const status: OnSiteSessionStatus | "idle" = activeSession?.status ?? "idle";
        const customer = currentJob
          ? state.customers.find((c) => c.id === currentJob.customer_id)?.name ?? ""
          : "";

        return { tech, currentJob, customer, status, recording, oppCount };
      })
      .filter((row) => {
        if (!q) return true;
        return (
          row.tech.name.toLowerCase().includes(q) ||
          (row.currentJob?.job_type.toLowerCase().includes(q) ?? false) ||
          (row.currentJob?.address.toLowerCase().includes(q) ?? false) ||
          row.customer.toLowerCase().includes(q)
        );
      });
  }, [state, query]);

  return (
    <Card className="overflow-hidden">
      <PanelHeader
        title={
          <div>
            <SectionLabel>Field team</SectionLabel>
            <p className="mt-1 text-section-title">Live technician status</p>
          </div>
        }
        action={<span className="text-xs font-medium text-muted">{rows.length} technicians</span>}
        className="border-b border-line/60"
      />

      {rows.length === 0 ? (
        <div className="p-5">
          <EmptyState title="No technicians match" detail="Try a different search term." />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="table-modern w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs font-medium text-muted">
                <th className="px-5 py-3.5 font-medium">Technician</th>
                <th className="px-5 py-3.5 font-medium">Current job</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 font-medium">Last GPS</th>
                <th className="px-5 py-3.5 font-medium">Rec</th>
                <th className="px-5 py-3.5 text-right font-medium">Opps</th>
                <th className="w-24 px-5 py-3.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ tech, currentJob, customer, status, recording, oppCount }) => {
                const meta = STATUS_META[status];
                return (
                  <tr key={tech.id} className="group border-b border-line/50 last:border-0">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar initials={tech.avatar_initials} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-text">{tech.name}</p>
                          <p className="text-xs text-muted">
                            {tech.truck_number} · {tech.trade}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {currentJob ? (
                        <Link href={`/dashboard/jobs/${currentJob.id}`} className="group/link block min-w-0">
                          <p className="truncate text-sm font-medium text-text group-hover/link:text-ember">
                            {currentJob.job_type}
                          </p>
                          <p className="truncate text-xs text-muted">{customer}</p>
                        </Link>
                      ) : (
                        <span className="text-sm text-faint">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm text-muted">
                        {tech.last_gps ? formatRelative(tech.last_gps.captured_at) : "No fix"}
                      </span>
                      {tech.last_gps?.source === "simulated" && (
                        <span className="ml-1 text-xs text-faint">(sim)</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {recording ? (
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-record">
                          <StatusDot tone="record" pulse /> Live
                        </span>
                      ) : (
                        <span className="text-sm text-faint">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <span className={`font-mono text-sm font-semibold ${oppCount > 0 ? "text-ember" : "text-faint"}`}>
                        {oppCount}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right opacity-0 transition-opacity group-hover:opacity-100">
                      {currentJob && (
                        <Link
                          href={`/dashboard/jobs/${currentJob.id}`}
                          className="text-xs font-semibold text-ember hover:underline"
                        >
                          Open →
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

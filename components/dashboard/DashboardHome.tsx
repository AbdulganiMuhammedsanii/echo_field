"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { formatCurrency } from "@/lib/format";
import { Input, PageHeader, Skeleton, StatCard } from "@/components/ui";
import { TechnicianTable } from "./TechnicianTable";
import { ActiveCallsPanel, ComplianceFlags, OpportunityFeed, RecentCalls } from "./panels";
import { CommercialWatchlist } from "./CommercialWatchlist";
import { AiInsightsPanel } from "./AiInsightsPanel";

export function DashboardHome() {
  const { state, hydrated } = useStore();
  const [query, setQuery] = useState("");

  const stats = useMemo(() => {
    const onSiteStatuses = new Set(["verified_on_site", "active_recording", "flagged"]);
    const techsOnSite = new Set(
      state.onSiteSessions.filter((s) => onSiteStatuses.has(s.status)).map((s) => s.technician_id),
    ).size;
    const activeRideAlongs = state.callSessions.filter(
      (c) => c.status === "recording" || c.status === "paused",
    ).length;
    const newOpportunities = state.opportunities.filter((o) => o.status === "new");
    const recoveredRevenue = newOpportunities.reduce((s, o) => s + o.estimated_value, 0);
    const needsReview = state.callSessions.filter((c) => c.status === "completed" && c.needs_review).length;
    const completedToday = state.jobs.filter((j) => j.status === "completed").length;
    return { techsOnSite, activeRideAlongs, newOpportunities: newOpportunities.length, recoveredRevenue, needsReview, completedToday };
  }, [state]);

  if (!hydrated) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 max-w-lg" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      <PageHeader
        overline="Mission control"
        title="Operations"
        description="Live field activity, commercial watchlist, and AI intelligence for Demo Service Company."
        action={
          <div className="relative w-full max-w-sm">
            <svg
              width="16"
              height="16"
              viewBox="0 0 14 14"
              fill="none"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint"
            >
              <circle cx="6" cy="6" r="4.4" stroke="currentColor" strokeWidth="1.4" />
              <path d="M9.5 9.5L13 13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search technicians, jobs, customers…"
              className="pl-10"
            />
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="On site now" value={stats.techsOnSite} tone="verify" pulse={stats.techsOnSite > 0} hint="GPS-verified" />
        <StatCard label="Active ride-alongs" value={stats.activeRideAlongs} tone="record" pulse={stats.activeRideAlongs > 0} hint="Recording live" />
        <StatCard label="AI opportunities" value={stats.newOpportunities} tone="ember" hint="Awaiting review" />
        <StatCard label="Revenue impact" value={formatCurrency(stats.recoveredRevenue)} tone="info" hint="New pipeline value" />
      </div>

      <CommercialWatchlist query={query} />

      <div className="grid gap-6 xl:grid-cols-[1.65fr_1fr]">
        <div className="min-w-0 space-y-6">
          <TechnicianTable query={query} />
          <RecentCalls query={query} />
        </div>
        <div className="min-w-0 space-y-6">
          <ActiveCallsPanel />
          <AiInsightsPanel />
          <OpportunityFeed query={query} />
          <ComplianceFlags />
        </div>
      </div>
    </div>
  );
}

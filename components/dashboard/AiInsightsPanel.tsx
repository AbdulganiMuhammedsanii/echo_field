"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { formatCurrency } from "@/lib/format";
import { AiInsight, Card, EmptyState, PanelHeader, SectionLabel } from "@/components/ui";

export function AiInsightsPanel() {
  const { state } = useStore();

  const insights = useMemo(() => {
    const newOpps = state.opportunities.filter((o) => o.status === "new");
    const recovered = newOpps.reduce((s, o) => s + o.estimated_value, 0);
    const needsReview = state.callSessions.filter((c) => c.needs_review && c.status === "completed").length;
    const topOpp = [...newOpps].sort((a, b) => b.estimated_value - a.estimated_value)[0];
    return { recovered, needsReview, topOpp, newCount: newOpps.length };
  }, [state]);

  return (
    <Card className="overflow-hidden">
      <PanelHeader
        title={
          <div>
            <SectionLabel>AI insights</SectionLabel>
            <p className="mt-1 text-section-title">Revenue & review intelligence</p>
          </div>
        }
        className="border-b border-line/60"
      />
      <div className="space-y-3 p-5">
        {insights.newCount === 0 && insights.needsReview === 0 ? (
          <EmptyState title="No new insights" detail="AI-detected opportunities and review items surface here." />
        ) : (
          <>
            <AiInsight title="Recovered revenue pipeline">
              <span className="font-display text-2xl font-bold text-ember">{formatCurrency(insights.recovered)}</span>
              <span className="text-muted"> across {insights.newCount} new opportunities awaiting CSR action.</span>
            </AiInsight>
            {insights.topOpp && (
              <AiInsight title="Top opportunity">
                <Link
                  href={`/dashboard/calls/${insights.topOpp.call_session_id}?t=${insights.topOpp.timestamp_seconds}`}
                  className="font-semibold text-text hover:text-ember"
                >
                  {insights.topOpp.title}
                </Link>
                <p className="mt-1">{insights.topOpp.description}</p>
                <p className="mt-2 text-xs font-medium text-ember">{formatCurrency(insights.topOpp.estimated_value)} estimated</p>
              </AiInsight>
            )}
            {insights.needsReview > 0 && (
              <AiInsight title="Review queue">
                {insights.needsReview} completed ride-along{insights.needsReview === 1 ? "" : "s"} need manager review before
                closing the loop with dispatch.
              </AiInsight>
            )}
          </>
        )}
      </div>
    </Card>
  );
}

"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import type { FindingCategory, OpportunityStatus } from "@/types";
import { useCallIntelligence, useStore } from "@/lib/store";
import { formatClock, formatCurrency, formatDateTime, formatRelative } from "@/lib/format";
import { useToast } from "@/components/Toast";
import { AiInsight, Badge, Button, Card, EmptyState, PageHeader, SectionLabel, type Tone } from "@/components/ui";
import { usePlayer } from "./usePlayer";
import { AudioPlayer } from "./AudioPlayer";
import { Transcript } from "./Transcript";
import { CHAPTER_TONES, FINDING_META } from "./chapterMeta";
import { useTwilioReviewSync } from "./useTwilioReviewSync";

const FINDING_ORDER: FindingCategory[] = [
  "relevant_moment",
  "part_mentioned",
  "pricing_discussion",
  "follow_up_needed",
  "customer_concern",
  "compliance",
];

export function CallReview({ callSessionId }: { callSessionId: string }) {
  const { state, hydrated, dispatch, logAudit } = useStore();
  const { toast } = useToast();
  const searchParams = useSearchParams();

  const call = state.callSessions.find((c) => c.id === callSessionId) ?? null;
  const job = state.jobs.find((j) => j.id === call?.job_id) ?? null;
  const customer = state.customers.find((c) => c.id === job?.customer_id) ?? null;
  const technician = state.technicians.find((t) => t.id === call?.technician_id) ?? null;
  const { segments, chapters, findings, opportunities } = useCallIntelligence(callSessionId);

  const player = usePlayer(call);
  const twilioSync = useTwilioReviewSync(call);

  // Deep-link seek (?t=seconds) + transcript_viewed audit, once per visit.
  const initialized = useRef(false);
  useEffect(() => {
    if (!hydrated || !call || initialized.current) return;
    initialized.current = true;
    const t = Number(searchParams.get("t"));
    if (Number.isFinite(t) && t > 0) player.seek(t);
    logAudit("transcript_viewed", `Ride-along transcript opened (${call.id}).`, {
      job_id: call.job_id,
      call_session_id: call.id,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, call]);

  const groupedFindings = useMemo(() => {
    const groups = new Map<FindingCategory, typeof findings>();
    for (const f of findings) {
      const list = groups.get(f.category) ?? [];
      list.push(f);
      groups.set(f.category, list);
    }
    return FINDING_ORDER.filter((c) => groups.has(c)).map((c) => ({
      category: c,
      items: groups.get(c)!,
    }));
  }, [findings]);

  if (!hydrated) return null;

  if (!call) {
    return (
      <div className="mx-auto max-w-md pt-16">
        <EmptyState
          title="Call session not found"
          detail="This ride-along may have been removed when demo data was reset."
          action={
            <Link href="/dashboard">
              <Button variant="secondary" size="sm">Back to operations</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const setOpportunityStatus = (oppId: string, status: OpportunityStatus, title: string) => {
    dispatch({ type: "SET_OPPORTUNITY_STATUS", opportunityId: oppId, status });
    logAudit("opportunity_reviewed", `Opportunity "${title}" marked ${status}.`, {
      job_id: call.job_id,
      call_session_id: call.id,
    });
    toast("success", `Opportunity ${status}`, title);
  };

  const markReviewed = () => {
    dispatch({ type: "MARK_CALL_REVIEWED", callSessionId: call.id });
    toast("success", "Call marked as reviewed");
  };

  const aiSummary =
    chapters[0]?.summary ??
    (segments.length > 0 ? segments.slice(0, 3).map((s) => s.text).join(" ") : null);

  return (
    <div className="space-y-6">
      <PageHeader
        overline="Ride-along review"
        title={`${job?.job_type ?? "Service call"} · ${customer?.name ?? "Customer"}`}
        description={`${formatDateTime(call.started_at)} · ${formatClock(call.duration_seconds)} · ${technician?.name ?? "Technician"}`}
        action={
          call.needs_review ? (
            <Button variant="primary" size="md" onClick={markReviewed}>
              Mark reviewed
            </Button>
          ) : (
            <Badge tone="verify">Reviewed {call.reviewed_at ? formatRelative(call.reviewed_at) : ""}</Badge>
          )
        }
      />

      <div className="flex flex-wrap gap-2">
        <Badge tone="neutral">
          {call.source === "twilio_phone_ride_along"
            ? "Phone ride-along"
            : call.source === "ride_along_recording"
              ? "App recording"
              : call.source === "controlled_call_bridge"
                ? "Call bridge"
                : "Upload"}
        </Badge>
        <Badge tone={call.recording_url ? "verify" : "info"}>
          {call.recording_url ? "Audio captured" : "Simulated"}
        </Badge>
        <Link href="/dashboard" className="text-xs font-medium text-muted hover:text-ember">
          ← Back to operations
        </Link>
      </div>

      {aiSummary && (
        <AiInsight title="AI summary">
          {aiSummary}
        </AiInsight>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_400px]">
        {/* Left: player + transcript */}
        <div className="min-w-0 space-y-4">
          <AudioPlayer call={call} player={player} chapters={chapters} />
          {twilioSync.needsTranscript && segments.length === 0 && (
            <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-semibold">
                  {twilioSync.processing ? "Generating transcript…" : "Transcript not loaded yet"}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Whisper transcribes your phone recording on the server, then AI extracts chapters.
                </p>
              </div>
              {!twilioSync.processing && (
                <Button variant="secondary" size="sm" onClick={() => void twilioSync.requestTranscript()}>
                  Generate transcript
                </Button>
              )}
            </Card>
          )}
          <Transcript segments={segments} findings={findings} player={player} />
        </div>

        {/* Right rail */}
        <div className="min-w-0 space-y-4">
          {/* AI chapters */}
          <Card className="overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <SectionLabel>AI chapters</SectionLabel>
            </div>
            <div className="p-2">
              {chapters.length === 0 && (
                <div className="p-2">
                  <EmptyState title="No chapters yet" detail="Chapters appear after AI analysis completes." />
                </div>
              )}
              {chapters.map((c) => {
                const meta = CHAPTER_TONES[c.type];
                const active =
                  player.currentTime >= c.timestamp_seconds &&
                  (chapters.find((n) => n.timestamp_seconds > c.timestamp_seconds)?.timestamp_seconds ?? Infinity) >
                    player.currentTime;
                return (
                  <button
                    key={c.id}
                    onClick={() => player.seek(c.timestamp_seconds)}
                    className={`block w-full rounded-xl px-3 py-2.5 text-left transition-colors ${
                      active ? "bg-raised ring-1 ring-line-strong" : "hover:bg-raised/60"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                      <span className="font-mono text-[11px] tabular-nums text-faint">
                        {formatClock(c.timestamp_seconds)}
                      </span>
                      <span className="truncate text-[13px] font-semibold">{c.title}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 pl-[26px] text-[11px] leading-relaxed text-muted">
                      {c.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Opportunities */}
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <SectionLabel>Opportunities</SectionLabel>
              <span className="text-[11px] text-faint">{opportunities.length}</span>
            </div>
            <div className="space-y-2.5 p-4">
              {opportunities.length === 0 && (
                <EmptyState title="No opportunities" detail="AI-detected opportunities land here." />
              )}
              {opportunities.map((o) => (
                <div key={o.id} className="rounded-xl border border-ember/20 bg-ember-soft p-3">
                  <button onClick={() => player.seek(o.timestamp_seconds)} className="block w-full text-left">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[13px] font-semibold leading-snug">{o.title}</p>
                      {o.estimated_value > 0 && (
                        <span className="shrink-0 font-mono text-xs font-semibold text-ember">
                          {formatCurrency(o.estimated_value)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted">{o.description}</p>
                    <p className="mt-1.5 font-mono text-[10px] text-faint">
                      @ {formatClock(o.timestamp_seconds)} · {Math.round(o.confidence * 100)}% confidence
                    </p>
                  </button>
                  <div className="mt-2.5 flex items-center gap-1.5 border-t border-ember/15 pt-2.5">
                    <OppStatusBadge status={o.status} />
                    <div className="ml-auto flex gap-1">
                      {o.status !== "converted" && (
                        <button
                          onClick={() => setOpportunityStatus(o.id, "converted", o.title)}
                          className="rounded-md px-2 py-1 text-[10px] font-semibold text-verify hover:bg-verify-soft"
                        >
                          Convert
                        </button>
                      )}
                      {o.status === "new" && (
                        <button
                          onClick={() => setOpportunityStatus(o.id, "reviewed", o.title)}
                          className="rounded-md px-2 py-1 text-[10px] font-semibold text-info hover:bg-info-soft"
                        >
                          Reviewed
                        </button>
                      )}
                      {o.status !== "dismissed" && (
                        <button
                          onClick={() => setOpportunityStatus(o.id, "dismissed", o.title)}
                          className="rounded-md px-2 py-1 text-[10px] font-semibold text-faint hover:bg-raised"
                        >
                          Dismiss
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* AI findings grouped */}
          <Card className="overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <SectionLabel>Detected moments</SectionLabel>
            </div>
            <div className="space-y-4 p-4">
              {groupedFindings.length === 0 && (
                <EmptyState title="No findings" detail="Detected call moments appear after analysis." />
              )}
              {groupedFindings.map(({ category, items }) => (
                <div key={category}>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-faint">
                    {FINDING_META[category].label}
                  </p>
                  <div className="mt-1.5 space-y-1">
                    {items.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => player.seek(f.timestamp_seconds)}
                        className="flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-raised/60"
                      >
                        <span className="mt-0.5 font-mono text-[10px] tabular-nums text-faint">
                          {formatClock(f.timestamp_seconds)}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold">{f.label}</span>
                          <span className="block text-[11px] leading-snug text-muted">{f.detail}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Technician notes */}
          {call.notes.length > 0 && (
            <Card className="overflow-hidden">
              <div className="border-b border-line px-4 py-3">
                <SectionLabel>Technician notes</SectionLabel>
              </div>
              <ul className="space-y-1.5 p-4">
                {call.notes.map((n) => (
                  <li key={n.id}>
                    <button
                      onClick={() => player.seek(n.timestamp_seconds)}
                      className="flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-raised/60"
                    >
                      <span className="font-mono text-[10px] text-ember">{formatClock(n.timestamp_seconds)}</span>
                      <span className="text-muted">{n.text}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* ServiceTitan job panel */}
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <SectionLabel>ServiceTitan job</SectionLabel>
              <Badge tone="info">Demo sync</Badge>
            </div>
            {job ? (
              <div className="space-y-2.5 p-4 text-xs">
                <InfoRow label="Job #" value={job.service_titan_job_id} mono />
                <InfoRow label="Type" value={job.job_type} />
                <InfoRow label="Status" value={job.status.replace("_", " ")} />
                <InfoRow label="Address" value={job.address} />
                <InfoRow label="Customer" value={customer?.name ?? "—"} />
                <InfoRow label="Phone" value={customer?.phone ?? "—"} mono />
                <InfoRow
                  label="Membership"
                  value={customer?.member_status === "member" ? "Member" : "Non-member"}
                />
                <InfoRow
                  label="Lifetime value"
                  value={customer ? formatCurrency(customer.lifetime_value) : "—"}
                  mono
                />
                <Link href={`/dashboard/jobs/${job.id}`} className="block pt-1">
                  <Button variant="secondary" size="sm" className="w-full">
                    Open job detail →
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="p-4">
                <EmptyState title="No job linked" />
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0 text-faint">{label}</span>
      <span className={`text-right font-medium ${mono ? "font-mono text-[11px]" : ""}`}>{value}</span>
    </div>
  );
}

function OppStatusBadge({ status }: { status: OpportunityStatus }) {
  const meta: Record<OpportunityStatus, { label: string; tone: Tone }> = {
    new: { label: "New", tone: "ember" },
    reviewed: { label: "Reviewed", tone: "info" },
    dismissed: { label: "Dismissed", tone: "neutral" },
    converted: { label: "Converted", tone: "verify" },
  };
  return <Badge tone={meta[status].tone}>{meta[status].label}</Badge>;
}

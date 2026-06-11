"use client";

import Link from "next/link";
import type { CallSession, Job } from "@/types";
import { useCallIntelligence } from "@/lib/store";
import { formatClock, formatCurrency } from "@/lib/format";
import { Badge, Button, Card, SectionLabel } from "@/components/ui";
import { CHAPTER_TONES } from "@/components/calls/chapterMeta";

export function ResultsPanel({
  job,
  call,
  onBackToJobs,
  onNewSession,
}: {
  job: Job;
  call: CallSession;
  onBackToJobs: () => void;
  onNewSession: () => void;
}) {
  const { segments, chapters, opportunities } = useCallIntelligence(call.id);

  return (
    <div className="space-y-4">
      {/* Summary */}
      <Card className="p-4 text-center animate-fade-up">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-verify-soft text-verify">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            <path d="M4 11.5L9 16.5L18 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h3 className="mt-3 font-display text-lg font-bold">Session complete</h3>
        <p className="mt-1 text-sm text-muted">
          {formatClock(call.duration_seconds)} ride-along ·{" "}
          {call.simulated && !call.recording_url ? "simulated capture" : "audio captured"}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <MiniStat value={segments.length} label="Transcript lines" />
          <MiniStat value={chapters.length} label="AI chapters" />
          <MiniStat value={opportunities.length} label="Opportunities" />
        </div>
      </Card>

      {/* Chapters */}
      <Card className="p-4 animate-fade-up" style={{ animationDelay: "60ms" }}>
        <div className="flex items-center justify-between">
          <SectionLabel>AI chapters</SectionLabel>
          <Badge tone="verify">Transcript generated</Badge>
        </div>
        <ul className="mt-3 space-y-2">
          {chapters.map((c) => (
            <li key={c.id} className="flex items-start gap-3 rounded-xl border border-line bg-raised px-3 py-2.5">
              <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${CHAPTER_TONES[c.type].dot}`} />
              <div className="min-w-0">
                <p className="text-[13px] font-semibold leading-snug">
                  <span className="mr-2 font-mono text-[11px] font-medium text-faint">
                    {formatClock(c.timestamp_seconds)}
                  </span>
                  {c.title}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      {/* Opportunities */}
      <Card className="p-4 animate-fade-up" style={{ animationDelay: "120ms" }}>
        <SectionLabel>Opportunities found</SectionLabel>
        <ul className="mt-3 space-y-2">
          {opportunities.map((o) => (
            <li key={o.id} className="rounded-xl border border-ember/20 bg-ember-soft px-3 py-2.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-semibold leading-snug">{o.title}</p>
                {o.estimated_value > 0 && (
                  <span className="shrink-0 font-mono text-xs font-semibold text-ember">
                    {formatCurrency(o.estimated_value)}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted">{o.description}</p>
            </li>
          ))}
        </ul>
      </Card>

      <div className="space-y-2 pb-4">
        <Link href={`/dashboard/calls/${call.id}`} className="block">
          <Button variant="primary" size="lg" className="w-full">
            Open full ride-along review →
          </Button>
        </Link>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" size="md" onClick={onBackToJobs}>
            Back to jobs
          </Button>
          <Button variant="ghost" size="md" onClick={onNewSession} className="border border-dashed border-line">
            New session
          </Button>
        </div>
      </div>
      <span className="sr-only">{job.id}</span>
    </div>
  );
}

function MiniStat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-xl border border-line bg-raised px-2 py-2.5">
      <p className="font-display text-xl font-bold tabular-nums">{value}</p>
      <p className="text-[10px] text-faint">{label}</p>
    </div>
  );
}

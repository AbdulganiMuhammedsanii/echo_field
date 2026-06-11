"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AIFinding, TranscriptSegment } from "@/types";
import { formatClock } from "@/lib/format";
import { Card, EmptyState, SectionLabel } from "@/components/ui";
import type { Player } from "./usePlayer";
import { FINDING_META } from "./chapterMeta";

export function Transcript({
  segments,
  findings,
  player,
}: {
  segments: TranscriptSegment[];
  findings: AIFinding[];
  player: Player;
}) {
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);

  const findingById = useMemo(() => new Map(findings.map((f) => [f.id, f])), [findings]);

  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () => (q ? segments.filter((s) => s.text.toLowerCase().includes(q)) : segments),
    [segments, q],
  );

  // Active segment = last segment at or before the playhead.
  const activeId = useMemo(() => {
    let active: string | null = null;
    for (const s of segments) {
      if (s.timestamp_seconds <= player.currentTime + 0.25) active = s.id;
      else break;
    }
    return active;
  }, [segments, player.currentTime]);

  // Scroll the active segment into view when the user jumps (not every tick).
  useEffect(() => {
    if (player.seekEpoch === 0) return;
    activeRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.seekEpoch]);

  return (
    <Card className="flex min-h-0 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <SectionLabel>Transcript timeline</SectionLabel>
        <div className="relative">
          <svg
            width="12"
            height="12"
            viewBox="0 0 14 14"
            fill="none"
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint"
          >
            <circle cx="6" cy="6" r="4.4" stroke="currentColor" strokeWidth="1.4" />
            <path d="M9.5 9.5L13 13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search transcript…"
            className="h-8 w-52 rounded-lg border border-line bg-bg pl-8 pr-2 text-xs outline-none placeholder:text-faint focus:border-line-strong"
          />
          {q && (
            <span className="absolute -bottom-4 right-0 text-[10px] text-faint">
              {visible.length} match{visible.length === 1 ? "" : "es"}
            </span>
          )}
        </div>
      </div>

      <div ref={listRef} className="max-h-[560px] min-h-[200px] overflow-y-auto px-2 py-2">
        {segments.length === 0 && (
          <div className="p-3">
            <EmptyState
              title="Transcript not ready"
              detail="The transcript appears here once processing finishes."
            />
          </div>
        )}
        {segments.length > 0 && visible.length === 0 && (
          <div className="p-3">
            <EmptyState title="No matches" detail={`Nothing in the transcript matches "${query}".`} />
          </div>
        )}

        {visible.map((seg) => {
          const isActive = seg.id === activeId;
          const segFindings = seg.finding_ids
            .map((id) => findingById.get(id))
            .filter((f): f is AIFinding => !!f);
          const highlighted = segFindings.length > 0;

          return (
            <button
              key={seg.id}
              ref={isActive ? activeRef : undefined}
              onClick={() => player.seek(seg.timestamp_seconds)}
              className={`block w-full rounded-xl px-3 py-2.5 text-left transition-colors ${
                isActive
                  ? "bg-ember-soft ring-1 ring-ember/30"
                  : highlighted
                    ? "bg-raised/70 hover:bg-raised"
                    : "hover:bg-raised/60"
              }`}
            >
              <div className="flex items-baseline gap-3">
                <span className="w-12 shrink-0 font-mono text-[11px] tabular-nums text-faint">
                  {formatClock(seg.timestamp_seconds)}
                </span>
                <span
                  className={`shrink-0 text-[10px] font-bold uppercase tracking-[0.1em] ${
                    seg.speaker === "technician" ? "text-info" : seg.speaker === "customer" ? "text-ember" : "text-faint"
                  }`}
                >
                  {seg.speaker === "technician" ? "Tech" : seg.speaker === "customer" ? "Customer" : "—"}
                </span>
              </div>
              <p className="mt-1 pl-[60px] text-[13px] leading-relaxed text-text/90">
                {q ? highlightMatch(seg.text, q) : seg.text}
              </p>
              {segFindings.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5 pl-[60px]">
                  {segFindings.map((f) => (
                    <span
                      key={f.id}
                      className="inline-flex items-center gap-1 rounded-md bg-bg px-1.5 py-0.5 text-[10px] font-semibold text-muted"
                    >
                      <span className="text-warn">✦</span>
                      {FINDING_META[f.category].label}: {f.label}
                    </span>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </Card>
  );
}

function highlightMatch(text: string, q: string): React.ReactNode {
  const lower = text.toLowerCase();
  const parts: React.ReactNode[] = [];
  let i = 0;
  let key = 0;
  while (i < text.length) {
    const idx = lower.indexOf(q, i);
    if (idx === -1) {
      parts.push(text.slice(i));
      break;
    }
    if (idx > i) parts.push(text.slice(i, idx));
    parts.push(<mark key={key++}>{text.slice(idx, idx + q.length)}</mark>);
    i = idx + q.length;
  }
  return parts;
}

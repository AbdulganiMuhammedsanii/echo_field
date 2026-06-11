"use client";

import type { AIChapter, CallSession } from "@/types";
import { formatClock } from "@/lib/format";
import { Badge, Card } from "@/components/ui";
import type { Player } from "./usePlayer";
import { CHAPTER_TONES } from "./chapterMeta";

export function AudioPlayer({
  call,
  player,
  chapters,
}: {
  call: CallSession;
  player: Player;
  chapters: AIChapter[];
}) {
  const progress = player.duration > 0 ? (player.currentTime / player.duration) * 100 : 0;

  return (
    <Card className="p-4">
      {player.audioUrl && (
        <audio
          ref={player.audioRef}
          src={player.audioUrl}
          preload="auto"
          playsInline
        />
      )}

      <div className="flex items-center gap-4">
        <button
          onClick={player.toggle}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ember text-white shadow-[0_2px_12px_rgba(61,111,217,0.35)] transition-all hover:bg-ember-bright active:scale-95"
          aria-label={player.playing ? "Pause" : "Play"}
        >
          {player.playing ? (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="3.5" y="2.5" width="3.4" height="11" rx="1.2" fill="currentColor" />
              <rect x="9.1" y="2.5" width="3.4" height="11" rx="1.2" fill="currentColor" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="ml-0.5">
              <path d="M4 2.5v11l9-5.5-9-5.5z" fill="currentColor" />
            </svg>
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-semibold tabular-nums">
              {formatClock(player.currentTime)}
              <span className="text-faint"> / {formatClock(player.duration)}</span>
            </span>
            <Badge tone={player.mode === "real" ? "verify" : "info"}>
              {player.mode === "real" ? "Captured audio" : "Simulated playback"}
            </Badge>
          </div>

          {/* Scrubber with chapter markers */}
          <div className="relative mt-2.5">
            <input
              type="range"
              min={0}
              max={Math.max(player.duration, 1)}
              step={0.5}
              value={player.currentTime}
              onChange={(e) => player.seek(Number(e.target.value))}
              className="scrubber relative z-10"
              style={{ "--progress": `${progress}%` } as React.CSSProperties}
              aria-label="Seek"
            />
            <div className="pointer-events-none absolute inset-x-0 top-1/2 z-0 h-0 -translate-y-1/2">
              {chapters.map((c) => (
                <span
                  key={c.id}
                  className={`absolute top-[-3px] h-1.5 w-1.5 -translate-x-1/2 rounded-full ${CHAPTER_TONES[c.type].dot} opacity-80`}
                  style={{ left: `${(c.timestamp_seconds / Math.max(player.duration, 1)) * 100}%` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {player.loadError && (
        <p className="mt-3 text-[11px] leading-relaxed text-warn">{player.loadError}</p>
      )}

      {player.mode === "virtual" && !player.loadError && (
        <p className="mt-3 text-[11px] leading-relaxed text-faint">
          {call.simulated
            ? "This session was captured in simulated mode — no audio bytes exist, but the timeline, transcript, and AI intelligence are fully navigable."
            : "Audio is unavailable on this device. Playback is simulated against the session timeline."}
        </p>
      )}
    </Card>
  );
}

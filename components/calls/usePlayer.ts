"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CallSession } from "@/types";
import { loadAudioBlob } from "@/lib/audioStore";
import { normalizeRecordingPlaybackUrl } from "@/lib/twilioRecordingUrl";

export interface Player {
  currentTime: number;
  duration: number;
  playing: boolean;
  /** "real" = actual captured audio; "virtual" = simulated playback clock. */
  mode: "real" | "virtual";
  loading: boolean;
  loadError: string | null;
  audioRef: React.RefObject<HTMLAudioElement | null>;
  audioUrl: string | null;
  toggle: () => void;
  seek: (seconds: number) => void;
  /** Bumped on every seek — lets the transcript auto-scroll only on jumps. */
  seekEpoch: number;
}

/**
 * Unified playback clock for the call review page.
 *
 * If the session has captured audio in IndexedDB, drives a real <audio>
 * element. Otherwise provides a "virtual player": a simulated clock over the
 * known duration, so chapters/opportunities/transcript stay fully navigable
 * even for simulated sessions.
 */
export function usePlayer(call: CallSession | null): Player {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [seekEpoch, setSeekEpoch] = useState(0);

  const duration = call?.duration_seconds ?? 0;
  const mode: "real" | "virtual" = audioUrl ? "real" : "virtual";

  // Load captured audio from IndexedDB if present.
  useEffect(() => {
    let revoke: string | null = null;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setAudioUrl(null);

    const raw = call?.recording_url;
    const url = raw ? normalizeRecordingPlaybackUrl(raw) : null;
    if (url && url.startsWith("idb:")) {
      loadAudioBlob(url.slice(4)).then((blob) => {
        if (cancelled) return;
        if (blob) {
          const objectUrl = URL.createObjectURL(blob);
          revoke = objectUrl;
          setAudioUrl(objectUrl);
        }
        setLoading(false);
      });
    } else if (url) {
      setAudioUrl(url);
      setLoading(false);
    } else {
      setLoading(false);
    }

    return () => {
      cancelled = true;
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [call?.recording_url]);

  // Virtual clock.
  useEffect(() => {
    if (mode !== "virtual" || !playing) return;
    const t = setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + 0.5 >= duration) {
          setPlaying(false);
          return duration;
        }
        return prev + 0.5;
      });
    }, 500);
    return () => clearInterval(t);
  }, [mode, playing, duration]);

  // Real audio element sync.
  useEffect(() => {
    const el = audioRef.current;
    if (!el || mode !== "real") return;
    const onTime = () => setCurrentTime(el.currentTime);
    const onEnded = () => setPlaying(false);
    const onError = () => {
      setPlaying(false);
      setLoadError("Could not load audio — check that the dev server is running.");
    };
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("ended", onEnded);
    el.addEventListener("error", onError);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("ended", onEnded);
      el.removeEventListener("error", onError);
    };
  }, [mode, audioUrl]);

  const toggle = useCallback(() => {
    if (mode === "real" && audioRef.current) {
      if (audioRef.current.paused) {
        void audioRef.current.play().catch(() => {
          setPlaying(false);
          setLoadError("Playback blocked — tap play again or check device volume.");
        });
        setPlaying(true);
      } else {
        audioRef.current.pause();
        setPlaying(false);
      }
    } else {
      setPlaying((p) => (currentTime >= duration && !p ? p : !p));
      if (currentTime >= duration) {
        setCurrentTime(0);
        setPlaying(true);
      }
    }
  }, [mode, currentTime, duration]);

  const seek = useCallback(
    (seconds: number) => {
      const clamped = Math.max(0, Math.min(seconds, duration));
      setCurrentTime(clamped);
      setSeekEpoch((e) => e + 1);
      if (mode === "real" && audioRef.current) {
        audioRef.current.currentTime = clamped;
      }
    },
    [mode, duration],
  );

  return {
    currentTime,
    duration,
    playing,
    mode,
    loading,
    loadError,
    audioRef,
    audioUrl,
    toggle,
    seek,
    seekEpoch,
  };
}

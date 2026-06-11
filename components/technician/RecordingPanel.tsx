"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CallSession, Job, OnSiteSession, Technician } from "@/types";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/Toast";
import { generateId } from "@/lib/id";
import { formatClock } from "@/lib/format";
import {
  isRealCaptureSupported,
  startAudioCapture,
  startSimulatedCapture,
  type RecorderHandle,
} from "@/lib/recorder";
import { saveAudioBlob } from "@/lib/audioStore";
import { runDemoPipeline, type PipelineProgress } from "@/services/transcription";
import { attachCallToJob } from "@/services/serviceTitan";
import { Badge, Button, Card, SectionLabel, Spinner } from "@/components/ui";

export function RecordingPanel({
  job,
  technician,
  session,
  call,
}: {
  job: Job;
  technician: Technician;
  session: OnSiteSession;
  call: CallSession | null;
}) {
  const { dispatch, logAudit } = useStore();
  const { toast } = useToast();

  const handleRef = useRef<RecorderHandle | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [startingCapture, setStartingCapture] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [pipeline, setPipeline] = useState<PipelineProgress | null>(null);
  const [noteText, setNoteText] = useState("");
  const pipelineRunning = useRef(false);

  const isPhoneRideAlong = call?.source === "twilio_phone_ride_along";
  const isActiveCall =
    call !== null && (call.status === "recording" || call.status === "paused");
  const isProcessing = call !== null && call.status === "processing";
  const isPaused = call?.status === "paused";
  // A reload mid-recording loses the in-memory recorder.
  const orphaned = isActiveCall && handleRef.current === null && !startingCapture;

  // On mount, restore elapsed time from started_at (covers app reloads).
  useEffect(() => {
    if (call && (call.status === "recording" || call.status === "paused")) {
      setElapsed(Math.max(0, Math.floor((Date.now() - new Date(call.started_at).getTime()) / 1000)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recording timer.
  useEffect(() => {
    if (!isActiveCall || isPaused) return;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isActiveCall, isPaused]);

  const finalizeCall = useCallback(
    async (finishedCall: CallSession, durationSeconds: number) => {
      if (pipelineRunning.current) return;
      pipelineRunning.current = true;

      const processing: CallSession = {
        ...finishedCall,
        status: "processing",
        ended_at: finishedCall.ended_at ?? new Date().toISOString(),
        duration_seconds: durationSeconds,
        transcript_status: "processing",
        ai_status: "processing",
      };
      dispatch({ type: "UPSERT_CALL_SESSION", session: processing });
      dispatch({
        type: "UPSERT_ONSITE_SESSION",
        session: { ...session, status: "completed", completed_at: new Date().toISOString() },
      });

      try {
        const intelligence = await runDemoPipeline(
          {
            tenantId: job.tenant_id,
            jobId: job.id,
            callSessionId: finishedCall.id,
            durationSeconds,
          },
          setPipeline,
        );

        dispatch({
          type: "ATTACH_INTELLIGENCE",
          callSessionId: finishedCall.id,
          segments: intelligence.segments,
          chapters: intelligence.chapters,
          findings: intelligence.findings,
          opportunities: intelligence.opportunities,
        });
        dispatch({
          type: "UPSERT_CALL_SESSION",
          session: {
            ...processing,
            status: "completed",
            transcript_status: "completed",
            ai_status: "completed",
            needs_review: true,
          },
        });
        // Demo-mode ServiceTitan attachment (fire and forget).
        void attachCallToJob(job.id, finishedCall.id);
        toast(
          "success",
          "Ride-along processed",
          `${intelligence.chapters.length} chapters · ${intelligence.opportunities.length} opportunities found`,
        );
      } catch {
        dispatch({
          type: "UPSERT_CALL_SESSION",
          session: { ...processing, status: "failed", transcript_status: "failed", ai_status: "failed" },
        });
        toast("error", "Processing failed", "The demo pipeline hit an error. Try recording again.");
      } finally {
        pipelineRunning.current = false;
        setPipeline(null);
        setFinishing(false);
      }
    },
    [dispatch, job, session, toast],
  );

  // If the page reloaded while a call sat in "processing", resume the pipeline.
  useEffect(() => {
    if (isProcessing && !pipelineRunning.current) {
      void finalizeCall(call, call.duration_seconds || 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isProcessing]);

  const startRideAlong = async () => {
    setStartingCapture(true);
    let handle: RecorderHandle;
    const result = await startAudioCapture();

    if (result.ok) {
      handle = result.handle;
    } else {
      handle = startSimulatedCapture();
      toast(
        "info",
        "Simulated recording mode",
        result.reason === "denied"
          ? "Microphone permission denied — session continues without real audio."
          : "MediaRecorder isn't available on this browser — session continues without real audio.",
      );
    }
    handleRef.current = handle;

    const newCall: CallSession = {
      id: generateId("call"),
      tenant_id: job.tenant_id,
      job_id: job.id,
      technician_id: technician.id,
      source: "ride_along_recording",
      status: "recording",
      started_at: new Date().toISOString(),
      ended_at: null,
      recording_url: null,
      transcript_status: "pending",
      ai_status: "pending",
      duration_seconds: 0,
      simulated: handle.mode === "simulated",
      notes: [],
      needs_review: false,
      reviewed_at: null,
    };

    dispatch({ type: "UPSERT_CALL_SESSION", session: newCall });
    dispatch({
      type: "UPSERT_ONSITE_SESSION",
      session: {
        ...session,
        status: "active_recording",
        recording_started_at: new Date().toISOString(),
      },
    });
    logAudit(
      "recording_started",
      `Ride-along recording started (${handle.mode === "real" ? "live microphone" : "simulated"} capture).`,
      { job_id: job.id, call_session_id: newCall.id },
    );
    setElapsed(0);
    setStartingCapture(false);
  };

  const togglePause = () => {
    if (!call) return;
    if (isPaused) {
      handleRef.current?.resume();
      dispatch({ type: "UPSERT_CALL_SESSION", session: { ...call, status: "recording" } });
    } else {
      handleRef.current?.pause();
      dispatch({ type: "UPSERT_CALL_SESSION", session: { ...call, status: "paused" } });
    }
  };

  const finishRecording = async () => {
    if (!call) return;
    setFinishing(true);

    const duration = Math.max(elapsed, 1);
    let recordingUrl: string | null = null;

    const handle = handleRef.current;
    handleRef.current = null;
    if (handle) {
      const blob = await handle.stop();
      if (blob && blob.size > 0) {
        const saved = await saveAudioBlob(call.id, blob);
        recordingUrl = saved ? `idb:${call.id}` : null;
      }
    }

    logAudit(
      "recording_stopped",
      `Ride-along recording stopped after ${formatClock(duration)}${recordingUrl ? "" : " (no audio captured — simulated session)"}.`,
      { job_id: job.id, call_session_id: call.id },
    );

    await finalizeCall(
      { ...call, recording_url: recordingUrl, ended_at: new Date().toISOString() },
      duration,
    );
  };

  const addNote = () => {
    if (!call || noteText.trim().length === 0) return;
    dispatch({
      type: "ADD_CALL_NOTE",
      callSessionId: call.id,
      note: {
        id: generateId("note"),
        timestamp_seconds: elapsed,
        text: noteText.trim(),
        created_at: new Date().toISOString(),
      },
    });
    setNoteText("");
    toast("success", "Note added", `Pinned at ${formatClock(elapsed)}`);
  };

  // ---------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------

  if (isProcessing || finishing) {
    return <ProcessingCard progress={pipeline} />;
  }

  if (isActiveCall && call) {
    if (isPhoneRideAlong) {
      return (
        <Card className="overflow-hidden animate-fade-up">
          <div className="border-b border-record/20 bg-record-soft px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                <span className="h-3.5 w-3.5 animate-pulse-ring rounded-full bg-record" />
              </span>
              <div className="flex-1">
                <p className="text-sm font-bold text-record">Phone ride-along live</p>
                <p className="text-[11px] text-muted">
                  Twilio is recording your call — use speakerphone on site
                </p>
              </div>
              <p className="font-mono text-2xl font-semibold tabular-nums">{formatClock(elapsed)}</p>
            </div>
          </div>
          <div className="space-y-3 p-4">
            <p className="text-sm leading-relaxed text-muted">
              Stay on the line during your visit. When you <span className="font-semibold text-text">hang up</span>,
              the recording is saved automatically and transcription starts.
            </p>
            {call.recording_url && (
              <p className="text-xs font-semibold text-verify">Recording received — processing…</p>
            )}
            <ConsentNotice />
          </div>
        </Card>
      );
    }

    return (
      <Card className="overflow-hidden animate-fade-up">
        {/* Active recording header */}
        <div className="border-b border-record/20 bg-record-soft px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3.5 w-3.5 items-center justify-center">
              <span className={`h-3.5 w-3.5 rounded-full bg-record ${isPaused ? "" : "animate-pulse-ring"}`} />
            </span>
            <div className="flex-1">
              <p className="text-sm font-bold text-record">
                {isPaused ? "Recording paused" : "Ride Along recording"}
              </p>
              <p className="text-[11px] text-muted">
                {call.simulated ? "Simulated capture (no audio bytes)" : "Live microphone capture"}
              </p>
            </div>
            <p className="font-mono text-2xl font-semibold tabular-nums">{formatClock(elapsed)}</p>
          </div>
        </div>

        <div className="space-y-4 p-4">
          {orphaned && (
            <div className="rounded-xl border border-warn/30 bg-warn-soft px-3 py-2.5 text-xs leading-relaxed text-warn">
              This recording was interrupted (app reload). You can finish the session — it will be
              saved as a simulated capture.
            </div>
          )}

          {/* Live waveform (decorative in simulated mode) */}
          <div className="flex h-12 items-center justify-center gap-[3px]">
            {Array.from({ length: 36 }).map((_, i) => (
              <span
                key={i}
                className={`w-1 rounded-full ${isPaused ? "bg-raised" : "bg-record/70"}`}
                style={{
                  height: isPaused ? "12%" : `${15 + Math.abs(Math.sin((elapsed * 2 + i) * 0.9)) * 80}%`,
                  transition: "height 0.4s ease",
                }}
              />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" size="lg" onClick={togglePause}>
              {isPaused ? <PlayIcon /> : <PauseIcon />}
              {isPaused ? "Resume" : "Pause"}
            </Button>
            <Button variant="danger" size="lg" onClick={finishRecording}>
              <StopIcon />
              Finish Session
            </Button>
          </div>

          {/* Quick note */}
          <div>
            <SectionLabel>Quick note</SectionLabel>
            <div className="mt-2 flex gap-2">
              <input
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addNote()}
                placeholder="e.g. capacitor reading 11/45"
                className="h-11 flex-1 rounded-xl border border-line bg-bg px-3 text-sm outline-none placeholder:text-faint focus:border-line-strong"
              />
              <Button variant="secondary" size="md" className="h-11" onClick={addNote} disabled={!noteText.trim()}>
                Pin
              </Button>
            </div>
            {call.notes.length > 0 && (
              <ul className="mt-2.5 space-y-1.5">
                {call.notes.map((n) => (
                  <li key={n.id} className="flex items-start gap-2 rounded-lg bg-raised px-2.5 py-1.5 text-xs">
                    <span className="font-mono text-[10px] text-ember">{formatClock(n.timestamp_seconds)}</span>
                    <span className="text-muted">{n.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <ConsentNotice />
        </div>
      </Card>
    );
  }

  // Ready state — verified on site, recording not yet started.
  return (
    <Card className="p-4 animate-fade-up">
      <SectionLabel>Ride Along</SectionLabel>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Capture the on-site conversation. The session is timestamped against this job and becomes
        a transcript with AI chapters and opportunities after you finish.
      </p>

      <div className="mt-3 flex items-center gap-2">
        <Badge tone={isRealCaptureSupported() ? "verify" : "info"}>
          {isRealCaptureSupported() ? "Microphone capture available" : "Simulated mode (no MediaRecorder)"}
        </Badge>
        {session.verification_signals.manual_override && <Badge tone="warn">Override session</Badge>}
      </div>

      <Button
        variant="danger"
        size="lg"
        className="mt-4 w-full"
        onClick={startRideAlong}
        disabled={startingCapture}
      >
        {startingCapture ? <Spinner /> : <MicIcon />}
        {startingCapture ? "Requesting microphone…" : "Start Ride Along Recording"}
      </Button>

      <div className="mt-4">
        <ConsentNotice />
      </div>
    </Card>
  );
}

function ProcessingCard({ progress }: { progress: PipelineProgress | null }) {
  const STAGE_COPY: Record<string, string> = {
    uploading: "Uploading audio metadata…",
    transcribing: "Generating transcript…",
    analyzing: "Running AI call intelligence…",
    done: "Finalizing…",
  };
  return (
    <Card className="p-6 text-center animate-fade-up">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-ember-soft text-ember">
        <Spinner className="h-6 w-6" />
      </div>
      <h3 className="mt-4 font-display text-base font-bold">Processing ride-along</h3>
      <p className="mt-1 text-sm text-muted">
        {progress ? STAGE_COPY[progress.stage] : "Starting pipeline…"}
      </p>
      <div className="mx-auto mt-4 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-raised">
        <div
          className="h-full rounded-full bg-ember transition-all duration-500"
          style={{ width: `${progress?.percent ?? 5}%` }}
        />
      </div>
      <p className="mt-3 text-[11px] text-faint">
        Demo pipeline — production swaps this for ASR + LLM analysis.
      </p>
    </Card>
  );
}

function ConsentNotice() {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-warn/25 bg-warn-soft px-3 py-2.5">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="mt-0.5 shrink-0 text-warn">
        <path d="M7 1.5L13 12H1L7 1.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M7 5.5V8M7 9.8v.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
      <p className="text-[11px] leading-relaxed text-warn">
        Recording requires consent/disclosure. This MVP records foreground ride-along audio only —
        it never captures phone calls in the background.
      </p>
    </div>
  );
}

function MicIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <rect x="3" y="2" width="3" height="10" rx="1" fill="currentColor" />
      <rect x="8" y="2" width="3" height="10" rx="1" fill="currentColor" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M4 2.5v9l7.5-4.5L4 2.5z" fill="currentColor" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <rect x="3" y="3" width="8" height="8" rx="1.5" fill="currentColor" />
    </svg>
  );
}

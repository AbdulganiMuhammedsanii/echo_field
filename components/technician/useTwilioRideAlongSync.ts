"use client";

import { useEffect, useRef } from "react";
import type { CallSession, Job, OnSiteSession } from "@/types";
import { useCallIntelligence, useStore } from "@/lib/store";
import { useToast } from "@/components/Toast";
import { fetchTwilioCallSession } from "@/services/twilioRideAlong";
import { attachCallToJob } from "@/services/serviceTitan";

const POLL_MS = 3_000;

/**
 * Polls server Twilio state while a phone ride-along is active or processing.
 * Intelligence (transcript + AI) is produced server-side; this hook syncs it
 * into the local store when ready.
 */
export function useTwilioRideAlongSync({
  job,
  session,
  call,
}: {
  job: Job | null;
  session: OnSiteSession | null;
  call: CallSession | null;
}) {
  const { dispatch, logAudit } = useStore();
  const { toast } = useToast();
  const syncedIntelligenceFor = useRef<string | null>(null);
  const { segments } = useCallIntelligence(call?.id ?? "");

  useEffect(() => {
    if (!job || !session || !call) return;
    if (call.source !== "twilio_phone_ride_along") return;

    const alreadyLocal =
      syncedIntelligenceFor.current === call.id ||
      (call.transcript_status === "completed" && segments.length > 0);
    if (alreadyLocal) return;

    const interval = setInterval(() => {
      void (async () => {
        const state = await fetchTwilioCallSession({
          callSessionId: call.id,
          onSiteSessionId: session.id,
          callSid: call.twilio_call_sid ?? undefined,
        });
        if (!state) return;

        const remote = state.call_session;
        dispatch({ type: "UPSERT_CALL_SESSION", session: { ...call, ...remote } });

        if (state.intelligence_status === "failed" && syncedIntelligenceFor.current !== call.id) {
          syncedIntelligenceFor.current = call.id;
          toast(
            "error",
            "Transcription failed",
            state.intelligence_error ?? "Could not process the Twilio recording.",
          );
          return;
        }

        if (!state.intelligence_ready || !state.intelligence) return;
        if (syncedIntelligenceFor.current === call.id) return;

        syncedIntelligenceFor.current = call.id;

        logAudit(
          "recording_stopped",
          `Twilio phone ride-along ended — recording saved (${remote.duration_seconds}s).`,
          { job_id: job.id, call_session_id: call.id },
        );

        dispatch({
          type: "UPSERT_ONSITE_SESSION",
          session: {
            ...session,
            status: "completed",
            completed_at: new Date().toISOString(),
          },
        });

        dispatch({
          type: "ATTACH_INTELLIGENCE",
          callSessionId: call.id,
          segments: state.intelligence.segments,
          chapters: state.intelligence.chapters,
          findings: state.intelligence.findings,
          opportunities: state.intelligence.opportunities,
        });

        dispatch({
          type: "UPSERT_CALL_SESSION",
          session: {
            ...remote,
            status: "completed",
            transcript_status: "completed",
            ai_status: "completed",
            needs_review: true,
          },
        });

        void attachCallToJob(job.id, call.id);

        const modeLabel = state.intelligence_mode === "live" ? "Transcript ready" : "Demo transcript ready";
        toast(
          "success",
          modeLabel,
          `${state.intelligence.segments.length} lines · ${state.intelligence.chapters.length} chapters`,
        );
      })();
    }, POLL_MS);

    return () => clearInterval(interval);
  }, [job, session, call, segments.length, dispatch, logAudit, toast]);
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CallSession } from "@/types";
import { useCallIntelligence, useStore } from "@/lib/store";
import { useToast } from "@/components/Toast";
import { fetchTwilioCallSession, reprocessTwilioIntelligence } from "@/services/twilioRideAlong";

const POLL_MS = 3_000;

/** Syncs server-produced intelligence into the review page (incl. reprocess). */
export function useTwilioReviewSync(call: CallSession | null) {
  const { dispatch } = useStore();
  const { toast } = useToast();
  const { segments } = useCallIntelligence(call?.id ?? "");
  const [processing, setProcessing] = useState(false);
  const attached = useRef(false);

  const needsSync =
    call?.source === "twilio_phone_ride_along" &&
    Boolean(call.recording_url) &&
    segments.length === 0 &&
    call.transcript_status !== "failed";

  useEffect(() => {
    if (!call || !needsSync) return;

    const interval = setInterval(() => {
      void (async () => {
        const state = await fetchTwilioCallSession({ callSessionId: call.id });
        if (!state) return;

        dispatch({ type: "UPSERT_CALL_SESSION", session: { ...call, ...state.call_session } });

        if (state.intelligence_status === "processing" || state.intelligence_status === "pending") {
          setProcessing(true);
        }

        if (state.intelligence_status === "failed") {
          setProcessing(false);
          toast("error", "Transcription failed", state.intelligence_error ?? "Processing failed.");
          return;
        }

        if (!state.intelligence_ready || !state.intelligence || attached.current) return;

        attached.current = true;
        setProcessing(false);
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
            ...state.call_session,
            transcript_status: "completed",
            ai_status: "completed",
          },
        });
        toast("success", "Transcript ready", `${state.intelligence.segments.length} lines loaded.`);
      })();
    }, POLL_MS);

    return () => clearInterval(interval);
  }, [call, needsSync, dispatch, toast]);

  const requestTranscript = useCallback(async () => {
    if (!call) return;
    setProcessing(true);
    attached.current = false;
    const ok = await reprocessTwilioIntelligence(call.id);
    if (!ok) {
      setProcessing(false);
      toast("error", "Could not start", "Server has no recording for this session — try a new ride-along.");
    }
  }, [call, toast]);

  return {
    processing,
    needsTranscript: needsSync,
    requestTranscript,
  };
}

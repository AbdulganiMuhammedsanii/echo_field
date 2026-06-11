import { fetchTwilioRecordingMp3 } from "@/lib/server/fetchTwilioRecording";
import type { CallIntelligence, IntelligencePipelineInput } from "./types";
import { isAsrConfigured, transcribeRecording } from "./asr";
import { analyzeTranscript, analyzeWithTemplate } from "./analyze";

export type IntelligenceMode = "live" | "demo";

export interface IntelligencePipelineResult {
  intelligence: CallIntelligence;
  mode: IntelligenceMode;
}

/**
 * Production-shaped intelligence pipeline:
 *   recording bytes → ASR (Whisper) → LLM analysis → CallIntelligence
 *
 * Without OPENAI_API_KEY, falls back to the scaled demo template so local dev
 * still produces navigable review data.
 */
export async function runIntelligencePipeline(
  input: IntelligencePipelineInput,
): Promise<IntelligencePipelineResult> {
  if (!isAsrConfigured()) {
    return {
      mode: "demo",
      intelligence: analyzeWithTemplate({
        tenantId: input.tenantId,
        jobId: input.jobId,
        callSessionId: input.callSessionId,
        durationSeconds: input.durationSeconds,
      }),
    };
  }

  const audio = await fetchTwilioRecordingMp3(input.recordingSid);
  const segments = await transcribeRecording(audio, {
    tenantId: input.tenantId,
    callSessionId: input.callSessionId,
  });

  const analysis = await analyzeTranscript(segments, {
    tenantId: input.tenantId,
    jobId: input.jobId,
    callSessionId: input.callSessionId,
    durationSeconds: input.durationSeconds,
    jobType: input.jobType,
    customerName: input.customerName,
  });

  return {
    mode: "live",
    intelligence: {
      segments,
      ...analysis,
    },
  };
}

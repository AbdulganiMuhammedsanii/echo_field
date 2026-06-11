import type { MaterializedIntelligence } from "@/data/transcriptTemplate";
import { materializeTemplate } from "@/data/transcriptTemplate";

/**
 * Transcription + AI pipeline — DEMO MODE.
 *
 * Production model: completed recordings are uploaded to storage, a worker
 * runs ASR (Whisper/Deepgram) with diarization, then an LLM pass produces
 * chapters, findings, and opportunities. The MVP simulates that pipeline
 * with staged delays and template-derived output so every downstream surface
 * (dashboard, call review) consumes production-shaped data.
 */

export interface PipelineProgress {
  stage: "uploading" | "transcribing" | "analyzing" | "done";
  percent: number;
}

const STAGES: Array<{ stage: PipelineProgress["stage"]; ms: number }> = [
  { stage: "uploading", ms: 700 },
  { stage: "transcribing", ms: 1400 },
  { stage: "analyzing", ms: 1300 },
];

export async function runDemoPipeline(
  params: {
    tenantId: string;
    jobId: string;
    callSessionId: string;
    durationSeconds: number;
  },
  onProgress?: (p: PipelineProgress) => void,
): Promise<MaterializedIntelligence> {
  let elapsed = 0;
  const total = STAGES.reduce((sum, s) => sum + s.ms, 0);

  for (const { stage, ms } of STAGES) {
    onProgress?.({ stage, percent: Math.round((elapsed / total) * 100) });
    await new Promise((resolve) => setTimeout(resolve, ms));
    elapsed += ms;
  }

  onProgress?.({ stage: "done", percent: 100 });

  return materializeTemplate({
    ...params,
    idPrefix: `live_${params.callSessionId}`,
  });
}

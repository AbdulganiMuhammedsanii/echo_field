import type { TranscriptSegment } from "@/types";
import { generateId } from "@/lib/id";

interface WhisperSegment {
  id: number;
  start: number;
  end: number;
  text: string;
}

interface WhisperVerboseResponse {
  text: string;
  segments?: WhisperSegment[];
}

function getOpenAiKey(): string | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  return key || null;
}

export function isAsrConfigured(): boolean {
  return getOpenAiKey() !== null;
}

/**
 * Speech-to-text via OpenAI Whisper. Returns timestamped segments aligned to the
 * recording clock (production-shaped for the review UI).
 */
export async function transcribeRecording(
  audio: ArrayBuffer,
  params: { tenantId: string; callSessionId: string },
): Promise<TranscriptSegment[]> {
  const key = getOpenAiKey();
  if (!key) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const form = new FormData();
  form.append("file", new Blob([audio], { type: "audio/mpeg" }), "ride-along.mp3");
  form.append("model", "whisper-1");
  form.append("response_format", "verbose_json");
  form.append("language", "en");

  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Whisper transcription failed (${res.status})${detail ? `: ${detail.slice(0, 200)}` : ""}`);
  }

  const body = (await res.json()) as WhisperVerboseResponse;
  const rawSegments =
    body.segments && body.segments.length > 0
      ? body.segments
      : [{ id: 0, start: 0, end: 0, text: body.text?.trim() ?? "" }];

  const idPrefix = `asr_${params.callSessionId}`;

  return rawSegments
    .map((s) => ({
      ...s,
      text: s.text.trim(),
    }))
    .filter((s) => s.text.length > 0)
    .map((s, sequence) => ({
      id: `${idPrefix}_seg_${sequence}`,
      tenant_id: params.tenantId,
      call_session_id: params.callSessionId,
      sequence,
      timestamp_seconds: Math.max(0, Math.round(s.start)),
      speaker: "unknown" as const,
      text: s.text,
      finding_ids: [],
    }));
}

import type {
  AIChapter,
  AIFinding,
  ChapterType,
  FindingCategory,
  Opportunity,
  TranscriptSegment,
} from "@/types";
import { generateId } from "@/lib/id";
import { materializeTemplate } from "@/data/transcriptTemplate";
import type { CallIntelligence } from "./types";

function getOpenAiKey(): string | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  return key || null;
}

interface LlmIntelligencePayload {
  chapters: Array<{
    title: string;
    summary: string;
    type: ChapterType;
    timestamp_seconds: number;
  }>;
  findings: Array<{
    category: FindingCategory;
    label: string;
    detail: string;
    timestamp_seconds: number;
    confidence: number;
  }>;
  opportunities: Array<{
    title: string;
    description: string;
    timestamp_seconds: number;
    confidence: number;
    estimated_value: number;
  }>;
}

/** Minimal intelligence when LLM is unavailable — honest single-chapter output. */
export function buildTranscriptOnlyIntelligence(
  segments: TranscriptSegment[],
  params: { tenantId: string; jobId: string; callSessionId: string },
): Pick<CallIntelligence, "chapters" | "findings" | "opportunities"> {
  const fullText = segments.map((s) => s.text).join(" ").trim();
  const chapterId = generateId("chapter");

  return {
    chapters: [
      {
        id: chapterId,
        call_session_id: params.callSessionId,
        title: "Call transcript",
        timestamp_seconds: segments[0]?.timestamp_seconds ?? 0,
        summary: fullText.slice(0, 280) || "No speech detected in recording.",
        type: "diagnosis",
      },
    ],
    findings: [],
    opportunities: [],
  };
}

async function analyzeWithLlm(
  segments: TranscriptSegment[],
  params: {
    tenantId: string;
    jobId: string;
    callSessionId: string;
    durationSeconds: number;
    jobType?: string;
    customerName?: string;
  },
): Promise<Pick<CallIntelligence, "chapters" | "findings" | "opportunities">> {
  const key = getOpenAiKey();
  if (!key) {
    return buildTranscriptOnlyIntelligence(segments, params);
  }

  const transcript = segments
    .map((s) => `[${s.timestamp_seconds}s] ${s.text}`)
    .join("\n");

  const system = `You analyze field-service ride-along phone recordings for HVAC/plumbing/electrical companies.
Return JSON only. Be concise and grounded in the transcript — do not invent facts not spoken.
Chapters: 1-4 navigable moments. Findings: 0-5 detected moments (parts, pricing, concerns, follow-ups).
Opportunities: 0-3 revenue upsell/cross-sell items with realistic dollar estimates when discussed.`;

  const user = `Job: ${params.jobType ?? "Service call"}
Customer: ${params.customerName ?? "Customer"}
Duration: ${params.durationSeconds}s

Transcript:
${transcript || "(empty)"}

Respond with JSON:
{
  "chapters": [{ "title": "", "summary": "", "type": "diagnosis|pricing|objection|recommendation|upsell|follow_up|customer_concern|close", "timestamp_seconds": 0 }],
  "findings": [{ "category": "relevant_moment|part_mentioned|pricing_discussion|follow_up_needed|customer_concern|compliance", "label": "", "detail": "", "timestamp_seconds": 0, "confidence": 0.8 }],
  "opportunities": [{ "title": "", "description": "", "timestamp_seconds": 0, "confidence": 0.7, "estimated_value": 0 }]
}`;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_ANALYSIS_MODEL?.trim() || "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!res.ok) {
    return buildTranscriptOnlyIntelligence(segments, params);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = json.choices?.[0]?.message?.content;
  if (!content) {
    return buildTranscriptOnlyIntelligence(segments, params);
  }

  let parsed: LlmIntelligencePayload;
  try {
    parsed = JSON.parse(content) as LlmIntelligencePayload;
  } catch {
    return buildTranscriptOnlyIntelligence(segments, params);
  }

  const idPrefix = `ai_${params.callSessionId}`;

  const findings: AIFinding[] = (parsed.findings ?? []).map((f, i) => ({
    id: `${idPrefix}_finding_${i}`,
    tenant_id: params.tenantId,
    call_session_id: params.callSessionId,
    category: f.category,
    label: f.label,
    detail: f.detail,
    timestamp_seconds: Math.max(0, Math.round(f.timestamp_seconds)),
    confidence: Math.min(1, Math.max(0, f.confidence ?? 0.75)),
  }));

  const chapters: AIChapter[] = (parsed.chapters ?? []).map((c, i) => ({
    id: `${idPrefix}_chapter_${i}`,
    call_session_id: params.callSessionId,
    title: c.title,
    timestamp_seconds: Math.max(0, Math.round(c.timestamp_seconds)),
    summary: c.summary,
    type: c.type,
  }));

  const opportunities: Opportunity[] = (parsed.opportunities ?? []).map((o, i) => ({
    id: `${idPrefix}_opp_${i}`,
    tenant_id: params.tenantId,
    job_id: params.jobId,
    call_session_id: params.callSessionId,
    title: o.title,
    description: o.description,
    timestamp_seconds: Math.max(0, Math.round(o.timestamp_seconds)),
    confidence: Math.min(1, Math.max(0, o.confidence ?? 0.7)),
    status: "new",
    estimated_value: Math.max(0, Math.round(o.estimated_value ?? 0)),
  }));

  // Anchor findings to nearest transcript segment for highlighting.
  for (const segment of segments) {
    for (const finding of findings) {
      const delta = Math.abs(segment.timestamp_seconds - finding.timestamp_seconds);
      if (delta <= 8) {
        segment.finding_ids.push(finding.id);
      }
    }
  }

  return { chapters, findings, opportunities };
}

/**
 * Demo template fallback — used when ASR is not configured (dev without API keys).
 */
export function analyzeWithTemplate(params: {
  tenantId: string;
  jobId: string;
  callSessionId: string;
  durationSeconds: number;
}): CallIntelligence {
  return materializeTemplate({
    ...params,
    idPrefix: `demo_${params.callSessionId}`,
  });
}

export async function analyzeTranscript(
  segments: TranscriptSegment[],
  params: {
    tenantId: string;
    jobId: string;
    callSessionId: string;
    durationSeconds: number;
    jobType?: string;
    customerName?: string;
  },
): Promise<Pick<CallIntelligence, "chapters" | "findings" | "opportunities">> {
  if (segments.length === 0) {
    return buildTranscriptOnlyIntelligence(segments, params);
  }
  return analyzeWithLlm(segments, params);
}

import type { PipelineStatus } from "@/types";
import {
  getByCallSessionId,
  updateCallSession,
  type TwilioCallRecord,
} from "@/lib/server/twilioCallStore";
import { runIntelligencePipeline } from "./pipeline";

const inFlight = new Set<string>();

function setIntelligenceStatus(
  record: TwilioCallRecord,
  status: PipelineStatus,
  error: string | null = null,
): void {
  record.intelligence_status = status;
  record.intelligence_error = error;
  updateCallSession(record.call_session.id, {
    transcript_status: status,
    ai_status: status,
    status: status === "completed" ? "completed" : record.call_session.status,
    needs_review: status === "completed" ? true : record.call_session.needs_review,
  });
}

/**
 * Idempotent server-side processor — kicked from the recording webhook and
 * lazily from client polls when a recording exists but intelligence is pending.
 */
export function enqueueCallIntelligence(callSessionId: string): void {
  if (inFlight.has(callSessionId)) return;

  const record = getByCallSessionId(callSessionId);
  if (!record?.recording_sid) return;
  if (record.intelligence_status === "completed" && record.intelligence) return;
  if (record.intelligence_status === "processing") return;

  inFlight.add(callSessionId);
  record.intelligence_status = "processing";
  record.intelligence_error = null;
  updateCallSession(callSessionId, {
    transcript_status: "processing",
    ai_status: "processing",
    status: record.call_session.status === "recording" ? "processing" : record.call_session.status,
  });

  void (async () => {
    try {
      const result = await runIntelligencePipeline({
        tenantId: record.call_session.tenant_id,
        jobId: record.call_session.job_id,
        callSessionId: record.call_session.id,
        recordingSid: record.recording_sid!,
        durationSeconds: record.call_session.duration_seconds || 1,
        jobType: record.job_context?.job_type,
        customerName: record.job_context?.customer_name,
      });

      record.intelligence = result.intelligence;
      record.intelligence_mode = result.mode;
      setIntelligenceStatus(record, "completed");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Intelligence pipeline failed";
      record.intelligence = null;
      setIntelligenceStatus(record, "failed", message);
    } finally {
      inFlight.delete(callSessionId);
    }
  })();
}

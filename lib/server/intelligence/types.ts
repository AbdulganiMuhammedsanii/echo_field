import type { MaterializedIntelligence } from "@/data/transcriptTemplate";

export type CallIntelligence = MaterializedIntelligence;

export interface IntelligencePipelineInput {
  tenantId: string;
  jobId: string;
  callSessionId: string;
  recordingSid: string;
  durationSeconds: number;
  jobType?: string;
  customerName?: string;
}

import type { ChapterType, FindingCategory } from "@/types";
import type { Tone } from "@/components/ui";

export const CHAPTER_TONES: Record<ChapterType, { dot: string; tone: Tone; label: string }> = {
  diagnosis: { dot: "bg-verify", tone: "verify", label: "Diagnosis" },
  pricing: { dot: "bg-warn", tone: "warn", label: "Pricing" },
  objection: { dot: "bg-record", tone: "record", label: "Objection" },
  recommendation: { dot: "bg-info", tone: "info", label: "Recommendation" },
  upsell: { dot: "bg-ember", tone: "ember", label: "Upsell" },
  follow_up: { dot: "bg-info", tone: "info", label: "Follow-up" },
  customer_concern: { dot: "bg-warn", tone: "warn", label: "Customer concern" },
  close: { dot: "bg-verify", tone: "verify", label: "Close" },
};

export const FINDING_META: Record<FindingCategory, { label: string; tone: Tone }> = {
  relevant_moment: { label: "Relevant Call Moments", tone: "info" },
  part_mentioned: { label: "Parts Mentioned", tone: "verify" },
  pricing_discussion: { label: "Pricing Discussion", tone: "warn" },
  follow_up_needed: { label: "Follow-Up Needed", tone: "ember" },
  customer_concern: { label: "Customer Concern", tone: "record" },
  compliance: { label: "Compliance", tone: "record" },
};

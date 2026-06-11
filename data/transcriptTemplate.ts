import type {
  AIChapter,
  AIFinding,
  ChapterType,
  FindingCategory,
  Opportunity,
  SpeakerLabel,
  TranscriptSegment,
} from "@/types";

/**
 * Demo transcript content for a ~21 minute HVAC ride-along.
 *
 * This template is the single source of truth for mock AI output. It is used
 * to seed the demo call session AND to "generate" transcripts after a live
 * ride-along finishes (timestamps are scaled to the actual recording length).
 *
 * When the real transcription/AI pipeline ships, `materializeTemplate` is
 * replaced by API results with the exact same shapes.
 */

export const TEMPLATE_DURATION_SECONDS = 1280; // 21:20

interface SegmentTemplate {
  t: number;
  speaker: SpeakerLabel;
  text: string;
  /** Indexes into FINDING_TEMPLATES anchored to this segment. */
  findings?: number[];
}

interface ChapterTemplate {
  t: number;
  title: string;
  summary: string;
  type: ChapterType;
}

interface FindingTemplate {
  t: number;
  category: FindingCategory;
  label: string;
  detail: string;
  confidence: number;
}

interface OpportunityTemplate {
  t: number;
  title: string;
  description: string;
  confidence: number;
  estimated_value: number;
}

export const SEGMENT_TEMPLATES: SegmentTemplate[] = [
  { t: 4, speaker: "technician", text: "Hi there, I'm Marcus with Demo Service Company. I understand the upstairs AC hasn't been keeping up?" },
  { t: 12, speaker: "customer", text: "Yes, come on in. It's been blowing air but it's just not cold. Started over the weekend." },
  { t: 22, speaker: "technician", text: "Okay. Before I get started — I record my visits for quality and training. Is that alright with you?" },
  { t: 29, speaker: "customer", text: "Sure, that's fine." },
  { t: 34, speaker: "customer", text: "So like I said, the upstairs unit just stopped cooling. The thermostat says 78 but it's set to 72. The downstairs one seems okay, though honestly it's been making a weird humming noise lately too.", findings: [0, 8] },
  { t: 58, speaker: "technician", text: "Got it. Two-system house then. Let's start upstairs and I'll take a listen to the downstairs unit before I leave." },
  { t: 75, speaker: "customer", text: "How long do you think it'll take? I have a call at noon." },
  { t: 82, speaker: "technician", text: "Diagnosis usually runs twenty to thirty minutes. I'll keep you posted the whole way." },
  { t: 130, speaker: "technician", text: "I'm at the condenser now. Fan's not spinning, but I can hear the compressor trying to start. That clicking you hear is the unit attempting to kick on." },
  { t: 160, speaker: "customer", text: "Is that bad?" },
  { t: 165, speaker: "technician", text: "It's actually one of the more common failures we see. Let me pull the panel and test a couple of components." },
  { t: 192, speaker: "technician", text: "Alright, here's what's going on. Your run capacitor is reading 11 microfarads on a 45-rated cap — it's failed. That's why the fan won't start. The good news: your compressor still tests healthy.", findings: [1, 2] },
  { t: 225, speaker: "customer", text: "Okay... is that expensive to fix?" },
  { t: 232, speaker: "technician", text: "It's one of the more affordable repairs. I also want to show you the contactor — see this pitting on the contacts? It's not failed yet, but it's on its way.", findings: [3] },
  { t: 260, speaker: "customer", text: "So the capacitor caused all of this?" },
  { t: 266, speaker: "technician", text: "The capacitor is the immediate failure. The contactor wear is separate — heat and age. Your system is eleven years old, so some of this is just lifecycle." },
  { t: 320, speaker: "technician", text: "While the panel's open I checked your refrigerant pressures too. You're slightly low on charge — not critical, but worth noting. Could indicate a slow leak." },
  { t: 350, speaker: "customer", text: "That doesn't sound great." },
  { t: 358, speaker: "technician", text: "It's manageable. I'd recommend a leak search at your next maintenance visit rather than today, unless you want it done now." },
  { t: 465, speaker: "technician", text: "So here's my recommendation. Today: replace the run capacitor and the contactor while I'm in there — parts and labor, done in about forty-five minutes. That gets you cooling again and prevents the next failure.", findings: [4] },
  { t: 500, speaker: "customer", text: "And the refrigerant thing?" },
  { t: 506, speaker: "technician", text: "I'd schedule the leak search separately. If we find a leak at a coil, that's a bigger conversation, and I don't want to guess at it today." },
  { t: 540, speaker: "customer", text: "Okay. What about that humming from the downstairs unit?" },
  { t: 547, speaker: "technician", text: "I listened on my way in — that hum pattern usually means the blower motor bearings are starting to wear. It's not urgent, but I'd have it inspected within the next month or two.", findings: [5] },
  { t: 620, speaker: "technician", text: "Let me walk you through pricing. The capacitor replacement is $285 installed. The contactor is $228. If we do both today, I can bundle them at $445 total.", findings: [6] },
  { t: 655, speaker: "customer", text: "Hmm. And if I only do the capacitor?" },
  { t: 661, speaker: "technician", text: "Then you're cooling today for $285, but I'd expect the contactor back on a truck within the year, and that's a second service fee." },
  { t: 700, speaker: "customer", text: "Do you guys offer any kind of payment plan or financing? We just paid for a roof.", findings: [7] },
  { t: 710, speaker: "technician", text: "We do — we have 12-month zero-interest financing on repairs over $300, and our membership plan also discounts repairs 15%. I can pull both up for you." },
  { t: 782, speaker: "customer", text: "I don't know... $445 feels like a lot for two little parts. My brother-in-law says these capacitors are like twenty bucks online." },
  { t: 800, speaker: "technician", text: "That's a fair question and I hear it a lot. The part cost is real, but you're also covering a licensed install, correct sizing, warranty on the repair, and the diagnostic work. If a $20 cap is installed wrong, it can take the compressor with it — and that's a $2,800 part." },
  { t: 845, speaker: "customer", text: "Okay, that makes sense when you put it that way." },
  { t: 880, speaker: "technician", text: "And with the membership I mentioned, today's repair would drop to about $378, plus you'd get both systems tuned up twice a year. Given the downstairs blower and the possible slow leak, that plan would pay for itself this year.", findings: [9] },
  { t: 990, speaker: "technician", text: "One more thing worth flagging: with the second system showing early blower wear and your upstairs system at eleven years, it's worth thinking about a replacement roadmap. I'm not saying replace anything today — but if the upstairs compressor ever goes, you'll want to compare repair versus replace with real numbers in front of you.", findings: [10] },
  { t: 1035, speaker: "customer", text: "Yeah, we figured these units were getting old. What would a new system even run?" },
  { t: 1043, speaker: "technician", text: "Depends on efficiency tier — typically eight to fourteen thousand per system installed. Our comfort advisor does free quotes, no pressure. Want me to have the office set that up?" },
  { t: 1070, speaker: "customer", text: "Sure, that can't hurt. Maybe in a couple weeks." },
  { t: 1180, speaker: "technician", text: "Perfect. So to recap: capacitor and contactor replaced today at the bundle price, membership added so the discount applies, leak search and downstairs blower inspection scheduled at your first membership tune-up, and the office will call about a replacement consult in two weeks.", findings: [11] },
  { t: 1215, speaker: "customer", text: "Sounds good. Thanks for explaining everything — the last company never told us anything." },
  { t: 1224, speaker: "technician", text: "Happy to. I'll get the parts from the truck and have your cold air back within the hour." },
  { t: 1262, speaker: "technician", text: "All set. System's pulling a 19-degree split now, right where we want it. You'll get the invoice and the membership welcome email today." },
];

export const CHAPTER_TEMPLATES: ChapterTemplate[] = [
  { t: 34, title: "Customer explains problem", summary: "Upstairs AC not cooling since the weekend; thermostat reads 78 against a 72 setpoint. Customer also mentions a humming noise from the downstairs unit.", type: "customer_concern" },
  { t: 192, title: "Technician diagnosis", summary: "Run capacitor failed (11µF on a 45µF rating); compressor tests healthy. Contactor shows pitting. Refrigerant slightly low — possible slow leak.", type: "diagnosis" },
  { t: 465, title: "Repair recommendation", summary: "Replace capacitor and contactor today; defer leak search to a scheduled visit. Downstairs blower motor inspection recommended within 1–2 months.", type: "recommendation" },
  { t: 620, title: "Pricing discussion", summary: "Capacitor $285, contactor $228, bundled at $445. Financing (12-mo 0%) and 15% membership discount presented.", type: "pricing" },
  { t: 782, title: "Customer objection", summary: "Customer questions $445 against $20 online part price. Technician explains licensed install, warranty, and compressor risk.", type: "objection" },
  { t: 880, title: "Upsell opportunity", summary: "Membership plan presented: repair drops to ~$378 with twice-yearly tune-ups on both systems. Customer receptive.", type: "upsell" },
  { t: 1180, title: "Follow-up scheduled", summary: "Bundle repair approved with membership. Leak search + blower inspection at first tune-up; replacement consult call in two weeks.", type: "follow_up" },
];

export const FINDING_TEMPLATES: FindingTemplate[] = [
  { t: 34, category: "customer_concern", label: "Second unit symptom reported", detail: "Customer reports humming noise from the downstairs HVAC unit in addition to the primary complaint.", confidence: 0.94 },
  { t: 192, category: "part_mentioned", label: "Run capacitor (45µF)", detail: "Failed run capacitor identified — reading 11µF against a 45µF rating.", confidence: 0.97 },
  { t: 192, category: "relevant_moment", label: "Compressor verified healthy", detail: "Technician confirms compressor passes testing, framing repair vs. replace.", confidence: 0.9 },
  { t: 232, category: "part_mentioned", label: "Contactor (pitted contacts)", detail: "Contactor showing pitting; preemptive replacement recommended.", confidence: 0.93 },
  { t: 465, category: "relevant_moment", label: "Bundled repair proposed", detail: "Same-visit capacitor + contactor replacement proposed (~45 min).", confidence: 0.91 },
  { t: 547, category: "follow_up_needed", label: "Downstairs blower inspection", detail: "Blower motor bearing wear suspected on second system; inspect within 1–2 months.", confidence: 0.88 },
  { t: 620, category: "pricing_discussion", label: "Repair pricing presented", detail: "$285 capacitor / $228 contactor / $445 bundle quoted with financing options.", confidence: 0.96 },
  { t: 700, category: "pricing_discussion", label: "Financing requested", detail: "Customer explicitly asked about payment plans or financing.", confidence: 0.95 },
  { t: 34, category: "follow_up_needed", label: "Refrigerant leak search", detail: "System slightly low on charge; leak search deferred to next maintenance visit.", confidence: 0.85 },
  { t: 880, category: "relevant_moment", label: "Membership plan accepted", detail: "Membership discount applied; repair total drops to ~$378.", confidence: 0.9 },
  { t: 990, category: "relevant_moment", label: "Replacement roadmap raised", detail: "Replacement consult discussed for aging 11-year-old systems; customer open to a quote.", confidence: 0.87 },
  { t: 1180, category: "follow_up_needed", label: "Replacement consult call", detail: "Office to call in two weeks to schedule a comfort advisor visit.", confidence: 0.92 },
];

export const OPPORTUNITY_TEMPLATES: OpportunityTemplate[] = [
  { t: 34, title: "Customer mentioned second HVAC unit also having issues", description: "Downstairs unit humming — likely blower motor bearing wear. Inspection recommended within 1–2 months. Strong candidate for a scheduled service visit.", confidence: 0.93, estimated_value: 850 },
  { t: 880, title: "Technician recommended maintenance plan", description: "Membership plan presented and accepted on-site; 15% repair discount applied. Ensure enrollment is processed and first tune-up scheduled.", confidence: 0.96, estimated_value: 348 },
  { t: 192, title: "Possible capacitor replacement discussed", description: "Run capacitor replaced same-visit as part of $445 bundle with contactor. Verify invoice reflects bundle pricing.", confidence: 0.97, estimated_value: 445 },
  { t: 700, title: "Customer asked about financing", description: "Customer asked about payment plans after recent roof expense. 12-month 0% financing presented — flag for CSR follow-up on replacement quote financing.", confidence: 0.95, estimated_value: 0 },
];

// ---------------------------------------------------------------------------
// Materialization
// ---------------------------------------------------------------------------

export interface MaterializedIntelligence {
  segments: TranscriptSegment[];
  chapters: AIChapter[];
  findings: AIFinding[];
  opportunities: Opportunity[];
}

/**
 * Produce concrete records from the template for a given call session.
 * Timestamps are scaled to `durationSeconds` so short live recordings still
 * get a coherent, fully navigable timeline.
 */
export function materializeTemplate(params: {
  tenantId: string;
  jobId: string;
  callSessionId: string;
  durationSeconds: number;
  idPrefix: string;
}): MaterializedIntelligence {
  const { tenantId, jobId, callSessionId, durationSeconds, idPrefix } = params;
  const scale = Math.max(durationSeconds, 1) / TEMPLATE_DURATION_SECONDS;
  const at = (t: number) => Math.round(t * scale);

  const findings: AIFinding[] = FINDING_TEMPLATES.map((f, i) => ({
    id: `${idPrefix}_finding_${i}`,
    tenant_id: tenantId,
    call_session_id: callSessionId,
    category: f.category,
    label: f.label,
    detail: f.detail,
    timestamp_seconds: at(f.t),
    confidence: f.confidence,
  }));

  const segments: TranscriptSegment[] = SEGMENT_TEMPLATES.map((s, i) => ({
    id: `${idPrefix}_seg_${i}`,
    tenant_id: tenantId,
    call_session_id: callSessionId,
    sequence: i,
    timestamp_seconds: at(s.t),
    speaker: s.speaker,
    text: s.text,
    finding_ids: (s.findings ?? []).map((fi) => `${idPrefix}_finding_${fi}`),
  }));

  const chapters: AIChapter[] = CHAPTER_TEMPLATES.map((c, i) => ({
    id: `${idPrefix}_chapter_${i}`,
    call_session_id: callSessionId,
    title: c.title,
    timestamp_seconds: at(c.t),
    summary: c.summary,
    type: c.type,
  }));

  const opportunities: Opportunity[] = OPPORTUNITY_TEMPLATES.map((o, i) => ({
    id: `${idPrefix}_opp_${i}`,
    tenant_id: tenantId,
    job_id: jobId,
    call_session_id: callSessionId,
    title: o.title,
    description: o.description,
    timestamp_seconds: at(o.t),
    confidence: o.confidence,
    status: "new",
    estimated_value: o.estimated_value,
  }));

  return { segments, chapters, findings, opportunities };
}

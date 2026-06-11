/**
 * FieldCall Capture — core domain model.
 *
 * Every record carries `tenant_id` so the data layer can be swapped for
 * Supabase (with row-level security keyed on tenant) without reshaping
 * application code.
 */

// ---------------------------------------------------------------------------
// Roles & tenancy
// ---------------------------------------------------------------------------

export type Role = "technician" | "csr" | "manager" | "admin";

export interface Tenant {
  id: string;
  name: string;
  timezone: string;
  created_at: string;
}

export interface User {
  id: string;
  tenant_id: string;
  name: string;
  email: string;
  role: Role;
  avatar_initials: string;
  active: boolean;
}

export interface Technician {
  id: string;
  tenant_id: string;
  user_id: string;
  name: string;
  trade: Trade;
  phone: string;
  truck_number: string;
  avatar_initials: string;
  /** Last known GPS fix reported by the device. */
  last_gps?: GpsFix;
}

export interface GpsFix {
  latitude: number;
  longitude: number;
  accuracy_meters: number;
  captured_at: string;
  source: "device" | "simulated";
}

// ---------------------------------------------------------------------------
// Jobs & customers (ServiceTitan-shaped)
// ---------------------------------------------------------------------------

export type Trade = "hvac" | "plumbing" | "electrical" | "garage_door";

export type JobStatus =
  | "scheduled"
  | "dispatched"
  | "in_progress"
  | "completed"
  | "canceled";

export interface Customer {
  id: string;
  tenant_id: string;
  service_titan_customer_id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  member_status: "member" | "non_member";
  lifetime_value: number;
  notes: string;
}

export interface Job {
  id: string;
  tenant_id: string;
  service_titan_job_id: string;
  customer_id: string;
  technician_id: string;
  trade: Trade;
  status: JobStatus;
  scheduled_start: string;
  scheduled_end: string;
  address: string;
  /** WGS84 rooftop / parcel pin (geocoded from address). */
  latitude: number;
  longitude: number;
  /** On-site geofence radius; defaults to 80 ft when omitted. */
  geofence_radius_feet?: number;
  job_summary: string;
  job_type: string;
  priority: "normal" | "high" | "emergency";
}

// ---------------------------------------------------------------------------
// On-site sessions (GPS verification)
// ---------------------------------------------------------------------------

export type OnSiteSessionStatus =
  | "pending"
  | "verified_on_site"
  | "active_recording"
  | "completed"
  | "flagged";

export interface VerificationSignals {
  gps_within_geofence: boolean;
  distance_feet: number | null;
  dwell_satisfied: boolean;
  dwell_seconds_observed: number;
  schedule_match: boolean;
  manual_override: boolean;
  override_reason?: string;
  gps_source: "device" | "simulated" | "unavailable";
}

export interface OnSiteSession {
  id: string;
  tenant_id: string;
  job_id: string;
  technician_id: string;
  status: OnSiteSessionStatus;
  arrival_latitude: number | null;
  arrival_longitude: number | null;
  geofence_radius_feet: number;
  dwell_seconds_required: number;
  arrived_at: string | null;
  recording_started_at: string | null;
  completed_at: string | null;
  verification_signals: VerificationSignals;
}

// ---------------------------------------------------------------------------
// Call / recording sessions
// ---------------------------------------------------------------------------

export type CallSource =
  | "ride_along_recording"
  | "controlled_call_bridge"
  | "twilio_phone_ride_along"
  | "manual_upload";

export type CallSessionStatus =
  | "recording"
  | "paused"
  | "processing"
  | "completed"
  | "failed";

export type PipelineStatus = "pending" | "processing" | "completed" | "failed";

export interface CallSession {
  id: string;
  tenant_id: string;
  job_id: string;
  technician_id: string;
  source: CallSource;
  status: CallSessionStatus;
  started_at: string;
  ended_at: string | null;
  /** Object URL / remote URL of the captured audio, when real audio exists. */
  recording_url: string | null;
  /** Live Twilio outbound leg for phone ride-along capture. */
  twilio_call_sid?: string | null;
  transcript_status: PipelineStatus;
  ai_status: PipelineStatus;
  duration_seconds: number;
  /** True when this session was produced by simulated-recording fallback. */
  simulated: boolean;
  /** Quick notes captured by the technician during the ride-along. */
  notes: CallNote[];
  needs_review: boolean;
  reviewed_at: string | null;
}

export interface CallNote {
  id: string;
  timestamp_seconds: number;
  text: string;
  created_at: string;
}

export interface AudioSegment {
  id: string;
  tenant_id: string;
  call_session_id: string;
  sequence: number;
  start_seconds: number;
  end_seconds: number;
  storage_key: string;
  mime_type: string;
  size_bytes: number;
}

// ---------------------------------------------------------------------------
// Transcript & AI intelligence
// ---------------------------------------------------------------------------

export type SpeakerLabel = "technician" | "customer" | "unknown";

export interface TranscriptSegment {
  id: string;
  tenant_id: string;
  call_session_id: string;
  sequence: number;
  timestamp_seconds: number;
  speaker: SpeakerLabel;
  text: string;
  /** IDs of AIFindings anchored to this segment (drives highlighting). */
  finding_ids: string[];
}

export type ChapterType =
  | "diagnosis"
  | "pricing"
  | "objection"
  | "recommendation"
  | "upsell"
  | "follow_up"
  | "customer_concern"
  | "close";

export interface AIChapter {
  id: string;
  call_session_id: string;
  title: string;
  timestamp_seconds: number;
  summary: string;
  type: ChapterType;
}

export type FindingCategory =
  | "relevant_moment"
  | "part_mentioned"
  | "pricing_discussion"
  | "follow_up_needed"
  | "customer_concern"
  | "compliance";

export interface AIFinding {
  id: string;
  tenant_id: string;
  call_session_id: string;
  category: FindingCategory;
  label: string;
  detail: string;
  timestamp_seconds: number;
  confidence: number;
}

export type OpportunityStatus = "new" | "reviewed" | "dismissed" | "converted";

export interface Opportunity {
  id: string;
  tenant_id: string;
  job_id: string;
  call_session_id: string;
  title: string;
  description: string;
  timestamp_seconds: number;
  confidence: number;
  status: OpportunityStatus;
  estimated_value: number;
}

// ---------------------------------------------------------------------------
// Audit log
// ---------------------------------------------------------------------------

export type AuditEventType =
  | "location_check"
  | "on_site_verification"
  | "recording_started"
  | "recording_stopped"
  | "transcript_viewed"
  | "opportunity_reviewed"
  | "manual_override_used"
  | "integration_sync"
  | "twilio_on_site_call"
  | "demo_reset";

export interface AuditEvent {
  id: string;
  tenant_id: string;
  type: AuditEventType;
  actor_user_id: string;
  actor_role: Role;
  job_id?: string;
  call_session_id?: string;
  on_site_session_id?: string;
  detail: string;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Integration placeholders
// ---------------------------------------------------------------------------

export interface IntegrationStatus {
  provider: "servicetitan" | "twilio";
  state: "connected_demo" | "connected" | "disconnected" | "error";
  last_sync_at: string | null;
  counts: Record<string, number>;
}

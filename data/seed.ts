import type {
  AuditEvent,
  CallSession,
  Customer,
  Job,
  OnSiteSession,
  Opportunity,
  Technician,
  Tenant,
  User,
} from "@/types";
import { materializeTemplate, TEMPLATE_DURATION_SECONDS } from "./transcriptTemplate";

export const TENANT_ID = "demo_service_company";

/** ISO timestamp for today at a given local hour/minute. */
function todayAt(hours: number, minutes = 0): string {
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

function minutesAgo(mins: number): string {
  return new Date(Date.now() - mins * 60_000).toISOString();
}

export const tenant: Tenant = {
  id: TENANT_ID,
  name: "Demo Service Company",
  timezone: "America/Chicago",
  created_at: "2025-11-02T15:00:00.000Z",
};

export const users: User[] = [
  { id: "user_marcus", tenant_id: TENANT_ID, name: "Marcus Webb", email: "marcus@demoservice.co", role: "technician", avatar_initials: "MW", active: true },
  { id: "user_dana", tenant_id: TENANT_ID, name: "Dana Reyes", email: "dana@demoservice.co", role: "technician", avatar_initials: "DR", active: true },
  { id: "user_theo", tenant_id: TENANT_ID, name: "Theo Lindqvist", email: "theo@demoservice.co", role: "technician", avatar_initials: "TL", active: true },
  { id: "user_priya", tenant_id: TENANT_ID, name: "Priya Natarajan", email: "priya@demoservice.co", role: "csr", avatar_initials: "PN", active: true },
  { id: "user_elena", tenant_id: TENANT_ID, name: "Elena Vasquez", email: "elena@demoservice.co", role: "manager", avatar_initials: "EV", active: true },
  { id: "user_sam", tenant_id: TENANT_ID, name: "Sam Okafor", email: "sam@demoservice.co", role: "admin", avatar_initials: "SO", active: true },
];

export const technicians: Technician[] = [
  {
    id: "tech_marcus", tenant_id: TENANT_ID, user_id: "user_marcus", name: "Marcus Webb",
    trade: "hvac", phone: "(512) 555-0119", truck_number: "T-14", avatar_initials: "MW",
    last_gps: { latitude: 30.2747, longitude: -97.7404, accuracy_meters: 8, captured_at: minutesAgo(3), source: "simulated" },
  },
  {
    id: "tech_dana", tenant_id: TENANT_ID, user_id: "user_dana", name: "Dana Reyes",
    trade: "plumbing", phone: "(512) 555-0142", truck_number: "T-07", avatar_initials: "DR",
    last_gps: { latitude: 30.3079, longitude: -97.7561, accuracy_meters: 12, captured_at: minutesAgo(11), source: "simulated" },
  },
  {
    id: "tech_theo", tenant_id: TENANT_ID, user_id: "user_theo", name: "Theo Lindqvist",
    trade: "electrical", phone: "(512) 555-0177", truck_number: "T-22", avatar_initials: "TL",
    last_gps: { latitude: 30.2415, longitude: -97.7687, accuracy_meters: 6, captured_at: minutesAgo(27), source: "simulated" },
  },
];

export const customers: Customer[] = [
  { id: "cust_holloway", tenant_id: TENANT_ID, service_titan_customer_id: "ST-C-88121", name: "Janet Holloway", phone: "(512) 555-0301", email: "janet.holloway@example.com", address: "1804 Brackenridge St, Austin, TX 78704", member_status: "non_member", lifetime_value: 1240, notes: "Two-system home. Prefers morning appointments." },
  { id: "cust_park", tenant_id: TENANT_ID, service_titan_customer_id: "ST-C-88436", name: "Daniel Park", phone: "(512) 555-0322", email: "dpark@example.com", address: "4512 Avenue G, Austin, TX 78751", member_status: "member", lifetime_value: 6830, notes: "Gold membership since 2023. Tankless water heater installed last spring." },
  { id: "cust_mercer", tenant_id: TENANT_ID, service_titan_customer_id: "ST-C-87990", name: "Alicia Mercer", phone: "(301) 555-0344", email: "alicia.m@example.com", address: "2961 Mozart Drive, Silver Spring, MD 20904", member_status: "non_member", lifetime_value: 410, notes: "First-time customer. Found via Google ads." },
  { id: "cust_nguyen", tenant_id: TENANT_ID, service_titan_customer_id: "ST-C-88502", name: "Bao Nguyen", phone: "(512) 555-0367", email: "bao.nguyen@example.com", address: "6004 Cameron Rd, Austin, TX 78723", member_status: "member", lifetime_value: 3115, notes: "Rental property owner — 3 properties on file." },
  { id: "cust_whitfield", tenant_id: TENANT_ID, service_titan_customer_id: "ST-C-88719", name: "Gloria Whitfield", phone: "(512) 555-0388", email: "gwhitfield@example.com", address: "901 W 30th St, Austin, TX 78705", member_status: "non_member", lifetime_value: 0, notes: "New construction punch list. Builder referral." },
];

export const jobs: Job[] = [
  {
    id: "job_8801", tenant_id: TENANT_ID, service_titan_job_id: "ST-J-204481",
    customer_id: "cust_holloway", technician_id: "tech_marcus", trade: "hvac",
    status: "in_progress", scheduled_start: todayAt(9, 0), scheduled_end: todayAt(11, 0),
    address: "1804 Brackenridge St, Austin, TX 78704", latitude: 30.2515, longitude: -97.7472,
    job_summary: "No-cool call: upstairs system blowing warm air since the weekend. Two-system home, units approx. 11 years old.",
    job_type: "No Cool — Diagnostic", priority: "high",
  },
  {
    id: "job_8802", tenant_id: TENANT_ID, service_titan_job_id: "ST-J-204502",
    customer_id: "cust_mercer", technician_id: "tech_marcus", trade: "hvac",
    status: "dispatched", scheduled_start: todayAt(13, 0), scheduled_end: todayAt(15, 0),
    // Pin: Montgomery County MD GIS PointAddress geocode (score 99.4)
    address: "2961 Mozart Drive, Silver Spring, MD 20904",
    latitude: 39.070701,
    longitude: -76.950099,
    geofence_radius_feet: 60,
    job_summary: "Seasonal tune-up requested after online booking. Customer mentioned weak airflow in back bedrooms.",
    job_type: "Maintenance — Tune-Up", priority: "normal",
  },
  {
    id: "job_8803", tenant_id: TENANT_ID, service_titan_job_id: "ST-J-204516",
    customer_id: "cust_whitfield", technician_id: "tech_marcus", trade: "hvac",
    status: "scheduled", scheduled_start: todayAt(16, 0), scheduled_end: todayAt(17, 30),
    address: "901 W 30th St, Austin, TX 78705", latitude: 30.2967, longitude: -97.7448,
    job_summary: "Builder punch list: verify zoning dampers and register balance on new install before closing walkthrough.",
    job_type: "Install QA — Punch List", priority: "normal",
  },
  {
    id: "job_8804", tenant_id: TENANT_ID, service_titan_job_id: "ST-J-204488",
    customer_id: "cust_park", technician_id: "tech_dana", trade: "plumbing",
    status: "in_progress", scheduled_start: todayAt(10, 0), scheduled_end: todayAt(12, 0),
    address: "4512 Avenue G, Austin, TX 78751", latitude: 30.3079, longitude: -97.7561,
    job_summary: "Member call: recurring slow drain in primary bath. Camera inspection authorized if snaking fails.",
    job_type: "Drain — Service", priority: "normal",
  },
  {
    id: "job_8805", tenant_id: TENANT_ID, service_titan_job_id: "ST-J-204529",
    customer_id: "cust_nguyen", technician_id: "tech_dana", trade: "plumbing",
    status: "scheduled", scheduled_start: todayAt(14, 30), scheduled_end: todayAt(16, 0),
    address: "6004 Cameron Rd, Austin, TX 78723", latitude: 30.3221, longitude: -97.6984,
    job_summary: "Rental unit B: water heater pilot won't stay lit. Tenant available after 2:30 PM.",
    job_type: "Water Heater — Repair", priority: "high",
  },
  {
    id: "job_8806", tenant_id: TENANT_ID, service_titan_job_id: "ST-J-204455",
    customer_id: "cust_nguyen", technician_id: "tech_theo", trade: "electrical",
    status: "completed", scheduled_start: todayAt(8, 0), scheduled_end: todayAt(9, 30),
    address: "6004 Cameron Rd, Austin, TX 78723", latitude: 30.3221, longitude: -97.6984,
    job_summary: "Rental unit A: tripping breaker on kitchen circuit. Replaced worn 20A breaker, verified load.",
    job_type: "Electrical — Repair", priority: "normal",
  },
];

// ---------------------------------------------------------------------------
// Demo call session #1 — completed HVAC ride-along with full AI intelligence
// ---------------------------------------------------------------------------

export const DEMO_CALL_ID = "call_demo_001";

const demoIntelligence = materializeTemplate({
  tenantId: TENANT_ID,
  jobId: "job_8801",
  callSessionId: DEMO_CALL_ID,
  durationSeconds: TEMPLATE_DURATION_SECONDS,
  idPrefix: "demo1",
});

export const callSessions: CallSession[] = [
  {
    id: DEMO_CALL_ID, tenant_id: TENANT_ID, job_id: "job_8801", technician_id: "tech_marcus",
    source: "ride_along_recording", status: "completed",
    started_at: minutesAgo(95), ended_at: minutesAgo(74),
    recording_url: null, transcript_status: "completed", ai_status: "completed",
    duration_seconds: TEMPLATE_DURATION_SECONDS, simulated: true,
    notes: [
      { id: "note_d1", timestamp_seconds: 240, text: "Cap reading 11/45 — photo taken", created_at: minutesAgo(91) },
      { id: "note_d2", timestamp_seconds: 1050, text: "Customer open to replacement quote", created_at: minutesAgo(78) },
    ],
    needs_review: true, reviewed_at: null,
  },
  {
    id: "call_demo_002", tenant_id: TENANT_ID, job_id: "job_8804", technician_id: "tech_dana",
    source: "ride_along_recording", status: "recording",
    started_at: minutesAgo(14), ended_at: null,
    recording_url: null, transcript_status: "pending", ai_status: "pending",
    duration_seconds: 0, simulated: true,
    notes: [], needs_review: false, reviewed_at: null,
  },
  {
    id: "call_demo_003", tenant_id: TENANT_ID, job_id: "job_8806", technician_id: "tech_theo",
    source: "controlled_call_bridge", status: "completed",
    started_at: minutesAgo(380), ended_at: minutesAgo(371),
    recording_url: null, transcript_status: "completed", ai_status: "processing",
    duration_seconds: 540, simulated: true,
    notes: [], needs_review: true, reviewed_at: null,
  },
];

export const onSiteSessions: OnSiteSession[] = [
  {
    id: "oss_demo_001", tenant_id: TENANT_ID, job_id: "job_8801", technician_id: "tech_marcus",
    status: "completed",
    arrival_latitude: 30.25153,
    arrival_longitude: -97.74716,
    geofence_radius_feet: 250, dwell_seconds_required: 20,
    arrived_at: minutesAgo(101), recording_started_at: minutesAgo(95), completed_at: minutesAgo(73),
    verification_signals: {
      gps_within_geofence: true, distance_feet: 42, dwell_satisfied: true,
      dwell_seconds_observed: 24, schedule_match: true, manual_override: false,
      gps_source: "simulated",
    },
  },
  {
    id: "oss_demo_002", tenant_id: TENANT_ID, job_id: "job_8804", technician_id: "tech_dana",
    status: "active_recording",
    arrival_latitude: 30.30794, arrival_longitude: -97.75607,
    geofence_radius_feet: 250, dwell_seconds_required: 20,
    arrived_at: minutesAgo(22), recording_started_at: minutesAgo(14), completed_at: null,
    verification_signals: {
      gps_within_geofence: true, distance_feet: 88, dwell_satisfied: true,
      dwell_seconds_observed: 31, schedule_match: true, manual_override: false,
      gps_source: "simulated",
    },
  },
];

export const transcriptSegments = demoIntelligence.segments;
export const aiChapters = demoIntelligence.chapters;
export const aiFindings = demoIntelligence.findings;

export const opportunities: Opportunity[] = [
  ...demoIntelligence.opportunities,
  {
    id: "opp_theo_1", tenant_id: TENANT_ID, job_id: "job_8806", call_session_id: "call_demo_003",
    title: "Panel upgrade discussed for rental property",
    description: "Aging Zinsco-style panel flagged during breaker replacement. Owner manages 3 rentals — strong multi-property upgrade candidate.",
    timestamp_seconds: 312, confidence: 0.84, status: "reviewed", estimated_value: 3200,
  },
];

export const auditEvents: AuditEvent[] = [
  { id: "audit_s1", tenant_id: TENANT_ID, type: "integration_sync", actor_user_id: "user_sam", actor_role: "admin", detail: "ServiceTitan demo sync completed: 6 jobs, 3 technicians, 5 customers.", created_at: minutesAgo(180) },
  { id: "audit_s2", tenant_id: TENANT_ID, type: "location_check", actor_user_id: "user_marcus", actor_role: "technician", job_id: "job_8801", detail: "Location check: 42 ft from job site (simulated GPS).", created_at: minutesAgo(101) },
  { id: "audit_s3", tenant_id: TENANT_ID, type: "on_site_verification", actor_user_id: "user_marcus", actor_role: "technician", job_id: "job_8801", on_site_session_id: "oss_demo_001", detail: "On-site session verified: within 250 ft geofence, dwell satisfied, schedule match.", created_at: minutesAgo(100) },
  { id: "audit_s4", tenant_id: TENANT_ID, type: "recording_started", actor_user_id: "user_marcus", actor_role: "technician", job_id: "job_8801", call_session_id: DEMO_CALL_ID, detail: "Ride-along recording started (simulated capture).", created_at: minutesAgo(95) },
  { id: "audit_s5", tenant_id: TENANT_ID, type: "recording_stopped", actor_user_id: "user_marcus", actor_role: "technician", job_id: "job_8801", call_session_id: DEMO_CALL_ID, detail: "Ride-along recording stopped after 21m 20s.", created_at: minutesAgo(74) },
  { id: "audit_s6", tenant_id: TENANT_ID, type: "recording_started", actor_user_id: "user_dana", actor_role: "technician", job_id: "job_8804", call_session_id: "call_demo_002", detail: "Ride-along recording started (simulated capture).", created_at: minutesAgo(14) },
  { id: "audit_s7", tenant_id: TENANT_ID, type: "opportunity_reviewed", actor_user_id: "user_priya", actor_role: "csr", job_id: "job_8806", call_session_id: "call_demo_003", detail: "Opportunity \"Panel upgrade discussed for rental property\" marked reviewed.", created_at: minutesAgo(60) },
];

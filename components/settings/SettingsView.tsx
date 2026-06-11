"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { can, ROLE_LABELS } from "@/lib/rbac";
import { formatDateTime, formatRelative } from "@/lib/format";
import { getIntegrationStatus } from "@/services/serviceTitan";
import { getBridgeIntegrationStatus } from "@/services/callBridge";
import { TwilioOnSiteSettings } from "./TwilioOnSiteSettings";
import { clearAudioBlobs } from "@/lib/audioStore";
import { useToast } from "@/components/Toast";
import { Avatar, Badge, Button, Card, SectionLabel } from "@/components/ui";

export function SettingsView() {
  const { state, hydrated, resetDemo } = useStore();
  const { toast } = useToast();
  const [resetting, setResetting] = useState(false);

  const st = getIntegrationStatus();
  const bridge = getBridgeIntegrationStatus();
  const canManage = can(state.role, "settings.manage");
  const canViewAudit = can(state.role, "audit.view");

  if (!hydrated) return null;

  const handleReset = async () => {
    setResetting(true);
    await clearAudioBlobs();
    resetDemo();
    setResetting(false);
    toast("success", "Demo data reset", "All sessions, calls, and opportunities restored to seed state.");
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-xl font-bold tracking-tight">Settings</h1>
        <p className="text-xs text-muted">Tenant, team, and integration configuration</p>
      </div>

      {/* Tenant */}
      <Card className="p-4">
        <SectionLabel>Tenant</SectionLabel>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ember-soft font-display text-lg font-bold text-ember">
            D
          </div>
          <div>
            <p className="font-display text-base font-bold">Demo Service Company</p>
            <p className="font-mono text-[11px] text-faint">tenant_id: demo_service_company</p>
          </div>
          <div className="ml-auto text-right text-[11px] text-faint">
            <p>Timezone: America/Chicago</p>
            <p>All records carry tenant_id for future row-level isolation</p>
          </div>
        </div>
      </Card>

      {/* Users */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <SectionLabel>Team</SectionLabel>
          <span className="text-[11px] text-faint">{state.users.length} users</span>
        </div>
        <ul className="divide-y divide-line/60">
          {state.users.map((u) => (
            <li key={u.id} className="flex items-center gap-3 px-4 py-3">
              <Avatar initials={u.avatar_initials} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold">{u.name}</p>
                <p className="truncate text-[11px] text-faint">{u.email}</p>
              </div>
              <Badge tone={u.role === "admin" ? "ember" : u.role === "manager" ? "info" : "neutral"}>
                {ROLE_LABELS[u.role]}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>

      <TwilioOnSiteSettings />

      {/* Integrations */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <SectionLabel>ServiceTitan</SectionLabel>
            <Badge tone="verify">Connected: Demo Mode</Badge>
          </div>
          <div className="mt-3 space-y-2 text-xs">
            <IntegrationRow label="Last sync" value={st.last_sync_at ? `${formatDateTime(st.last_sync_at)} (${formatRelative(st.last_sync_at)})` : "Never"} />
            <IntegrationRow label="Jobs synced" value={String(st.counts.jobs_synced)} />
            <IntegrationRow label="Technicians synced" value={String(st.counts.technicians_synced)} />
            <IntegrationRow label="Customers synced" value={String(st.counts.customers_synced)} />
          </div>
          <p className="mt-3 rounded-lg bg-raised px-3 py-2 text-[11px] leading-relaxed text-faint">
            Production uses <span className="font-mono">SERVICETITAN_CLIENT_ID</span> /{" "}
            <span className="font-mono">SERVICETITAN_CLIENT_SECRET</span> (server-side OAuth). Demo
            mode serves seeded data through the same client interface.
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <SectionLabel>Twilio / Telnyx call bridge</SectionLabel>
            <Badge tone="neutral">Not connected</Badge>
          </div>
          <div className="mt-3 space-y-2 text-xs">
            <IntegrationRow label="Bridges created (demo)" value={String(bridge.counts.bridges_created)} />
            <IntegrationRow label="Recordings received (demo)" value={String(bridge.counts.recordings_received)} />
            <IntegrationRow label="Disclosure playback" value="Required on every bridge" />
          </div>
          <p className="mt-3 rounded-lg bg-raised px-3 py-2 text-[11px] leading-relaxed text-faint">
            Controlled call bridge dials both parties through{" "}
            <span className="font-mono">TWILIO_PHONE_NUMBER</span>, plays a recording disclosure,
            and posts recording webhooks back to the app. No credentials are configured in the MVP.
          </p>
        </Card>
      </div>

      {/* Audit log */}
      {canViewAudit && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <SectionLabel>Audit log</SectionLabel>
            <span className="text-[11px] text-faint">{state.auditEvents.length} events</span>
          </div>
          <ul className="max-h-80 divide-y divide-line/60 overflow-y-auto">
            {state.auditEvents.slice(0, 40).map((e) => (
              <li key={e.id} className="flex items-start gap-3 px-4 py-2.5">
                <span className="mt-1 font-mono text-[10px] uppercase text-faint">{e.type}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] leading-snug text-muted">{e.detail}</p>
                  <p className="mt-0.5 text-[10px] text-faint">
                    {ROLE_LABELS[e.actor_role]} · {formatRelative(e.created_at)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Danger zone */}
      <Card className="border-record/20 p-4">
        <SectionLabel className="text-record">Demo controls</SectionLabel>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-md text-xs leading-relaxed text-muted">
            Reset wipes local sessions, recordings, opportunities, and audit history back to the
            seeded demo state. {canManage ? "" : "Requires the Admin role."}
          </p>
          <Button variant="danger" size="md" onClick={handleReset} disabled={!canManage || resetting}>
            {resetting ? "Resetting…" : "Reset demo data"}
          </Button>
        </div>
      </Card>
    </div>
  );
}

function IntegrationRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-faint">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

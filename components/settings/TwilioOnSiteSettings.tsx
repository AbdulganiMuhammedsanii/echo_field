"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { formatPhoneDisplay } from "@/lib/phone";
import { resetArrivalVerification } from "@/lib/resetVerification";
import {
  getTechnicianPhone,
  isOnSiteCallEnabled,
  setOnSiteCallEnabled,
} from "@/lib/technicianPhone";
import { fetchTwilioStatus, type TwilioStatus } from "@/services/twilioOnSiteCall";
import { useToast } from "@/components/Toast";
import { Badge, Button, Card, SectionLabel } from "@/components/ui";

export function TwilioOnSiteSettings() {
  const { state, dispatch } = useStore();
  const { toast } = useToast();
  const [status, setStatus] = useState<TwilioStatus | null>(null);
  const [callEnabled, setCallEnabled] = useState(true);
  const [resetting, setResetting] = useState(false);

  const tech = state.technicians.find((t) => t.id === state.activeTechnicianId);
  const techPhone = tech ? getTechnicianPhone(tech.id) : null;

  useEffect(() => {
    setCallEnabled(isOnSiteCallEnabled());
    void fetchTwilioStatus().then(setStatus);
  }, []);

  const handleResetArrival = async () => {
    if (!tech) return;
    setResetting(true);
    const ok = await resetArrivalVerification(dispatch, tech.id);
    setResetting(false);
    toast(
      ok ? "success" : "warning",
      ok ? "Arrival verification reset" : "Partial reset",
      ok
        ? "You can auto-verify and receive another Twilio call for today's jobs."
        : "Local state cleared — restart dev server if server reset failed.",
    );
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <SectionLabel>Twilio on-site call</SectionLabel>
        <Badge tone={status?.configured ? "verify" : "warn"}>
          {status?.configured ? "Connected" : "Demo mode"}
        </Badge>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        When GPS verification passes (15s on site), Twilio automatically calls your signed-in
        mobile number. <span className="font-medium text-text">One call per job</span> until you
        reset below.
      </p>

      <div className="mt-3 space-y-2 text-xs">
        <Row
          label="Twilio caller ID"
          value={status?.from_number ? formatPhoneDisplay(status.from_number) : "Not set — add TWILIO_PHONE_NUMBER"}
        />
        <Row
          label="Your on-site number"
          value={techPhone ? formatPhoneDisplay(techPhone) : "Not set — open /technician to sign in"}
        />
        <Row label="API mode" value={status?.mode === "live" ? "Live outbound calls" : "Simulated (no credentials)"} />
      </div>

      <label className="mt-4 flex cursor-pointer items-center justify-between rounded-xl border border-line bg-raised px-3 py-2.5">
        <span className="text-xs font-medium">Call me when verified on site</span>
        <input
          type="checkbox"
          checked={callEnabled}
          onChange={(e) => {
            setCallEnabled(e.target.checked);
            setOnSiteCallEnabled(e.target.checked);
          }}
          className="h-4 w-4 accent-ember"
        />
      </label>

      <Button
        variant="secondary"
        size="md"
        className="mt-3 w-full"
        disabled={!tech || resetting}
        onClick={() => void handleResetArrival()}
      >
        {resetting ? "Resetting…" : "Reset arrival verification (test again)"}
      </Button>

      <p className="mt-3 rounded-lg bg-raised px-3 py-2 text-[11px] leading-relaxed text-faint">
        Server env (never exposed to browser):{" "}
        <span className="font-mono">TWILIO_ACCOUNT_SID</span>,{" "}
        <span className="font-mono">TWILIO_AUTH_TOKEN</span>,{" "}
        <span className="font-mono">TWILIO_PHONE_NUMBER</span>. Trial accounts must verify your
        mobile as a caller ID.
      </p>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0 text-faint">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

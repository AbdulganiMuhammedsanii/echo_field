"use client";

import { useState } from "react";
import { normalizeToE164, formatPhoneDisplay } from "@/lib/phone";
import { setTechnicianPhone } from "@/lib/technicianPhone";
import { Button, Card } from "@/components/ui";

export function PhoneSignIn({
  technicianId,
  technicianName,
  onComplete,
}: {
  technicianId: string;
  technicianName: string;
  onComplete: (e164: string) => void;
}) {
  const [raw, setRaw] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const e164 = normalizeToE164(raw);
    if (!e164) {
      setError("Enter a valid US mobile number (10 digits).");
      return;
    }
    setTechnicianPhone(technicianId, e164);
    onComplete(e164);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-bg/70 p-4 backdrop-blur-sm safe-top safe-bottom sm:items-center">
      <Card className="w-full max-w-md overflow-hidden animate-fade-up">
        <div className="border-b border-line bg-raised px-5 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-info-soft text-info">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect x="7" y="3" width="10" height="18" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="12" cy="18" r="1" fill="currentColor" />
            </svg>
          </div>
          <h2 className="mt-3 font-display text-lg font-bold">Sign in with your phone</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Hi {technicianName.split(" ")[0]} — enter the mobile number for this device. When
            you&apos;re GPS-verified on site,{" "}
            <span className="font-medium text-text">Twilio will call this number</span> to confirm
            your on-site session started.
          </p>
        </div>

        <div className="space-y-3 px-5 py-4">
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
              Your mobile number
            </span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="(301) 555-1234"
              value={raw}
              onChange={(e) => {
                setRaw(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              className="mt-1.5 h-12 w-full rounded-xl border border-line bg-bg px-4 text-base outline-none placeholder:text-faint focus:border-line-strong"
            />
          </label>
          {error && <p className="text-xs text-record">{error}</p>}
          <p className="text-[10px] leading-relaxed text-faint">
            Stored on this device only for the MVP. Production ties this to your user account via
            Supabase Auth phone sign-in.
          </p>
        </div>

        <div className="border-t border-line px-5 py-4">
          <Button variant="primary" size="lg" className="w-full" onClick={submit} disabled={!raw.trim()}>
            Save &amp; continue
          </Button>
        </div>
      </Card>
    </div>
  );
}

export function PhoneSignInSummary({
  e164,
  onChange,
}: {
  e164: string;
  onChange: () => void;
}) {
  return (
    <button
      onClick={onChange}
      className="flex w-full items-center justify-between rounded-xl border border-line bg-raised px-3 py-2 text-left text-xs"
    >
      <span className="text-faint">On-site call number</span>
      <span className="font-mono font-semibold text-text">{formatPhoneDisplay(e164)}</span>
    </button>
  );
}

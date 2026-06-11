"use client";

import { Button, Card } from "@/components/ui";

export function LocationConsent({
  onEnable,
  enabling,
  isNativeShell,
  onOpenSettings,
}: {
  onEnable: () => void;
  enabling: boolean;
  isNativeShell?: boolean;
  onOpenSettings?: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-bg/70 p-4 backdrop-blur-sm safe-top safe-bottom sm:items-center">
      <Card className="w-full max-w-md overflow-hidden animate-fade-up">
        <div className="border-b border-line bg-raised px-5 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-verify-soft text-verify">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M12 21s7-6.6 7-12a7 7 0 1 0-14 0c0 5.4 7 12 7 12z" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </div>
          <h2 className="mt-3 font-display text-lg font-bold">Keep location active</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            FieldCall uses your GPS to verify job-site arrival and trigger your on-site call.
            {isNativeShell
              ? " Choose Always Allow so verification works while the app is in the background."
              : " Allow once — we track while the app is open."}
          </p>
        </div>

        <ul className="space-y-2.5 px-5 py-4 text-[13px] leading-relaxed text-muted">
          <li className="flex gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-verify" />
            Auto-verifies when you&apos;re within range for 15 seconds
          </li>
          <li className="flex gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-verify" />
            Twilio calls your phone when verification completes
          </li>
          {isNativeShell && (
            <li className="flex gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warn" />
              <span>
                <span className="font-medium text-warn">Required:</span> tap{" "}
                <span className="font-medium text-text">Always Allow</span> on the iOS system
                prompt (not only While Using).
              </span>
            </li>
          )}
        </ul>

        <div className="space-y-2 border-t border-line px-5 py-4">
          <Button variant="verify" size="lg" className="w-full" onClick={onEnable} disabled={enabling}>
            {enabling ? "Requesting permission…" : "Allow Location Access"}
          </Button>
          {isNativeShell && onOpenSettings && (
            <Button variant="ghost" size="md" className="w-full" onClick={onOpenSettings}>
              Open iOS Settings
            </Button>
          )}
          <p className="text-center text-[10px] leading-relaxed text-faint">
            {isNativeShell
              ? "Settings → FieldCall Capture → Location → Always"
              : "Settings → Safari → Location"}
          </p>
        </div>
      </Card>
    </div>
  );
}

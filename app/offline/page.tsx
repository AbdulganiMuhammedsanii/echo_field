import Link from "next/link";
import type { Metadata } from "next";
import { Logo } from "@/components/AppNav";

export const metadata: Metadata = {
  title: "Offline",
};

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center safe-top safe-bottom">
      <Logo size={44} />
      <h1 className="mt-5 font-display text-xl font-bold">You&apos;re offline</h1>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
        FieldCall Capture works offline once loaded — your sessions, notes, and recordings are
        saved on this device. This page wasn&apos;t cached yet.
      </p>
      <Link
        href="/technician"
        className="mt-6 inline-flex h-11 items-center rounded-xl border border-line-strong bg-raised px-5 text-sm font-semibold transition-colors hover:bg-overlay"
      >
        Open technician app
      </Link>
    </div>
  );
}

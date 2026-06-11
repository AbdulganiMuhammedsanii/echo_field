import Link from "next/link";
import { Logo } from "@/components/AppNav";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center safe-top safe-bottom">
      <Logo size={44} />
      <p className="mt-5 font-mono text-xs text-faint">404</p>
      <h1 className="mt-1 font-display text-xl font-bold">Page not found</h1>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
        That route doesn&apos;t exist in this MVP. Head back to the dashboard or the technician app.
      </p>
      <div className="mt-6 flex gap-2">
        <Link
          href="/dashboard"
          className="inline-flex h-11 items-center rounded-xl bg-ember px-5 text-sm font-semibold text-[#1a0d06] transition-colors hover:bg-ember-bright"
        >
          Dashboard
        </Link>
        <Link
          href="/technician"
          className="inline-flex h-11 items-center rounded-xl border border-line-strong bg-raised px-5 text-sm font-semibold transition-colors hover:bg-overlay"
        >
          Technician app
        </Link>
      </div>
    </div>
  );
}

import Link from "next/link";
import type { Metadata } from "next";
import { Logo } from "@/components/AppNav";

export const metadata: Metadata = {
  title: "EchoField — Field operations intelligence",
};

const PILLARS = [
  {
    title: "GPS-verified arrival",
    body: "Geofence checks, dwell timing, and schedule matching confirm the technician is actually standing at the job before a session can begin.",
    accent: "text-verify",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <path d="M12 21s7-6.6 7-12a7 7 0 1 0-14 0c0 5.4 7 12 7 12z" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    title: "Ride-along capture",
    body: "One tap starts a disclosed, foreground recording of the on-site conversation — pause, resume, and drop timestamped notes without leaving the job.",
    accent: "text-record",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.6" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "AI call intelligence",
    body: "Every session becomes a navigable transcript with chapters, detected moments, pricing discussions, and revenue opportunities your CSRs can act on.",
    accent: "text-ember",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M18.5 15.5l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    ),
  },
];

const CHAPTERS = [
  { t: "00:34", label: "Customer explains problem", tone: "bg-info" },
  { t: "03:12", label: "Technician diagnosis", tone: "bg-verify" },
  { t: "10:20", label: "Pricing discussion", tone: "bg-warn" },
  { t: "16:30", label: "Upsell opportunity", tone: "bg-ember" },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh">
      <header className="safe-top">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Logo />
            <span className="font-display text-sm font-bold tracking-tight text-text">
              Echo<span className="text-ember">Field</span>
            </span>
          </div>
          <nav className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-muted transition-colors hover:text-text"
            >
              Dashboard
            </Link>
            <Link
              href="/technician"
              className="rounded-full bg-ember px-5 py-2 text-[13px] font-semibold text-white shadow-[0_2px_8px_rgba(61,111,217,0.28)] transition-all hover:bg-ember-bright"
            >
              Open technician app
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 lg:px-8">
        {/* Hero */}
        <section className="grid items-center gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
          <div className="animate-fade-up">
            <p className="text-overline inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-verify animate-blink" />
              Private MVP · Demo Service Company
            </p>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Every job site visit,
              <br />
              <span className="text-ember">verified, captured,</span>
              <br />
              and understood.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted">
              EchoField confirms your technician is on site with GPS, records the
              ride-along conversation with consent, and turns it into transcripts, AI chapters,
              and revenue opportunities — all wired into your job workflow.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/technician"
                className="inline-flex h-12 items-center rounded-full bg-ember px-6 text-sm font-semibold text-white shadow-[0_2px_12px_rgba(61,111,217,0.3)] transition-all hover:bg-ember-bright"
              >
                Technician app →
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex h-12 items-center rounded-full border border-line-strong bg-surface px-6 text-sm font-semibold transition-colors hover:bg-raised"
              >
                Operations dashboard
              </Link>
            </div>
            <p className="mt-6 text-xs text-faint">
              MVP records foreground ride-along audio only, with disclosure. No background call
              capture — ever.
            </p>
          </div>

          {/* Hero visual: faux call review card */}
          <div className="relative animate-fade-up" style={{ animationDelay: "120ms" }}>
            <div className="absolute -inset-6 rounded-[2rem] bg-ember/5 blur-2xl" aria-hidden />
            <div className="relative rounded-2xl border border-line bg-surface p-5 shadow-pop">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">
                    Ride-along · ST-J-204481
                  </p>
                  <p className="mt-0.5 font-display text-sm font-bold">
                    No Cool — Diagnostic · Janet Holloway
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-verify/25 bg-verify-soft px-2.5 py-0.5 text-[11px] font-semibold text-verify">
                  Verified on site
                </span>
              </div>

              <div className="mt-4 flex h-14 items-end gap-[3px] overflow-hidden rounded-xl border border-line bg-bg px-3 py-2">
                {Array.from({ length: 56 }).map((_, i) => (
                  <span
                    key={i}
                    className={`w-1 rounded-full ${i < 38 ? "bg-ember/80" : "bg-raised"}`}
                    style={{ height: `${18 + Math.abs(Math.sin(i * 1.7)) * 78}%` }}
                  />
                ))}
              </div>

              <div className="mt-4 space-y-2">
                {CHAPTERS.map((c) => (
                  <div
                    key={c.t}
                    className="flex items-center gap-3 rounded-xl border border-line bg-raised px-3 py-2"
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${c.tone}`} />
                    <span className="font-mono text-[11px] text-faint">{c.t}</span>
                    <span className="text-xs font-medium">{c.label}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-ember/25 bg-ember-soft px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ember">
                  Opportunity detected
                </p>
                <p className="mt-1 text-xs font-medium leading-snug">
                  Customer mentioned second HVAC unit also having issues — est. $850
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Pillars */}
        <section className="grid gap-4 border-t border-line py-16 sm:grid-cols-3">
          {PILLARS.map((p, i) => (
            <div
              key={p.title}
              className="rounded-2xl border border-line bg-surface p-6 animate-fade-up"
              style={{ animationDelay: `${i * 90}ms` }}
            >
              <div className={`${p.accent}`}>{p.icon}</div>
              <h3 className="mt-4 font-display text-base font-bold">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{p.body}</p>
            </div>
          ))}
        </section>

        {/* How it works */}
        <section className="border-t border-line py-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">
            How a session flows
          </p>
          <div className="mt-6 grid gap-3 md:grid-cols-5">
            {[
              "Technician arrives at job",
              "GPS + geofence + dwell verify on-site",
              "Ride-along recording with disclosure",
              "Transcript, chapters & findings generated",
              "CSRs review opportunities in dashboard",
            ].map((step, i) => (
              <div key={step} className="relative rounded-2xl border border-line bg-surface p-4">
                <span className="font-mono text-xs font-semibold text-ember">0{i + 1}</span>
                <p className="mt-2 text-[13px] font-medium leading-snug">{step}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 lg:px-8">
          <p className="text-xs text-faint">
            EchoField · Private MVP · Demo Service Company
          </p>
          <div className="flex gap-4 text-xs text-muted">
            <Link href="/technician" className="hover:text-text">Technician</Link>
            <Link href="/dashboard" className="hover:text-text">Dashboard</Link>
            <Link href="/settings" className="hover:text-text">Settings</Link>
          </div>
        </div>
        <div className="safe-bottom" />
      </footer>
    </div>
  );
}

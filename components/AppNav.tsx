"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RoleSwitcher } from "@/components/RoleSwitcher";

const LINKS = [
  { href: "/dashboard", label: "Operations" },
  { href: "/technician", label: "Technician" },
  { href: "/settings", label: "Settings" },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-surface/85 backdrop-blur-xl safe-top shadow-[0_1px_0_rgba(255,255,255,0.8)_inset]">
      <div className="mx-auto flex h-[3.75rem] max-w-[1440px] items-center gap-4 px-4 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo />
          <span className="hidden font-display text-sm font-bold tracking-tight text-text sm:block">
            Echo<span className="text-ember">Field</span>
          </span>
        </Link>

        <nav className="ml-1 flex items-center gap-0.5 rounded-full border border-line bg-raised/60 p-1">
          {LINKS.map((link) => {
            const active =
              link.href === "/dashboard"
                ? pathname.startsWith("/dashboard")
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all ${
                  active
                    ? "bg-surface text-text shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
                    : "text-muted hover:text-text"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <span className="hidden items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-[11px] font-medium text-muted md:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-verify" />
            Demo Service Co.
          </span>
          <RoleSwitcher />
        </div>
      </div>
    </header>
  );
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect width="32" height="32" rx="9" fill="#3d6fd9" />
      <rect width="32" height="32" rx="9" stroke="rgba(255,255,255,0.2)" />
      <path d="M16 7c-3.6 0-6.5 2.8-6.5 6.3 0 4.6 6.5 11.2 6.5 11.2s6.5-6.6 6.5-11.2C22.5 9.8 19.6 7 16 7z" fill="#ffffff" opacity="0.95" />
      <rect x="11" y="13" width="2" height="4" rx="1" fill="#3d6fd9" />
      <rect x="15" y="11" width="2" height="8" rx="1" fill="#3d6fd9" />
      <rect x="19" y="14" width="2" height="3" rx="1" fill="#3d6fd9" />
    </svg>
  );
}

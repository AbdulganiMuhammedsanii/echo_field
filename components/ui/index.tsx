"use client";

import React from "react";

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "verify";
type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-ember text-white font-semibold hover:bg-ember-bright active:scale-[0.98] shadow-[0_2px_8px_rgba(61,111,217,0.28)]",
  secondary:
    "bg-surface text-text border border-line-strong hover:border-faint hover:bg-raised active:scale-[0.98] shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
  ghost: "text-muted hover:text-text hover:bg-raised/80",
  danger:
    "bg-record text-white font-semibold hover:brightness-105 active:scale-[0.98] shadow-[0_2px_8px_rgba(225,29,72,0.25)]",
  verify:
    "bg-verify text-white font-semibold hover:brightness-105 active:scale-[0.98] shadow-[0_2px_8px_rgba(13,148,136,0.25)]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs rounded-full gap-1.5",
  md: "h-11 px-5 text-sm rounded-full gap-2",
  lg: "h-13 px-6 text-base rounded-full gap-2 min-h-[52px]",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  disabled,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      disabled={disabled}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 select-none disabled:opacity-40 disabled:pointer-events-none ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Cards & layout
// ---------------------------------------------------------------------------

export function Card({
  className = "",
  children,
  hover = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { hover?: boolean }) {
  return (
    <div
      className={`rounded-[var(--radius-card)] border border-line/80 bg-surface shadow-card ${hover ? "transition-shadow hover:shadow-card-hover" : ""} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function PanelHeader({
  title,
  action,
  className = "",
}: {
  title: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-between gap-3 px-5 py-4 ${className}`}>
      <div>{title}</div>
      {action}
    </div>
  );
}

export function SectionLabel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-overline ${className}`}>{children}</p>;
}

export function PageHeader({
  overline,
  title,
  description,
  action,
}: {
  overline?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {overline && <p className="text-overline">{overline}</p>}
        <h1 className={`font-display text-2xl font-bold tracking-tight text-text sm:text-[1.75rem] ${overline ? "mt-1" : ""}`}>
          {title}
        </h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Input({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`input-field ${className}`} {...props} />;
}

// ---------------------------------------------------------------------------
// Badges & status
// ---------------------------------------------------------------------------

export type Tone = "neutral" | "ember" | "verify" | "record" | "warn" | "info";

const TONE_BADGE: Record<Tone, string> = {
  neutral: "bg-raised text-muted border-line",
  ember: "bg-ember-soft text-ember border-ember/20",
  verify: "bg-verify-soft text-verify border-verify/20",
  record: "bg-record-soft text-record border-record/20",
  warn: "bg-warn-soft text-warn border-warn/20",
  info: "bg-info-soft text-info border-info/20",
};

export function Badge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${TONE_BADGE[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

const TONE_DOT: Record<Tone, string> = {
  neutral: "bg-faint",
  ember: "bg-ember",
  verify: "bg-verify",
  record: "bg-record",
  warn: "bg-warn",
  info: "bg-info",
};

export function StatusDot({
  tone = "neutral",
  pulse = false,
}: {
  tone?: Tone;
  pulse?: boolean;
}) {
  return (
    <span
      className={`inline-block h-2 w-2 shrink-0 rounded-full ${TONE_DOT[tone]} ${pulse ? "animate-blink" : ""}`}
    />
  );
}

// ---------------------------------------------------------------------------
// Empty / loading
// ---------------------------------------------------------------------------

export function EmptyState({
  icon,
  title,
  detail,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  detail?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line px-8 py-12 text-center">
      {icon && <div className="text-faint">{icon}</div>}
      <p className="text-sm font-semibold text-text">{title}</p>
      {detail && <p className="max-w-sm text-sm text-muted leading-relaxed">{detail}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={`animate-spin text-ember ${className}`} viewBox="0 0 24 24" fill="none" aria-label="Loading">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.2" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-raised ${className}`} />;
}

// ---------------------------------------------------------------------------
// Avatar
// ---------------------------------------------------------------------------

export function Avatar({
  initials,
  size = "md",
  className = "",
}: {
  initials: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = { sm: "h-8 w-8 text-[10px]", md: "h-10 w-10 text-xs", lg: "h-12 w-12 text-sm" };
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-line bg-raised font-display font-bold text-muted shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] ${sizes[size]} ${className}`}
    >
      {initials}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Stat card
// ---------------------------------------------------------------------------

export function StatCard({
  label,
  value,
  tone = "neutral",
  hint,
  pulse = false,
}: {
  label: string;
  value: React.ReactNode;
  tone?: Tone;
  hint?: string;
  pulse?: boolean;
}) {
  const valueColor: Record<Tone, string> = {
    neutral: "text-text",
    ember: "text-ember",
    verify: "text-verify",
    record: "text-record",
    warn: "text-warn",
    info: "text-info",
  };
  return (
    <Card className="px-5 py-4" hover>
      <div className="flex items-center gap-2">
        <SectionLabel>{label}</SectionLabel>
        {pulse && <StatusDot tone={tone} pulse />}
      </div>
      <p className={`mt-2 font-display text-3xl font-bold tabular-nums tracking-tight ${valueColor[tone]}`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// AI insight block
// ---------------------------------------------------------------------------

export function AiInsight({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-info/15 bg-gradient-to-br from-info-soft/60 to-surface p-5 ${className}`}>
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-info/10 text-info">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        </span>
        <p className="text-sm font-semibold text-text">{title}</p>
      </div>
      <div className="mt-3 text-sm leading-relaxed text-muted">{children}</div>
    </div>
  );
}

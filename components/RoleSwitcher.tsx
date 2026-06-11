"use client";

import { useEffect, useRef, useState } from "react";
import type { Role } from "@/types";
import { useStore } from "@/lib/store";
import { ROLE_DEFAULT_USER, ROLE_LABELS } from "@/lib/rbac";
import { Avatar } from "@/components/ui";

const ROLES: Role[] = ["technician", "csr", "manager", "admin"];

export function RoleSwitcher({ compact = false }: { compact?: boolean }) {
  const { state, dispatch } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const currentUser = state.users.find((u) => u.id === ROLE_DEFAULT_USER[state.role]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full border border-line bg-surface px-2.5 py-1.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-line-strong"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <Avatar initials={currentUser?.avatar_initials ?? "??"} size="sm" />
        {!compact && (
          <span className="hidden sm:block">
            <span className="block text-xs font-semibold leading-tight">{currentUser?.name}</span>
            <span className="block text-[10px] text-faint leading-tight">{ROLE_LABELS[state.role]}</span>
          </span>
        )}
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="text-faint">
          <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-surface shadow-pop animate-fade-up"
        >
          <p className="border-b border-line px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
            Demo role switcher
          </p>
          {ROLES.map((role) => {
            const user = state.users.find((u) => u.id === ROLE_DEFAULT_USER[role]);
            const active = role === state.role;
            return (
              <button
                key={role}
                role="option"
                aria-selected={active}
                onClick={() => {
                  dispatch({ type: "SET_ROLE", role });
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-raised ${active ? "bg-raised" : ""}`}
              >
                <Avatar initials={user?.avatar_initials ?? "??"} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold">{user?.name}</span>
                  <span className="block text-[10px] text-faint">{ROLE_LABELS[role]}</span>
                </span>
                {active && (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-ember">
                    <path d="M2.5 7.5L5.5 10.5L11.5 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

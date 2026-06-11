"use client";

import type { Role } from "@/types";
import { useStore } from "@/lib/store";
import { can, ROLE_LABELS, type Permission } from "@/lib/rbac";
import { Button, Card } from "@/components/ui";

/**
 * Mock RBAC guard. Renders children only when the active demo role holds the
 * required permission; otherwise shows an access panel with one-tap role
 * switching (since this is a single-device demo).
 */
export function RoleGuard({
  permission,
  children,
}: {
  permission: Permission;
  children: React.ReactNode;
}) {
  const { state, dispatch, hydrated } = useStore();

  if (!hydrated) return null;
  if (can(state.role, permission)) return <>{children}</>;

  const allowedRoles = (["technician", "csr", "manager", "admin"] as Role[]).filter((r) =>
    can(r, permission),
  );

  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-6">
      <Card className="w-full px-6 py-8 text-center animate-fade-up">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-warn-soft text-warn">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <rect x="4" y="9" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.6" />
            <path d="M7 9V6.5a3 3 0 0 1 6 0V9" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </div>
        <h2 className="font-display text-lg font-bold">Restricted area</h2>
        <p className="mt-1.5 text-sm text-muted">
          The <span className="font-semibold text-text">{ROLE_LABELS[state.role]}</span> role
          doesn&apos;t have access to this surface.
        </p>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">
          Switch demo role
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {allowedRoles.map((role) => (
            <Button key={role} size="sm" variant="secondary" onClick={() => dispatch({ type: "SET_ROLE", role })}>
              {ROLE_LABELS[role]}
            </Button>
          ))}
        </div>
      </Card>
    </div>
  );
}

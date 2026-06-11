import type { Role } from "@/types";

/**
 * Mock RBAC for the MVP. In production these checks move server-side
 * (Supabase RLS + route middleware); the permission vocabulary stays.
 */

export type Permission =
  | "technician_app.use"
  | "dashboard.view"
  | "calls.review"
  | "opportunities.manage"
  | "settings.view"
  | "settings.manage"
  | "audit.view";

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  technician: ["technician_app.use"],
  csr: ["dashboard.view", "calls.review", "opportunities.manage", "settings.view"],
  manager: [
    "technician_app.use",
    "dashboard.view",
    "calls.review",
    "opportunities.manage",
    "settings.view",
    "audit.view",
  ],
  admin: [
    "technician_app.use",
    "dashboard.view",
    "calls.review",
    "opportunities.manage",
    "settings.view",
    "settings.manage",
    "audit.view",
  ],
};

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export const ROLE_LABELS: Record<Role, string> = {
  technician: "Technician",
  csr: "CSR / Dispatcher",
  manager: "Manager",
  admin: "Admin",
};

/** Default demo user per role (drives the role switcher). */
export const ROLE_DEFAULT_USER: Record<Role, string> = {
  technician: "user_marcus",
  csr: "user_priya",
  manager: "user_elena",
  admin: "user_sam",
};

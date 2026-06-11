import type { Metadata } from "next";
import { AppNav } from "@/components/AppNav";
import { RoleGuard } from "@/components/RoleGuard";

export const metadata: Metadata = {
  title: "Operations",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <AppNav />
      <RoleGuard permission="dashboard.view">
        <main className="mx-auto max-w-[1440px] px-4 py-8 lg:px-8 lg:py-10 safe-bottom">{children}</main>
      </RoleGuard>
    </div>
  );
}

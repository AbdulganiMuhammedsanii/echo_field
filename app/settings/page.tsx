import type { Metadata } from "next";
import { AppNav } from "@/components/AppNav";
import { RoleGuard } from "@/components/RoleGuard";
import { SettingsView } from "@/components/settings/SettingsView";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <div className="min-h-dvh">
      <AppNav />
      <RoleGuard permission="settings.view">
        <main className="mx-auto max-w-5xl px-4 py-6 lg:px-8 safe-bottom">
          <SettingsView />
        </main>
      </RoleGuard>
    </div>
  );
}

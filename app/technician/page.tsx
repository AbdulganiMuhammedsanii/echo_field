import type { Metadata } from "next";
import { RoleGuard } from "@/components/RoleGuard";
import { TechnicianApp } from "@/components/technician/TechnicianApp";

export const metadata: Metadata = {
  title: "Technician",
};

export default function TechnicianPage() {
  return (
    <RoleGuard permission="technician_app.use">
      <TechnicianApp />
    </RoleGuard>
  );
}

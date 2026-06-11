"use client";

import { useParams } from "next/navigation";
import { JobDetail } from "@/components/dashboard/JobDetail";

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  return <JobDetail jobId={params.id} />;
}

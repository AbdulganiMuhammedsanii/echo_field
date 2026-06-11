"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { CallReview } from "@/components/calls/CallReview";
import { Skeleton } from "@/components/ui";

export default function CallReviewPage() {
  const params = useParams<{ id: string }>();
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <CallReview callSessionId={params.id} />
    </Suspense>
  );
}

"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Planner } from "./Planner";

function Inner() {
  const value = useSearchParams().get("example") ?? undefined;
  return <Planner initialExample={value} />;
}

/** Planner, starting from the ?example= value in the URL when there is one. */
export function PlannerFromUrl() {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <Inner />
    </Suspense>
  );
}

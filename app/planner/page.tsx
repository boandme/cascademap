import type { Metadata } from "next";
import { PlannerFromUrl } from "@/components/PlannerFromUrl";

export const metadata: Metadata = { title: "Family planner · CascadeMap" };

export default function PlannerPage() {
  return <PlannerFromUrl />;
}

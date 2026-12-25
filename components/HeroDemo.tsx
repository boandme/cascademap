"use client";
import { useMemo, useState } from "react";
import { PedigreeChart } from "./PedigreeChart";
import { getExample } from "@/lib/examples";
import { infer } from "@/lib/infer";
import { relationshipLabels } from "@/lib/relationships";
import { update } from "@/lib/edit";
import type { Pedigree } from "@/lib/types";

const STEPS: { label: string; apply: (p: Pedigree) => Pedigree }[] = [
  { label: "Only you tested", apply: (p) => p },
  { label: "Mother tests negative", apply: (p) => update(p, "mom", { test: 0 }) },
  { label: "Mother tests positive", apply: (p) => update(p, "mom", { test: 1 }) },
];

export function HeroDemo() {
  const [step, setStep] = useState(0);
  const base = useMemo(() => {
    const ped = getExample("hboc").pedigree;
    return { ...ped, people: ped.people.filter((p) => !["partner", "dau"].includes(p.id)) };
  }, []);
  const ped = useMemo(() => STEPS[step].apply(base), [base, step]);
  const result = useMemo(() => infer(ped, { rank: false }), [ped]);
  const res = result.ok ? new Map(result.people.map((p) => [p.id, p])) : null;
  const labels = useMemo(() => relationshipLabels(ped), [ped]);
  return (
    <div className="card p-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Try a result">
        {STEPS.map((s, i) => (
          <button key={s.label} className={`btn text-xs ${step === i ? "btn-primary" : "btn-ghost"}`} aria-pressed={step === i} onClick={() => setStep(i)}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="mt-2">
        <PedigreeChart ped={ped} results={res} labels={labels} compact />
      </div>
      <p className="mt-2 border-t border-line pt-3 text-ink" aria-live="polite">
        {step === 0 && "Before anyone else tests, each parent has a 50% chance of being the link."}
        {step === 1 && "A negative mother points to the father's side: he becomes an obligate carrier and her sister is cleared."}
        {step === 2 && "A positive mother clears the father's side and doubles her sister's chance."}
      </p>
    </div>
  );
}

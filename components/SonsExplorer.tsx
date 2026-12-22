"use client";
import { useState } from "react";
import { BayesTable } from "./BayesTable";

function frac(num: number, den: number) {
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  const d = g(num, den);
  return `${num / d}/${den / d}`;
}

/** Kennedy-disease style: prior 1/2, each unaffected son multiplies the carrier likelihood by 1/2. */
export function SonsExplorer() {
  const [n, setN] = useState(3);
  const cond = 2 ** n; // conditional 1/2^n
  // joint carrier = 1/2 * 1/2^n = 1/2^(n+1); joint non = 1/2 ; posterior = 1/(1+2^n)
  return (
    <div className="space-y-3">
      <label htmlFor="sons" className="flex items-center justify-between text-sm font-medium">
        <span>Unaffected sons</span>
        <span className="tabular text-lg font-semibold">{n}</span>
      </label>
      <input id="sons" type="range" min={0} max={6} value={n} onChange={(e) => setN(Number(e.target.value))} className="w-full accent-[#2c4fa3]" />
      <BayesTable
        caption="Bayesian table"
        rows={[
          { label: "Prior", carrier: "1/2", non: "1/2" },
          { label: `Conditional (${n} unaffected son${n === 1 ? "" : "s"})`, carrier: n === 0 ? "1" : `(1/2)${"⁰¹²³⁴⁵⁶"[n]} = ${frac(1, cond)}`, non: "≈ 1" },
          { label: "Joint", carrier: frac(1, 2 * cond), non: "1/2" },
          { label: "Posterior", carrier: frac(1, 1 + cond), non: frac(cond, 1 + cond) },
        ]}
      />
      <p className="text-sm text-muted" aria-live="polite">
        Carrier risk: <strong className="text-ink tabular">{((1 / (1 + cond)) * 100).toFixed(1)}%</strong>. Each unaffected son is
        evidence, but never proof, that she is not a carrier.
      </p>
    </div>
  );
}

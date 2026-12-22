import { buildModel, cardinality, evidenceLikelihood, marginals } from "./model";
import type { InferenceError, InferenceResult, Outcome, Pedigree, PersonResult, Recommendation, Shift } from "./types";

const SETTLE_LOW = 0.01;
const SETTLE_HIGH = 0.99;

export function entropy(p: number[]): number {
  let h = 0;
  for (const x of p) if (x > 1e-15) h -= x * Math.log2(x);
  return h;
}

function pad(p: number[]): [number, number, number] {
  return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0];
}

function carrierOf(p: number[]): number {
  return 1 - (p[0] ?? 0);
}

export function outcomeLabel(copies: number, mode: Pedigree["settings"]["mode"]): string {
  if (copies === 0) return "Negative";
  if (mode === "AD") return copies === 1 ? "Positive" : "Positive (2 copies)";
  return copies === 1 ? "1 copy" : "2 copies";
}

export function infer(ped: Pedigree, opts: { rank?: boolean } = {}): InferenceResult | InferenceError {
  const t0 = Date.now();
  const model = buildModel(ped);
  const base = marginals(model);
  if (!(base.evidence > 0)) {
    return {
      ok: false,
      error:
        "These results can't all be true under the chosen inheritance pattern (for example, a child with the variant whose parents both tested negative). Check the test results, the inheritance mode, or allow new variants in Settings.",
    };
  }
  const living = ped.people.map((p, i) => (!p.deceased ? i : -1)).filter((i) => i >= 0);
  const total = (probs: number[][]) => living.reduce((s, i) => s + entropy(probs[i]), 0);
  const people: PersonResult[] = ped.people.map((p, i) => {
    const g = base.probs[i];
    const carrier = carrierOf(g);
    return {
      id: p.id,
      genotype: pad(g),
      carrier,
      obligate: p.test === null && carrier >= 0.999,
      cleared: p.test === null && carrier <= 0.001,
    };
  });
  const H0 = total(base.probs);
  const ranking: Recommendation[] = [];
  if (opts.rank !== false) {
    ped.people.forEach((p, i) => {
      if (p.deceased || p.test !== null) return;
      const card = cardinality(p, ped.settings.mode);
      const outcomes: Outcome[] = [];
      let expectedH = 0;
      let expectedSettled = 0;
      for (let k = 0; k < card; k++) {
        const pk = base.probs[i].reduce((s, pg, g) => s + pg * evidenceLikelihood(ped.settings, { ...p, status: "unknown" }, g, k), 0);
        if (pk < 1e-6) continue;
        const m = marginals(buildModel(ped, [{ id: p.id, copies: k }]));
        if (!(m.evidence > 0)) continue;
        expectedH += pk * total(m.probs);
        const settles: Shift[] = [];
        const moves: Shift[] = [];
        ped.people.forEach((q, j) => {
          if (j === i || q.deceased || q.test !== null) return;
          const before = carrierOf(base.probs[j]);
          const after = carrierOf(m.probs[j]);
          if (before > SETTLE_LOW && before < SETTLE_HIGH && (after <= SETTLE_LOW || after >= SETTLE_HIGH))
            settles.push({ id: q.id, before, after });
          else if (Math.abs(after - before) >= 0.1) moves.push({ id: q.id, before, after });
        });
        expectedSettled += pk * settles.length;
        outcomes.push({ label: outcomeLabel(k, ped.settings.mode), copies: k, probability: pk, settles, moves });
      }
      const norm = outcomes.reduce((s, o) => s + o.probability, 0) || 1;
      outcomes.forEach((o) => (o.probability /= norm));
      ranking.push({
        id: p.id,
        infoGain: Math.max(0, H0 - expectedH / norm),
        outcomes,
        expectedSettled: expectedSettled / norm,
      });
    });
    ranking.sort((a, b) => b.infoGain - a.infoGain || b.expectedSettled - a.expectedSettled);
  }
  return { ok: true, people, totalUncertainty: H0, ranking, ms: Date.now() - t0 };
}

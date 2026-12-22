import { eliminate, Factor, makeFactor } from "./factor";
import type { Pedigree, Person, Settings } from "./types";

/** Cardinality of a person's genotype variable: XLR males carry 0 or 1 copy. */
export function cardinality(p: Person, mode: Settings["mode"]): number {
  return mode === "XLR" && p.sex === "M" ? 2 : 3;
}

/** Cumulative penetrance at an age (linear interpolation, flat after the last point). */
export function penetranceAt(settings: Settings, age: number | undefined): number {
  const pts = [...settings.penetrance].sort((a, b) => a.age - b.age);
  if (!pts.length) return 1;
  if (age === undefined || !Number.isFinite(age)) return pts[pts.length - 1].risk;
  if (age <= pts[0].age) return pts[0].age <= 0 ? pts[0].risk : (pts[0].risk * Math.max(0, age)) / pts[0].age;
  for (let i = 1; i < pts.length; i++) {
    if (age <= pts[i].age) {
      const a = pts[i - 1];
      const b = pts[i];
      return a.risk + ((b.risk - a.risk) * (age - a.age)) / (b.age - a.age);
    }
  }
  return pts[pts.length - 1].risk;
}

/** Chance that a parent with `g` copies passes the variant on in one gamete. */
function transmit(g: number, mu: number): number {
  const h = g / 2;
  return h + (1 - h) * mu;
}

/** P(child genotype | father, mother). For XLR, father g is 0/1 (his single X). */
export function transmission(settings: Settings, childSex: Person["sex"], gc: number, gf: number, gm: number): number {
  const mu = settings.mutationRate;
  const pm = transmit(gm, mu);
  if (settings.mode === "XLR") {
    if (childSex === "M") return gc === 1 ? pm : gc === 0 ? 1 - pm : 0;
    const pf = gf === 1 ? 1 : mu; // a father passes his only X to every daughter
    if (gc === 0) return (1 - pf) * (1 - pm);
    if (gc === 1) return pf * (1 - pm) + (1 - pf) * pm;
    return pf * pm;
  }
  const pf = transmit(gf, mu);
  if (gc === 0) return (1 - pf) * (1 - pm);
  if (gc === 1) return pf * (1 - pm) + (1 - pf) * pm;
  return pf * pm;
}

export function founderPrior(settings: Settings, sex: Person["sex"], g: number): number {
  const q = settings.alleleFreq;
  if (settings.mode === "XLR" && sex === "M") return g === 1 ? q : 1 - q;
  if (g === 0) return (1 - q) * (1 - q);
  if (g === 1) return 2 * q * (1 - q);
  return q * q;
}

/** Does genotype g put this person in the at-risk (disease) class? Returns penetrance scale 0..1. */
function riskScale(settings: Settings, sex: Person["sex"], g: number): number {
  if (settings.mode === "AD") return g >= 1 ? 1 : 0;
  if (settings.mode === "AR") return g === 2 ? 1 : 0;
  if (sex === "M") return g === 1 ? 1 : 0;
  if (g === 2) return 1;
  if (g === 1) return settings.hetFemalePenetrance;
  return 0;
}

/** Likelihood of the person's evidence (test + status) given genotype g. */
export function evidenceLikelihood(settings: Settings, p: Person, g: number, extraTest?: number | null): number {
  let l = 1;
  const test = extraTest !== undefined && extraTest !== null ? extraTest : p.test;
  if (test !== null && test !== undefined) {
    const s = settings.testSensitivity;
    // each present copy is detected independently with probability s; no false positives
    const card = cardinality(p, settings.mode);
    if (settings.mode === "AD") {
      // a dominant test reports carrier / non-carrier: positive if at least one copy is detected
      const missAll = Math.pow(1 - s, g);
      return (test >= 1 ? 1 - missAll : missAll) * phenotypeLikelihood(settings, p, g);
    }
    if (test >= card) return 0;
    if (test > g) return 0;
    const missed = g - test;
    l *= binom(g, test) * Math.pow(s, test) * Math.pow(1 - s, missed);
  }
  return l * phenotypeLikelihood(settings, p, g);
}

function phenotypeLikelihood(settings: Settings, p: Person, g: number): number {
  if (!settings.usePhenotype || p.status === "unknown") return 1;
  const pen = penetranceAt(settings, p.age);
  const scale = riskScale(settings, p.sex, g);
  const pAff = scale * pen + (1 - scale * pen) * settings.phenocopy;
  return p.status === "affected" ? pAff : 1 - pAff;
}

function binom(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  return n === 2 && k === 1 ? 2 : 1;
}

export interface Model {
  index: Map<string, number>;
  people: Person[];
  card: number[];
  factors: Factor[];
}

export function buildModel(ped: Pedigree, extra?: { id: string; copies: number }[]): Model {
  const { settings } = ped;
  const people = ped.people;
  const index = new Map(people.map((p, i) => [p.id, i]));
  const card = people.map((p) => cardinality(p, settings.mode));
  const factors: Factor[] = [];
  people.forEach((p, i) => {
    const f = p.fatherId !== undefined ? index.get(p.fatherId) : undefined;
    const m = p.motherId !== undefined ? index.get(p.motherId) : undefined;
    const ex = extra?.find((e) => e.id === p.id);
    const ev = (g: number) => evidenceLikelihood(settings, p, g, ex ? ex.copies : undefined);
    if (f === undefined || m === undefined) {
      factors.push(makeFactor([i], [card[i]], ([g]) => founderPrior(settings, p.sex, g) * ev(g)));
    } else {
      factors.push(
        makeFactor([i, f, m], [card[i], card[f], card[m]], ([gc, gf, gm]) =>
          transmission(settings, p.sex, gc, gf, gm) * ev(gc),
        ),
      );
    }
  });
  return { index, people, card, factors };
}

/** Exact marginals for every person, plus the probability of all the evidence. */
export function marginals(model: Model): { probs: number[][]; evidence: number } {
  const vars = model.people.map((_, i) => i);
  const cardOf = (v: number) => model.card[v];
  const z = eliminate(model.factors, vars, null, cardOf).table[0] ?? 0;
  const probs = vars.map((v) => {
    if (z <= 0) return new Array(model.card[v]).fill(NaN);
    const f = eliminate(model.factors, vars, v, cardOf);
    const s = f.table.reduce((a, b) => a + b, 0);
    return Array.from(f.table, (x) => x / s);
  });
  return { probs, evidence: z };
}

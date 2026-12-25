import type { InferenceResult, Pedigree } from "./types";

/** Relatives below this carrier chance are not asked to test. */
export const LOW = 0.01;
/** A first test this close in information to the best one is offered as an alternative. */
const TIE_BITS = 0.05;

export type PlanEntry = { id: string; carrier: number; minor: boolean; obligate: boolean };
export type WaitEntry = PlanEntry & { range: [number, number] };

export type FamilyPlan = {
  /** Step 1: whose test tells the family the most (one person, or alternatives that are as good). */
  first: PlanEntry[];
  /** Step 2: their own chance doesn't depend on step 1, so there is no reason to wait. */
  now: PlanEntry[];
  /** Step 3: their chance swings with the step-1 result, so contact them once it is known. */
  wait: WaitEntry[];
  /** Living untested relatives at or near the population rate (below 1%). */
  lowCount: number;
};

/**
 * Turn the inference and the "test next" ranking into an order of contact.
 * Pure: depends only on the pedigree and the inference result.
 */
export function familyPlan(ped: Pedigree, result: InferenceResult): FamilyPlan {
  const byId = new Map(result.people.map((r) => [r.id, r]));
  const untested = ped.people.filter((p) => !p.deceased && p.test === null && byId.has(p.id));
  const entry = (id: string): PlanEntry => {
    const p = ped.people.find((q) => q.id === id)!;
    const r = byId.get(id)!;
    return { id, carrier: r.carrier, minor: p.age != null && p.age < 18, obligate: r.obligate };
  };
  const ranked = result.ranking.filter((r) => r.infoGain >= 0.01 && byId.has(r.id));
  // A child's test is not used to plan the family: adults go first.
  const adultRanked = ranked.filter((r) => !entry(r.id).minor);
  const top = adultRanked[0];
  const first = top ? adultRanked.filter((r) => top.infoGain - r.infoGain <= TIE_BITS).map((r) => entry(r.id)) : [];
  const firstIds = new Set(first.map((f) => f.id));

  // How far each person's chance can move, over every outcome of every step-1 test.
  const range = new Map<string, [number, number]>();
  for (const r of ranked.filter((x) => firstIds.has(x.id)))
    for (const o of r.outcomes) {
      if (o.probability < 0.01) continue;
      for (const s of [...o.settles, ...o.moves]) {
        const cur = range.get(s.id) ?? [s.before, s.before];
        range.set(s.id, [Math.min(cur[0], s.after), Math.max(cur[1], s.after)]);
      }
    }

  const now: PlanEntry[] = [];
  const wait: WaitEntry[] = [];
  let lowCount = 0;
  for (const p of untested) {
    if (firstIds.has(p.id)) continue;
    const e = entry(p.id);
    if (e.carrier < LOW) {
      lowCount++;
      continue;
    }
    const rg = range.get(p.id);
    if (rg && rg[1] - rg[0] >= 0.1) wait.push({ ...e, range: rg });
    else now.push(e);
  }
  now.sort((a, b) => b.carrier - a.carrier);
  wait.sort((a, b) => b.range[1] - a.range[1] || b.carrier - a.carrier);
  return { first, now, wait, lowCount };
}

export type NextStep = { kind: "first" | "now" | "wait" | "low" | "tested" | "deceased" | "proband"; text: string };

/** The next step for one person, in words, from the family plan. Used by the table and the printed summary. */
export function nextStep(ped: Pedigree, plan: FamilyPlan, id: string): NextStep {
  const p = ped.people.find((q) => q.id === id);
  if (!p) return { kind: "low", text: "" };
  if (id === ped.probandId) return { kind: "proband", text: "Holds the family result" };
  if (p.deceased) return { kind: "deceased", text: "Deceased: counts in the calculation only" };
  if (p.test !== null) return { kind: "tested", text: p.test === 0 ? "Tested negative" : "Tested positive" };
  const minor = p.age != null && p.age < 18 ? " (under 18: testing usually waits for adulthood)" : "";
  if (plan.first.some((e) => e.id === id))
    return { kind: "first", text: `Contact first: a test here decides who else needs one${minor}` };
  if (plan.now.some((e) => e.id === id)) return { kind: "now", text: `Tell now: their chance won't change${minor}` };
  const w = plan.wait.find((e) => e.id === id);
  if (w) return { kind: "wait", text: `Tell after the first result${minor}` };
  return { kind: "low", text: "Near the population rate: no step suggested" };
}

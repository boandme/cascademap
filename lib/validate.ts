import type { Pedigree, Person, Settings } from "./types";

export const MAX_PEOPLE = 40;

function num(x: unknown, lo: number, hi: number): number | null {
  return typeof x === "number" && Number.isFinite(x) && x >= lo && x <= hi ? x : null;
}

/** Parse and sanity-check an untrusted pedigree. Returns an error message or the pedigree. */
export function parsePedigree(input: unknown): Pedigree | string {
  if (!input || typeof input !== "object") return "Expected a JSON pedigree.";
  const raw = input as Record<string, unknown>;
  if (!Array.isArray(raw.people) || raw.people.length === 0) return "The family needs at least one person.";
  if (raw.people.length > MAX_PEOPLE) return `Up to ${MAX_PEOPLE} people are supported.`;
  const s = (raw.settings ?? {}) as Record<string, unknown>;
  const mode = s.mode;
  if (mode !== "AD" && mode !== "AR" && mode !== "XLR") return "Unknown inheritance mode.";
  const q = num(s.alleleFreq, 1e-7, 0.5);
  if (q === null) return "Variant frequency must be between 0.0000001 and 0.5.";
  const sens = num(s.testSensitivity ?? 1, 0.5, 1);
  if (sens === null) return "Test detection rate must be between 50% and 100%.";
  const mu = num(s.mutationRate ?? 0, 0, 0.01);
  if (mu === null) return "New-variant rate must be between 0 and 1%.";
  const pheno = num(s.phenocopy ?? 0, 0, 0.5);
  if (pheno === null) return "Phenocopy rate must be between 0 and 50%.";
  const het = num(s.hetFemalePenetrance ?? 0, 0, 1);
  if (het === null) return "Carrier-female penetrance must be between 0 and 1.";
  const penRaw = Array.isArray(s.penetrance) ? s.penetrance : [];
  const penetrance = [];
  for (const pt of penRaw.slice(0, 20)) {
    const age = num((pt as Record<string, unknown>)?.age, 0, 120);
    const risk = num((pt as Record<string, unknown>)?.risk, 0, 1);
    if (age === null || risk === null) return "Penetrance points need an age (0-120) and a risk (0-1).";
    penetrance.push({ age, risk });
  }
  const settings: Settings = {
    mode,
    alleleFreq: q,
    testSensitivity: sens,
    mutationRate: mu,
    usePhenotype: s.usePhenotype === true,
    penetrance,
    phenocopy: pheno,
    hetFemalePenetrance: het,
    condition: typeof s.condition === "string" ? s.condition.slice(0, 80) : undefined,
    gene: typeof s.gene === "string" ? s.gene.slice(0, 30) : undefined,
  };
  const people: Person[] = [];
  const ids = new Set<string>();
  for (const r of raw.people as Record<string, unknown>[]) {
    if (!r || typeof r.id !== "string" || r.id.length > 40) return "Every person needs a short id.";
    if (ids.has(r.id)) return `Duplicate person id ${r.id}.`;
    ids.add(r.id);
    if (r.sex !== "M" && r.sex !== "F") return "Sex must be M or F.";
    const test = r.test === null || r.test === undefined ? null : r.test;
    if (test !== null && test !== 0 && test !== 1 && test !== 2) return "Test result must be null, 0, 1 or 2.";
    const status = r.status ?? "unknown";
    if (status !== "unknown" && status !== "affected" && status !== "unaffected") return "Unknown status value.";
    const age = r.age === undefined || r.age === null ? undefined : num(r.age, 0, 120);
    if (age === null) return "Age must be between 0 and 120.";
    people.push({
      id: r.id,
      sex: r.sex,
      name: typeof r.name === "string" ? r.name.slice(0, 40) : undefined,
      fatherId: typeof r.fatherId === "string" ? r.fatherId : undefined,
      motherId: typeof r.motherId === "string" ? r.motherId : undefined,
      age,
      deceased: r.deceased === true,
      test,
      status,
    });
  }
  const byId = new Map(people.map((p) => [p.id, p]));
  for (const p of people) {
    if ((p.fatherId === undefined) !== (p.motherId === undefined)) return "Each person needs both parents or neither.";
    if (p.fatherId !== undefined) {
      const f = byId.get(p.fatherId);
      const m = byId.get(p.motherId!);
      if (!f || !m) return "A parent id points to nobody.";
      if (f.sex !== "M" || m.sex !== "F") return "Father must be male and mother female.";
    }
  }
  // cycle check
  const state = new Map<string, number>();
  const visit = (id: string): boolean => {
    const st = state.get(id);
    if (st === 1) return false;
    if (st === 2) return true;
    state.set(id, 1);
    const p = byId.get(id)!;
    const ok = (!p.fatherId || visit(p.fatherId)) && (!p.motherId || visit(p.motherId));
    state.set(id, 2);
    return ok;
  };
  for (const p of people) if (!visit(p.id)) return "Someone is listed as their own ancestor.";
  const probandId = typeof raw.probandId === "string" && byId.has(raw.probandId) ? raw.probandId : people[0].id;
  const partners: [string, string][] = [];
  if (Array.isArray(raw.partners))
    for (const pr of raw.partners.slice(0, 40))
      if (Array.isArray(pr) && byId.has(pr[0]) && byId.has(pr[1])) partners.push([pr[0], pr[1]]);
  // topological order so parents come first (helps readability, not required by inference)
  return { people, probandId, partners, settings };
}

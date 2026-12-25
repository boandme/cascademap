import type { Pedigree, Person, Settings } from "./types";
import { MAX_PEOPLE } from "./validate";

/**
 * The standard six-column PED (LINKAGE) pedigree format used by many genetics tools:
 * family, individual, father, mother, sex (1 = male, 2 = female), phenotype (1 = unaffected, 2 = affected, 0 or -9 = unknown).
 * PED has no place for genetic test results, ages or a proband, so those are left for the user to enter after import.
 */
export function toPed(ped: Pedigree, familyId = "FAM1"): string {
  const safe = (s: string) => s.replace(/\s+/g, "_");
  return ped.people
    .map((p) => [
      familyId,
      safe(p.id),
      p.fatherId ? safe(p.fatherId) : "0",
      p.motherId ? safe(p.motherId) : "0",
      p.sex === "M" ? "1" : "2",
      p.status === "affected" ? "2" : p.status === "unaffected" ? "1" : "0",
    ].join("\t"))
    .join("\n") + "\n";
}

export type PedImport = { ok: true; pedigree: Pedigree; families: number } | { ok: false; error: string };

/** Parse a PED file into a pedigree with the given settings. The first individual becomes the proband. */
export function fromPed(text: string, settings: Settings): PedImport {
  const rows = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split(/\s+/));
  if (!rows.length) return { ok: false, error: "The file has no rows." };
  const bad = rows.findIndex((r) => r.length < 6);
  if (bad >= 0) return { ok: false, error: `Row ${bad + 1} has fewer than six columns (family, person, father, mother, sex, phenotype).` };
  const fam = rows[0][0];
  const mine = rows.filter((r) => r[0] === fam);
  const families = new Set(rows.map((r) => r[0])).size;
  const people = new Map<string, Person>();
  const clean = (id: string) => id.replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 40);
  for (const [, idRaw, , , sexRaw, phRaw] of mine) {
    const id = clean(idRaw);
    if (!id) return { ok: false, error: `Person "${idRaw}" has no usable id.` };
    if (people.has(id)) return { ok: false, error: `Person ${id} appears twice.` };
    if (sexRaw !== "1" && sexRaw !== "2") return { ok: false, error: `Person ${id} needs sex 1 (male) or 2 (female).` };
    const status = phRaw === "2" ? "affected" : phRaw === "1" ? "unaffected" : "unknown";
    people.set(id, { id, sex: sexRaw === "1" ? "M" : "F", test: null, status });
  }
  for (const [, idRaw, fRaw, mRaw] of mine) {
    const p = people.get(clean(idRaw))!;
    const f = fRaw === "0" ? "" : clean(fRaw);
    const m = mRaw === "0" ? "" : clean(mRaw);
    if (!!f !== !!m) return { ok: false, error: `Person ${p.id} has only one parent listed; PED needs both parents or neither.` };
    if (!f) continue;
    for (const [pid, sex] of [[f, "M"], [m, "F"]] as const) {
      const par = people.get(pid);
      if (!par) people.set(pid, { id: pid, sex, test: null, status: "unknown" });
      else if (par.sex !== sex) return { ok: false, error: `${pid} is listed as a ${sex === "M" ? "father" : "mother"} but has the other sex.` };
    }
    p.fatherId = f;
    p.motherId = m;
  }
  if (people.size > MAX_PEOPLE) return { ok: false, error: `Up to ${MAX_PEOPLE} people are supported; this family has ${people.size}.` };
  const list = [...people.values()];
  return { ok: true, families, pedigree: { probandId: list[0].id, settings, people: list } };
}

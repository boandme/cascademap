import type { Pedigree, Person, Sex } from "./types";

export function newId(ped: Pedigree): string {
  let n = ped.people.length + 1;
  const ids = new Set(ped.people.map((p) => p.id));
  while (ids.has(`p${n}`)) n++;
  return `p${n}`;
}

const blank = (id: string, sex: Sex, extra: Partial<Person> = {}): Person => ({ id, sex, test: null, status: "unknown", ...extra });

function withPeople(ped: Pedigree, people: Person[], partners = ped.partners ?? []): Pedigree {
  return { ...ped, people, partners };
}

export function partnersOf(ped: Pedigree, id: string): string[] {
  const out = new Set<string>();
  for (const p of ped.people) {
    if (p.fatherId === id && p.motherId) out.add(p.motherId);
    if (p.motherId === id && p.fatherId) out.add(p.fatherId);
  }
  for (const [a, b] of ped.partners ?? []) {
    if (a === id) out.add(b);
    if (b === id) out.add(a);
  }
  return [...out];
}

export function update(ped: Pedigree, id: string, patch: Partial<Person>): Pedigree {
  return withPeople(ped, ped.people.map((p) => (p.id === id ? { ...p, ...patch } : p)));
}

export function addParents(ped: Pedigree, id: string): { ped: Pedigree; error?: string } {
  const p = ped.people.find((q) => q.id === id);
  if (!p) return { ped, error: "Person not found." };
  if (p.fatherId) return { ped, error: "This person already has parents in the tree." };
  const f = newId(ped);
  const ped1 = withPeople(ped, [blank(f, "M"), ...ped.people]);
  const m = newId(ped1);
  const people = [blank(m, "F"), ...ped1.people].map((q) => (q.id === id ? { ...q, fatherId: f, motherId: m } : q));
  // keep founders together at the front in father, mother order
  people.sort((a, b) => (a.id === f ? -1 : b.id === f ? 1 : 0));
  return { ped: withPeople(ped, people) };
}

export function addPartner(ped: Pedigree, id: string): { ped: Pedigree; partnerId: string; error?: string } {
  const p = ped.people.find((q) => q.id === id);
  if (!p) return { ped, partnerId: "", error: "Person not found." };
  const pid = newId(ped);
  const idx = ped.people.findIndex((q) => q.id === id);
  const people = [...ped.people];
  people.splice(idx + 1, 0, blank(pid, p.sex === "M" ? "F" : "M"));
  return { ped: withPeople(ped, people, [...(ped.partners ?? []), [id, pid]]), partnerId: pid };
}

export function addChild(ped: Pedigree, id: string, sex: Sex, partnerId?: string): { ped: Pedigree; childId: string; error?: string } {
  const p = ped.people.find((q) => q.id === id);
  if (!p) return { ped, childId: "", error: "Person not found." };
  let cur = ped;
  let other: string | undefined = partnerId ?? partnersOf(ped, id)[0];
  if (other) {
    const o = cur.people.find((q) => q.id === other);
    if (!o || o.sex === p.sex) other = undefined;
  }
  if (!other) {
    const r = addPartner(cur, id);
    cur = r.ped;
    other = r.partnerId;
  }
  const fatherId = p.sex === "M" ? id : other;
  const motherId = p.sex === "F" ? id : other;
  const cid = newId(cur);
  const partners = (cur.partners ?? []).filter(([a, b]) => !((a === fatherId && b === motherId) || (a === motherId && b === fatherId)));
  return { ped: withPeople(cur, [...cur.people, blank(cid, sex, { fatherId, motherId })], partners), childId: cid };
}

export function addSibling(ped: Pedigree, id: string, sex: Sex): { ped: Pedigree; siblingId: string; error?: string } {
  let cur = ped;
  let p = cur.people.find((q) => q.id === id);
  if (!p) return { ped, siblingId: "", error: "Person not found." };
  if (!p.fatherId) {
    cur = addParents(cur, id).ped;
    p = cur.people.find((q) => q.id === id)!;
  }
  const sid = newId(cur);
  const idx = cur.people.findIndex((q) => q.id === id);
  const people = [...cur.people];
  people.splice(idx + 1, 0, blank(sid, sex, { fatherId: p.fatherId, motherId: p.motherId }));
  return { ped: withPeople(cur, people), siblingId: sid };
}

/** Remove a person. Not allowed for the proband or anyone with children in the tree. */
export function removePerson(ped: Pedigree, id: string): { ped: Pedigree; error?: string } {
  if (id === ped.probandId) return { ped, error: "You can't remove the person the tree is centred on." };
  if (ped.people.some((q) => q.fatherId === id || q.motherId === id))
    return { ped, error: "Remove this person's children first." };
  let people = ped.people.filter((q) => q.id !== id);
  // if this leaves a pair of parent founders with no children and no other links, keep them; the user can remove them.
  const partners = (ped.partners ?? []).filter(([a, b]) => a !== id && b !== id);
  people = people.map((q) => q);
  return { ped: withPeople(ped, people, partners) };
}

export function canRemove(ped: Pedigree, id: string): boolean {
  return id !== ped.probandId && !ped.people.some((q) => q.fatherId === id || q.motherId === id);
}

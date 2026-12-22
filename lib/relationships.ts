import type { Pedigree, Person } from "./types";

type Anc = Map<string, { dist: number; side: "M" | "F" | null }>;

function ancestors(id: string, byId: Map<string, Person>): Anc {
  const out: Anc = new Map([[id, { dist: 0, side: null }]]);
  const queue: string[] = [id];
  while (queue.length) {
    const cur = queue.shift()!;
    const p = byId.get(cur)!;
    const here = out.get(cur)!;
    for (const [pid, side] of [
      [p.fatherId, "F"],
      [p.motherId, "M"],
    ] as const) {
      if (!pid || !byId.has(pid) || out.has(pid)) continue;
      out.set(pid, { dist: here.dist + 1, side: here.side ?? side });
      queue.push(pid);
    }
  }
  return out;
}

const ORD = ["", "first", "second", "third", "fourth", "fifth"];
const TIMES = ["", "once", "twice", "three times", "four times"];

function greats(n: number): string {
  return n <= 0 ? "" : n === 1 ? "great-" : `great-`.repeat(n);
}

function blood(u: number, d: number, sex: Person["sex"], half: boolean): string {
  const m = sex === "M";
  const h = half ? "half-" : "";
  if (u === 0 && d === 0) return "You";
  if (u === 0) return d === 1 ? (m ? "Son" : "Daughter") : `${cap(greats(d - 2))}${d > 2 ? "grand" : "Grand"}${m ? "son" : "daughter"}`;
  if (d === 0) return u === 1 ? (m ? "Father" : "Mother") : `${cap(greats(u - 2))}${u > 2 ? "grand" : "Grand"}${m ? "father" : "mother"}`;
  if (u === 1 && d === 1) return cap(`${h}${m ? "brother" : "sister"}`);
  if (u === 1) return cap(`${h}${greats(d - 3)}${d > 2 ? "grand-" : ""}${m ? "nephew" : "niece"}`);
  if (d === 1) return cap(`${h}${greats(u - 3)}${u > 2 ? "great-" : ""}${m ? "uncle" : "aunt"}`.replace("great-great-", "great-great-"));
  const degree = Math.min(u, d) - 1;
  const removed = Math.abs(u - d);
  const name = `${h}${ORD[degree] ?? `${degree}th`} cousin`;
  return cap(removed ? `${name} ${TIMES[removed] ?? `${removed} times`} removed` : name);
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Plain-English relationship of each person to the proband, e.g. "Maternal aunt". */
export function relationshipLabels(ped: Pedigree): Map<string, string> {
  const byId = new Map(ped.people.map((p) => [p.id, p]));
  const labels = new Map<string, string>();
  if (!byId.has(ped.probandId)) return labels;
  const mine = ancestors(ped.probandId, byId);
  for (const p of ped.people) {
    const theirs = ancestors(p.id, byId);
    let best = Infinity;
    let common: { id: string; u: number; d: number; side: "M" | "F" | null }[] = [];
    for (const [aid, a] of theirs) {
      const b = mine.get(aid);
      if (!b) continue;
      const total = a.dist + b.dist;
      if (total < best) {
        best = total;
        common = [{ id: aid, u: b.dist, d: a.dist, side: b.side }];
      } else if (total === best) common.push({ id: aid, u: b.dist, d: a.dist, side: b.side });
    }
    if (!common.length) continue;
    const c = common[0];
    const half = c.u > 0 && c.d > 0 && common.length === 1;
    let label = blood(c.u, c.d, p.sex, half);
    if (c.u >= 2 && c.side) label = `${c.side === "M" ? "Maternal" : "Paternal"} ${label.charAt(0).toLowerCase()}${label.slice(1)}`;
    labels.set(p.id, label);
  }
  // relatives by partnership
  const partnersOf = new Map<string, Set<string>>();
  const link = (a: string, b: string) => {
    if (!partnersOf.has(a)) partnersOf.set(a, new Set());
    partnersOf.get(a)!.add(b);
  };
  for (const p of ped.people)
    if (p.fatherId && p.motherId) {
      link(p.fatherId, p.motherId);
      link(p.motherId, p.fatherId);
    }
  for (const [a, b] of ped.partners ?? []) {
    link(a, b);
    link(b, a);
  }
  for (const p of ped.people) {
    if (labels.has(p.id)) continue;
    const partner = [...(partnersOf.get(p.id) ?? [])].find((q) => labels.has(q));
    if (partner) {
      const pl = labels.get(partner)!;
      labels.set(p.id, pl === "You" ? "Your partner" : `${pl}'s partner`);
    } else labels.set(p.id, "Relative");
  }
  return labels;
}

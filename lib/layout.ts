import type { Pedigree } from "./types";

export interface Layout {
  pos: Map<string, { x: number; gen: number }>;
  couples: { a: string; b: string; children: string[] }[];
  width: number;
  generations: number;
}

/** Isotonic placement: x_i >= x_{i-1} + gap_i, minimise squared distance to desired. */
function place(desired: number[], gaps: number[]): number[] {
  const n = desired.length;
  const offset: number[] = new Array(n).fill(0);
  for (let i = 1; i < n; i++) offset[i] = offset[i - 1] + gaps[i];
  const y = desired.map((d, i) => d - offset[i]);
  // pool adjacent violators
  const blocks: { sum: number; count: number }[] = [];
  for (const v of y) {
    blocks.push({ sum: v, count: 1 });
    while (blocks.length > 1) {
      const b = blocks[blocks.length - 1];
      const a = blocks[blocks.length - 2];
      if (a.sum / a.count <= b.sum / b.count) break;
      blocks.pop();
      a.sum += b.sum;
      a.count += b.count;
    }
  }
  const out: number[] = [];
  for (const b of blocks) for (let k = 0; k < b.count; k++) out.push(b.sum / b.count);
  return out.map((v, i) => v + offset[i]);
}

export function layoutPedigree(ped: Pedigree): Layout {
  const people = ped.people;
  const ids = people.map((p) => p.id);
  const byId = new Map(people.map((p) => [p.id, p]));
  const order = new Map(ids.map((id, i) => [id, i]));
  const coupleKey = (a: string, b: string) => [a, b].sort().join("|");
  const couples = new Map<string, { a: string; b: string; children: string[] }>();
  for (const p of people) {
    if (!p.fatherId || !p.motherId) continue;
    const k = coupleKey(p.fatherId, p.motherId);
    if (!couples.has(k)) couples.set(k, { a: p.fatherId, b: p.motherId, children: [] });
    couples.get(k)!.children.push(p.id);
  }
  for (const [a, b] of ped.partners ?? []) {
    const k = coupleKey(a, b);
    if (!couples.has(k) && byId.has(a) && byId.has(b)) couples.set(k, { a, b, children: [] });
  }
  const partners = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const c of couples.values()) {
    partners.get(c.a)!.push(c.b);
    partners.get(c.b)!.push(c.a);
  }
  const childrenOf = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const p of people) if (p.fatherId && p.motherId) {
    childrenOf.get(p.fatherId)!.push(p.id);
    childrenOf.get(p.motherId)!.push(p.id);
  }

  // generations
  const gen = new Map(ids.map((id) => [id, 0]));
  for (let iter = 0; iter < 200; iter++) {
    let changed = false;
    const bump = (id: string, g: number) => {
      if (g > gen.get(id)!) {
        gen.set(id, g);
        changed = true;
      }
    };
    for (const p of people) if (p.fatherId && p.motherId) bump(p.id, Math.max(gen.get(p.fatherId)!, gen.get(p.motherId)!) + 1);
    for (const c of couples.values()) {
      const g = Math.max(gen.get(c.a)!, gen.get(c.b)!);
      bump(c.a, g);
      bump(c.b, g);
    }
    for (const p of people) {
      const kids = childrenOf.get(p.id)!;
      if (kids.length) bump(p.id, Math.min(...kids.map((k) => gen.get(k)!)) - 1);
    }
    if (!changed) break;
  }
  const G = Math.max(...gen.values()) + 1;

  // units: partnership-connected people in the same generation
  const unitOf = new Map<string, number>();
  const units: string[][] = [];
  for (const id of ids) {
    if (unitOf.has(id)) continue;
    const members: string[] = [];
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop()!;
      if (unitOf.has(cur)) continue;
      unitOf.set(cur, units.length);
      members.push(cur);
      for (const q of partners.get(cur)!) if (gen.get(q) === gen.get(id) && !unitOf.has(q)) stack.push(q);
    }
    // chain order: start with someone having one partner
    members.sort((a, b) => partners.get(a)!.length - partners.get(b)!.length || order.get(a)! - order.get(b)!);
    const chain: string[] = [];
    const seen = new Set<string>();
    const walk = (cur: string) => {
      seen.add(cur);
      chain.push(cur);
      for (const q of partners.get(cur)!) if (members.includes(q) && !seen.has(q)) walk(q);
    };
    for (const m of members) if (!seen.has(m)) walk(m);
    units.push(chain);
  }
  const layers: number[][] = Array.from({ length: G }, () => []);
  units.forEach((u, i) => layers[gen.get(u[0])!].push(i));
  layers.forEach((l) => l.sort((a, b) => order.get(units[a][0])! - order.get(units[b][0])!));

  const x = new Map<string, number>();
  const GAP_PERSON = 1;
  const GAP_UNIT = 1.4;
  const parentCenter = (id: string): number | null => {
    const p = byId.get(id)!;
    if (!p.fatherId || !p.motherId || !x.has(p.fatherId) || !x.has(p.motherId)) return null;
    return (x.get(p.fatherId)! + x.get(p.motherId)!) / 2;
  };
  const childCenter = (id: string): number | null => {
    const kids = childrenOf.get(id)!.filter((k) => x.has(k));
    if (!kids.length) return null;
    return kids.reduce((s, k) => s + x.get(k)!, 0) / kids.length;
  };
  const layoutLayer = (L: number, key: (id: string) => number | null, reorder: boolean) => {
    const layer = layers[L];
    const unitKey = (u: number): number => {
      const ks = units[u].map(key).filter((k): k is number => k !== null);
      if (ks.length) return ks.reduce((a, b) => a + b, 0) / ks.length;
      const cur = units[u].map((id) => x.get(id)).filter((v): v is number => v !== undefined);
      return cur.length ? cur.reduce((a, b) => a + b, 0) / cur.length : Infinity;
    };
    const keys = new Map(layer.map((u) => [u, unitKey(u)]));
    if (reorder) layer.sort((a, b) => keys.get(a)! - keys.get(b)! || order.get(units[a][0])! - order.get(units[b][0])!);
    const finite = [...keys.values()].filter(Number.isFinite);
    const mean = finite.length ? finite.reduce((a, b) => a + b, 0) / finite.length : 0;
    // orient each unit: members with a key sorted by key, keyless (married-in) to the outside
    const seq: string[] = [];
    const gaps: number[] = [];
    const desired: number[] = [];
    let fallback = 0;
    for (const u of layer) {
      let members = units[u];
      if (members.length === 2) {
        const [a, b] = members;
        const ka = key(a);
        const kb = key(b);
        if (ka !== null && kb !== null) members = ka <= kb ? [a, b] : [b, a];
        else if (ka !== null || kb !== null) {
          const keyed = ka !== null ? a : b;
          const other = keyed === a ? b : a;
          members = keys.get(u)! < mean ? [other, keyed] : [keyed, other];
        }
      }
      units[u] = members;
      const k = keys.get(u)!;
      const center = Number.isFinite(k) ? k : fallback;
      members.forEach((id, j) => {
        gaps.push(seq.length === 0 ? 0 : j === 0 ? GAP_UNIT : GAP_PERSON);
        desired.push(center + (j - (members.length - 1) / 2) * GAP_PERSON);
        seq.push(id);
      });
      fallback = center + members.length;
    }
    const xs = place(desired, gaps);
    seq.forEach((id, i) => x.set(id, xs[i]));
  };
  // initial top-down pass
  for (let L = 0; L < G; L++) layoutLayer(L, parentCenter, L > 0);
  for (let sweep = 0; sweep < 3; sweep++) {
    for (let L = G - 2; L >= 0; L--) layoutLayer(L, childCenter, true);
    for (let L = 1; L < G; L++) layoutLayer(L, parentCenter, true);
  }
  const minX = Math.min(...x.values());
  const pos = new Map(ids.map((id) => [id, { x: x.get(id)! - minX, gen: gen.get(id)! }]));
  const width = Math.max(...[...pos.values()].map((p) => p.x)) + 1;
  return { pos, couples: [...couples.values()], width, generations: G };
}

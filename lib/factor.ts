/**
 * Minimal discrete factor algebra and exact variable elimination.
 * Variables are integer ids; each has a cardinality.
 */
export interface Factor {
  vars: number[];
  card: number[];
  table: Float64Array;
}

export function makeFactor(vars: number[], card: number[], fill: (assign: number[]) => number): Factor {
  const size = card.reduce((a, b) => a * b, 1);
  const table = new Float64Array(size);
  const assign = new Array(vars.length).fill(0);
  for (let i = 0; i < size; i++) {
    table[i] = fill(assign);
    for (let k = vars.length - 1; k >= 0; k--) {
      assign[k]++;
      if (assign[k] < card[k]) break;
      assign[k] = 0;
    }
  }
  return { vars, card, table };
}

/** Product of factors, then sum out variable `elim` (if given). Row-major, last var fastest. */
export function productSumOut(factors: Factor[], elim: number | null, cardOf: (v: number) => number): Factor {
  const varSet: number[] = [];
  for (const f of factors) for (const v of f.vars) if (!varSet.includes(v)) varSet.push(v);
  const outVars = elim === null ? varSet : varSet.filter((v) => v !== elim);
  const allVars = elim === null ? varSet : [...outVars, elim];
  const allCard = allVars.map(cardOf);
  const outCard = outVars.map(cardOf);
  const outSize = outCard.reduce((a, b) => a * b, 1);
  const out = new Float64Array(outSize);
  // strides of each factor with respect to allVars
  const strides = factors.map((f) => {
    const s = new Array(allVars.length).fill(0);
    let stride = 1;
    for (let k = f.vars.length - 1; k >= 0; k--) {
      s[allVars.indexOf(f.vars[k])] = stride;
      stride *= f.card[k];
    }
    return s;
  });
  const total = allCard.reduce((a, b) => a * b, 1);
  const assign = new Array(allVars.length).fill(0);
  const idx = new Array(factors.length).fill(0);
  const elimCard = elim === null ? 1 : cardOf(elim);
  for (let i = 0; i < total; i++) {
    let p = 1;
    for (let j = 0; j < factors.length; j++) {
      p *= factors[j].table[idx[j]];
      if (p === 0) break;
    }
    out[Math.floor(i / elimCard)] += p;
    for (let k = allVars.length - 1; k >= 0; k--) {
      assign[k]++;
      for (let j = 0; j < factors.length; j++) idx[j] += strides[j][k];
      if (assign[k] < allCard[k]) break;
      for (let j = 0; j < factors.length; j++) idx[j] -= strides[j][k] * allCard[k];
      assign[k] = 0;
    }
  }
  return { vars: outVars, card: outCard, table: out };
}

/** Greedy min-size elimination order for all variables except `keep`. */
function eliminationOrder(factors: Factor[], vars: number[], keep: number | null, cardOf: (v: number) => number): number[] {
  const nbrs = new Map<number, Set<number>>();
  for (const v of vars) nbrs.set(v, new Set());
  for (const f of factors)
    for (const a of f.vars) for (const b of f.vars) if (a !== b) nbrs.get(a)!.add(b);
  const remaining = new Set(vars.filter((v) => v !== keep));
  const order: number[] = [];
  while (remaining.size) {
    let best = -1;
    let bestCost = Infinity;
    for (const v of remaining) {
      let cost = cardOf(v);
      for (const u of nbrs.get(v)!) cost *= cardOf(u);
      if (cost < bestCost) {
        bestCost = cost;
        best = v;
      }
    }
    const ns = [...nbrs.get(best)!];
    for (const a of ns) {
      nbrs.get(a)!.delete(best);
      for (const b of ns) if (a !== b) nbrs.get(a)!.add(b);
    }
    nbrs.delete(best);
    remaining.delete(best);
    order.push(best);
  }
  return order;
}

/**
 * Unnormalised marginal over `target` (or the partition function if target is null)
 * by exact variable elimination.
 */
export function eliminate(factors: Factor[], vars: number[], target: number | null, cardOf: (v: number) => number): Factor {
  const order = eliminationOrder(factors, vars, target, cardOf);
  let pool = factors.slice();
  for (const v of order) {
    const touching = pool.filter((f) => f.vars.includes(v));
    if (!touching.length) continue;
    pool = pool.filter((f) => !f.vars.includes(v));
    pool.push(productSumOut(touching, v, cardOf));
  }
  return productSumOut(pool, null, cardOf);
}

export function pct(p: number): string {
  if (!Number.isFinite(p)) return "–";
  if (p >= 0.999) return ">99.9%";
  if (p <= 0.001) return p <= 1e-9 ? "0%" : "<0.1%";
  if (p < 0.01) return `${(p * 100).toFixed(1)}%`;
  return `${Math.round(p * 100)}%`;
}

export function oneIn(p: number): string | null {
  if (!(p > 0) || p >= 0.6) return null;
  const n = Math.round(1 / p);
  return n >= 2 ? `about 1 in ${n.toLocaleString("en-US")}` : null;
}

/** Colour ramp from pale (0) to deep teal-violet (1), readable as fill. */
export function riskColor(p: number): string {
  const stops = [
    [0, [240, 246, 248]],
    [0.05, [219, 236, 242]],
    [0.25, [151, 205, 219]],
    [0.5, [84, 158, 186]],
    [0.75, [55, 104, 158]],
    [1, [44, 45, 112]],
  ] as const;
  const v = Math.max(0, Math.min(1, p));
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0]) {
      const [a, ca] = stops[i - 1];
      const [b, cb] = stops[i];
      const t = (v - a) / (b - a);
      const c = ca.map((x, k) => Math.round(x + (cb[k] - x) * t));
      return `rgb(${c.join(",")})`;
    }
  }
  return "rgb(44,45,112)";
}

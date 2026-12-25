"use client";
import { layoutPedigree } from "@/lib/layout";
import { pct, riskColor } from "@/lib/format";
import type { Pedigree, PersonResult } from "@/lib/types";
import { useMemo } from "react";

const DX = 92;
const DY = 128;
const R = 19;
const PAD_X = 56;
const PAD_Y = 40;

function wrap(text: string, max = 14): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max && cur) {
      lines.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

export function shortLabel(label: string): string {
  return label.replace(/^(Maternal|Paternal) /, (_, s) => "").replace(/^./, (c) => c.toUpperCase());
}

export function PedigreeChart({
  ped,
  results,
  labels,
  selected,
  onSelect,
  highlight,
  compact = false,
}: {
  ped: Pedigree;
  results: Map<string, PersonResult> | null;
  labels: Map<string, string>;
  selected?: string | null;
  onSelect?: (id: string) => void;
  highlight?: string | null;
  compact?: boolean;
}) {
  const layout = useMemo(() => layoutPedigree(ped), [ped]);
  const W = (layout.width - 1) * DX + PAD_X * 2;
  const H = (layout.generations - 1) * DY + PAD_Y * 2 + 60;
  const px = (id: string) => PAD_X + layout.pos.get(id)!.x * DX;
  const py = (id: string) => PAD_Y + layout.pos.get(id)!.gen * DY;
  const byId = new Map(ped.people.map((p) => [p.id, p]));

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={compact ? "100%" : Math.max(W, 320)}
      height={compact ? undefined : H}
      className={compact ? "w-full h-auto" : "block"}
      role="group"
      aria-label="Family tree. Each person shows their chance of carrying the family variant."
    >
      <defs>
        <clipPath id="sq">
          <rect x={-R} y={-R} width={R * 2} height={R * 2} rx="3" />
        </clipPath>
        <clipPath id="ci">
          <circle r={R} />
        </clipPath>
      </defs>
      {/* partnership and descent lines */}
      {layout.couples.map((c) => {
        if (!layout.pos.has(c.a) || !layout.pos.has(c.b)) return null;
        const xa = px(c.a);
        const xb = px(c.b);
        const y = py(c.a);
        const yb = py(c.b);
        const mid = (xa + xb) / 2;
        const kids = c.children.filter((k) => layout.pos.has(k));
        const barY = y + DY / 2;
        const kx = kids.map(px);
        return (
          <g key={c.a + c.b} stroke="#6f7d78" strokeWidth="1.6" fill="none">
            <path d={`M${Math.min(xa, xb) + R} ${y} L${Math.max(xa, xb) - R} ${yb}`} />
            {kids.length > 0 && (
              <>
                <path d={`M${mid} ${(y + yb) / 2} V${barY}`} />
                <path d={`M${Math.min(mid, ...kx)} ${barY} H${Math.max(mid, ...kx)}`} />
                {kids.map((k) => (
                  <path key={k} d={`M${px(k)} ${barY} V${py(k) - R}`} />
                ))}
              </>
            )}
          </g>
        );
      })}
      {ped.people.map((p) => {
        const x = px(p.id);
        const y = py(p.id);
        const r = results?.get(p.id);
        const carrier = r?.carrier ?? NaN;
        const fill = Number.isFinite(carrier) ? riskColor(carrier) : "#eef1f0";
        const isSel = selected === p.id;
        const label = p.name?.trim() || shortLabel(labels.get(p.id) ?? "");
        const clip = p.sex === "M" ? "url(#sq)" : "url(#ci)";
        const tested = p.test !== null;
        const aria = `${labels.get(p.id) ?? "Person"}${p.name ? ` (${p.name})` : ""}: ${
          Number.isFinite(carrier) ? `${pct(carrier)} chance of carrying the variant` : "not computed"
        }${tested ? `, tested ${p.test === 0 ? "negative" : "positive"}` : ""}${p.status === "affected" ? ", affected" : ""}${
          p.deceased ? ", deceased" : ""
        }`;
        return (
          <g
            key={p.id}
            transform={`translate(${x} ${y})`}
            role={onSelect ? "button" : undefined}
            tabIndex={onSelect ? 0 : undefined}
            aria-label={aria}
            data-proband={p.id === ped.probandId ? "" : undefined}
            aria-pressed={onSelect ? isSel : undefined}
            onClick={() => onSelect?.(p.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect?.(p.id);
              }
            }}
            className={onSelect ? "cursor-pointer outline-none [&:focus-visible>.focus]:opacity-100" : ""}
          >
            <rect className="focus" x={-R - 7} y={-R - 7} width={R * 2 + 14} height={R * 2 + 14} rx="10" fill="none" stroke="#e09a00" strokeWidth="3" opacity="0" />
            {highlight === p.id && (
              <rect x={-R - 6} y={-R - 6} width={R * 2 + 12} height={R * 2 + 12} rx="10" fill="none" stroke="#14594b" strokeWidth="2.5" strokeDasharray="5 3" />
            )}
            {isSel && <rect x={-R - 6} y={-R - 6} width={R * 2 + 12} height={R * 2 + 12} rx="10" fill="#14594b" opacity="0.14" />}
            {p.sex === "M" ? (
              <rect x={-R} y={-R} width={R * 2} height={R * 2} rx="3" fill={fill} />
            ) : (
              <circle r={R} fill={fill} />
            )}
            {p.status === "affected" && (
              <g clipPath={clip}>
                <rect x={-R} y={-R} width={R} height={R} fill="#1b2422" />
              </g>
            )}
            {p.sex === "M" ? (
              <rect x={-R} y={-R} width={R * 2} height={R * 2} rx="3" fill="none" stroke="#1b2422" strokeWidth={isSel ? 2.6 : 1.6} />
            ) : (
              <circle r={R} fill="none" stroke="#1b2422" strokeWidth={isSel ? 2.6 : 1.6} />
            )}
            {p.deceased && <path d={`M${-R - 6} ${R + 6} L${R + 6} ${-R - 6}`} stroke="#1b2422" strokeWidth="1.6" />}
            {tested && (
              <g transform={`translate(${R - 1} ${-R + 1})`}>
                <circle r="9" fill={p.test === 0 ? "#fff" : "#b0262f"} stroke={p.test === 0 ? "#1b2422" : "#fff"} strokeWidth="1.5" />
                <text textAnchor="middle" dy="4" fontSize="13" fontWeight="700" fill={p.test === 0 ? "#1b2422" : "#fff"}>
                  {p.test === 0 ? "−" : "+"}
                </text>
              </g>
            )}
            {p.id === ped.probandId && (
              <path d={`M${-R - 16} ${R + 12} L${-R - 3} ${R - 1} M${-R - 3} ${R - 1} l-7 1 M${-R - 3} ${R - 1} l-1 7`} stroke="#1b2422" strokeWidth="2" fill="none" strokeLinecap="round" />
            )}
            {r && (
              <g transform={`translate(0 ${R + 15})`}>
                <rect x={-27} y={-11} width="54" height="19" rx="9.5" fill={r.obligate ? "#2c2d70" : r.cleared ? "#eef1f0" : "#fff"} stroke="#b9c3bf" />
                <text textAnchor="middle" dy="3.5" fontSize="12" fontWeight="700" className="tabular" fill={r.obligate ? "#fff" : "#1b2422"}>
                  {pct(r.carrier)}
                </text>
              </g>
            )}
            <text textAnchor="middle" fontSize="11.5" fill="#4a5552" y={R + 40}>
              {wrap(label).map((l, i) => (
                <tspan key={i} x="0" dy={i === 0 ? 0 : 13}>
                  {l}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function Legend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted" aria-label="Chart legend">
      <li className="flex items-center gap-2">
        <span className="inline-block h-3 w-24 rounded" style={{ background: `linear-gradient(90deg, ${riskColor(0)}, ${riskColor(0.25)}, ${riskColor(0.5)}, ${riskColor(1)})` }} />
        0% → 100% chance of carrying
      </li>
      <li className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 border border-ink bg-white" />male</li>
      <li className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-full border border-ink bg-white" />female</li>
      <li className="flex items-center gap-1.5">
        <svg width="14" height="14" aria-hidden="true"><rect x="1" y="1" width="12" height="12" fill="#fff" stroke="#1b2422" /><rect x="1" y="1" width="6" height="6" fill="#1b2422" /></svg>
        affected
      </li>
      <li className="flex items-center gap-1.5"><span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-alert text-[10px] font-bold text-white">+</span>tested positive</li>
      <li className="flex items-center gap-1.5"><span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-ink bg-white text-[10px] font-bold">−</span>tested negative</li>
      <li className="flex items-center gap-1.5"><span className="inline-block rounded-full bg-[#2c2d70] px-1.5 text-[10px] font-bold text-white">&gt;99.9%</span>obligate carrier</li>
      <li className="flex items-center gap-1.5">
        <svg width="16" height="14" aria-hidden="true"><path d="M1 13 L13 1" stroke="#1b2422" strokeWidth="1.5" /></svg>deceased
      </li>
      <li className="flex items-center gap-1.5">
        <svg width="18" height="18" aria-hidden="true"><rect x="1.5" y="1.5" width="15" height="15" rx="3" fill="none" stroke="#14594b" strokeWidth="2" strokeDasharray="4 2" /></svg>test first
      </li>
    </ul>
  );
}

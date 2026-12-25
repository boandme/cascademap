"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect, useMemo, useRef, useState } from "react";
import type React from "react";
import { PedigreeChart, Legend } from "./PedigreeChart";
import { EXAMPLES, defaultSettings, getExample } from "@/lib/examples";
import { addChild, addParents, addPartner, addSibling, canRemove, removePerson, update } from "@/lib/edit";
import { oneIn, pct } from "@/lib/format";
import { relationshipLabels } from "@/lib/relationships";
import { familyPlan, nextStep, type PlanEntry } from "@/lib/plan";
import { fromPed, toPed } from "@/lib/ped";
import type { InferenceError, InferenceResult, Mode, Pedigree, Person, Recommendation } from "@/lib/types";

const MODE_NAMES: Record<Mode, string> = {
  AD: "Autosomal dominant",
  AR: "Autosomal recessive",
  XLR: "X-linked recessive",
};

function blankFamily(): Pedigree {
  return {
    probandId: "you",
    settings: { ...defaultSettings("AD"), condition: "", gene: "" },
    people: [{ id: "you", sex: "F", test: 1, status: "unknown" }],
  };
}

function lowerFirst(s: string) {
  return s === "You" ? "you" : s.charAt(0).toLowerCase() + s.slice(1);
}

export function Planner({ initialExample }: { initialExample?: string }) {
  const [ped, setPed] = useState<Pedigree>(() => structuredClone(getExample(initialExample ?? "hboc").pedigree));
  const [selected, setSelected] = useState<string | null>(null);
  const [result, setResult] = useState<InferenceResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [exampleKey, setExampleKey] = useState(initialExample ?? "hboc");
  const labels = useMemo(() => relationshipLabels(ped), [ped]);
  const resMap = useMemo(() => (result ? new Map(result.people.map((p) => [p.id, p])) : null), [result]);

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiFetch("/api/infer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(ped),
          signal: ctrl.signal,
        });
        const data = (await res.json()) as InferenceResult | InferenceError;
        if (data.ok) {
          setResult(data);
          setError(null);
        } else setError(data.error);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Couldn't reach the calculation service. Check your connection and try again.");
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      ctrl.abort();
      clearTimeout(t);
    };
  }, [ped]);

  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    const target = el?.querySelector("[data-proband]");
    if (!el || !target || el.scrollWidth <= el.clientWidth) return;
    const a = el.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    el.scrollLeft += b.left - a.left - a.width / 2 + b.width / 2;
  }, [ped.probandId, exampleKey]);
  const top = result?.ranking[0];
  useEffect(() => setHighlight(top?.id ?? null), [top?.id]);

  const sel = ped.people.find((p) => p.id === selected) ?? null;
  const name = (id: string) => {
    const p = ped.people.find((q) => q.id === id);
    let l = labels.get(id) ?? "Relative";
    const same = ped.people.filter((q) => !q.name?.trim() && labels.get(q.id) === l);
    if (same.length > 1 && !p?.name?.trim()) l = `${l} ${same.findIndex((q) => q.id === id) + 1}`;
    return p?.name?.trim() ? `${p.name.trim()} (${lowerFirst(l)})` : l;
  };

  function apply(r: { ped: Pedigree; error?: string }, focus?: string) {
    if (r.error) {
      setNotice(r.error);
      return;
    }
    setNotice(null);
    setPed(r.ped);
    if (focus) setSelected(focus);
  }

  function loadExample(key: string) {
    setExampleKey(key);
    setResult(null);
    setPed(structuredClone(getExample(key).pedigree));
    setSelected(null);
    setNotice(null);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-5">
      <PrintHeader ped={ped} />
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Family planner</h1>
          <p className="mt-1 max-w-2xl text-muted">
            Click anyone in the tree to edit them or add relatives. Every number updates as you go.
          </p>
        </div>
        <div className="flex w-full flex-col gap-3">
        <div className="sm:hidden">
          <label className="label" htmlFor="ex-select">Example family</label>
          <select id="ex-select" className="field" value={EXAMPLES.some((e) => e.key === exampleKey) ? exampleKey : ""} onChange={(e) => e.target.value && loadExample(e.target.value)}>
            {!EXAMPLES.some((e) => e.key === exampleKey) && <option value="">Your own family</option>}
            {EXAMPLES.map((e) => (
              <option key={e.key} value={e.key}>{e.title}</option>
            ))}
          </select>
        </div>
        <div className="hidden items-center gap-2 sm:flex sm:flex-wrap" role="group" aria-labelledby="ex-label">
          <span id="ex-label" className="pr-1 font-semibold">Example family</span>
          {EXAMPLES.map((e) => (
            <button
              key={e.key}
              onClick={() => loadExample(e.key)}
              className={`btn ${exampleKey === e.key ? "btn-primary" : "btn-ghost"}`}
              aria-pressed={exampleKey === e.key}
            >
              {e.title}
            </button>
          ))}
        </div>
        <div className="relative -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&>*]:shrink-0" role="group" aria-label="Your family">
          <button className="btn btn-ghost" onClick={() => {
            const blob = new Blob([JSON.stringify(ped, null, 2)], { type: "application/json" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "cascademap-family.json";
            a.click();
            URL.revokeObjectURL(a.href);
          }}>
            Save file
          </button>
          <button className="btn btn-ghost" onClick={() => {
            const blob = new Blob([toPed(ped)], { type: "text/plain" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "cascademap-family.ped";
            a.click();
            URL.revokeObjectURL(a.href);
          }}>
            Export PED
          </button>
          <label className="btn btn-ghost relative cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-[#e09a00]">
            Open file
            <input
              type="file"
              accept="application/json,.json,.ped,.txt,text/plain"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                const text = await f.text();
                if (/\.(ped|txt)$/i.test(f.name) || !text.trim().startsWith("{")) {
                  const r = fromPed(text, ped.settings);
                  if (!r.ok) { setNotice(`That PED file couldn't be read: ${r.error}`); return; }
                  setExampleKey("file");
                  setResult(null);
                  setPed(r.pedigree);
                  setSelected(r.pedigree.probandId);
                  setNotice(
                    `Read ${r.pedigree.people.length} people from the PED file${r.families > 1 ? " (first family only)" : ""}. PED files hold no test results, so mark who tested positive. The first person in the file is shown as You.`,
                  );
                  return;
                }
                try {
                  const parsed = JSON.parse(text);
                  const res = await apiFetch("/api/infer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed) });
                  const data = await res.json();
                  if (res.status === 400) { setNotice(`That file isn't a CascadeMap family: ${data.error}`); return; }
                  setExampleKey("file");
                  setResult(null);
                  setPed(parsed);
                  setSelected(null);
                  setNotice(null);
                } catch {
                  setNotice("That file couldn't be read as a CascadeMap family.");
                }
              }}
            />
          </label>
          <button className="btn btn-ghost" onClick={() => window.print()} disabled={!result}>
            Print summary
          </button>
          <button
            className={`btn ${exampleKey === "blank" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => {
              setExampleKey("blank");
              setResult(null);
              setPed(blankFamily());
              setSelected("you");
            }}
          >
            Start from scratch
          </button>
        </div>
        </div>
      </div>

      {exampleKey !== "blank" && exampleKey !== "file" && (
        <p className="no-print border-y border-line bg-white px-4 py-3 text-base text-brand-dark">{getExample(exampleKey).blurb} (Fictional family.)</p>
      )}

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <section className="card lg:col-span-8 overflow-hidden lg:sticky lg:top-4" aria-labelledby="tree-h">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <h2 id="tree-h" className="font-semibold">
              {ped.settings.condition?.trim() || "Family tree"}{" "}
              <span className="ml-2 font-sans text-sm font-normal text-muted">{MODE_NAMES[ped.settings.mode]}</span>
            </h2>
            <span className="text-sm text-muted tabular" aria-live="polite">
              {loading ? "Calculating…" : result ? `Exact inference over ${ped.people.length} ${ped.people.length === 1 ? "person" : "people"} · ${result.ms} ms` : ""}
            </span>
          </div>
          <p className="no-print px-4 pt-2 text-sm text-muted sm:hidden">Swipe sideways to see the whole family.</p>
          <div ref={scroller} className="print-tree overflow-x-auto px-2 py-3">
            <div className="mx-auto w-max">
              <PedigreeChart ped={ped} results={resMap} labels={labels} selected={selected} onSelect={setSelected} highlight={highlight} />
            </div>
          </div>
          {ped.people.length <= 2 && (
            <p className="no-print mx-4 mb-3 border-t border-line pt-3 text-ink">
              Start with the people closest to you. Select <strong>You</strong>, add <strong>Parents</strong>, then brothers, sisters and
              children. Mark anyone who has had the test. Everyone&apos;s chance appears as you go, and no names are needed.
            </p>
          )}
          <div className="border-t border-line px-4 py-3">
            <Legend />
          </div>
        </section>

        <aside className="lg:col-span-4 space-y-5">
          {error && (
            <div role="alert" className="rounded-xl border border-alert/30 bg-alert-soft px-4 py-3 text-sm text-alert">
              <strong className="block">These results don't fit together.</strong>
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="rounded-xl border border-warn/30 bg-warn-soft px-4 py-3 text-sm text-warn">
              {notice}
            </div>
          )}
          {sel ? (
            <PersonEditor
              key={sel.id}
              ped={ped}
              person={sel}
              label={labels.get(sel.id) ?? "Relative"}
              result={resMap?.get(sel.id)}
              rec={result?.ranking.find((r) => r.id === sel.id)}
              rank={result ? result.ranking.findIndex((r) => r.id === sel.id) + 1 : 0}
              onChange={(patch) => setPed(update(ped, sel.id, patch))}
              onAction={apply}
              onClose={() => setSelected(null)}
            />
          ) : (
            <div className="no-print card p-5 text-muted">
              <h2 className="text-base font-semibold text-ink">Select a person</h2>
              <p className="mt-1">
                Click or tab to any symbol in the tree to enter their test result, age or status, add their parents, siblings,
                partner or children, or write them a letter.
              </p>
            </div>
          )}
          <FamilyPlanCard ped={ped} result={result} name={name} onShow={(id) => { setHighlight(id); setSelected(id); }} />
          <div className="no-print">
            <TestNext ped={ped} result={result} name={name} onShow={(id) => { setHighlight(id); setSelected(id); }} />
          </div>
        </aside>
      </div>

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <EveryoneTable ped={ped} result={result} name={name} onSelect={setSelected} />
        <div className="no-print lg:col-span-5"><SettingsPanel ped={ped} onChange={setPed} /></div>
        <Assumptions ped={ped} />
      </div>
    </div>
  );
}

function PersonEditor({
  ped,
  person,
  label,
  result,
  rec,
  rank,
  onChange,
  onAction,
  onClose,
}: {
  ped: Pedigree;
  person: Person;
  label: string;
  result?: InferenceResult["people"][number];
  rec?: Recommendation;
  rank: number;
  onChange: (patch: Partial<Person>) => void;
  onAction: (r: { ped: Pedigree; error?: string }, focus?: string) => void;
  onClose: () => void;
}) {
  const hasChildren = ped.people.some((q) => q.fatherId === person.id || q.motherId === person.id);
  const mode = ped.settings.mode;
  const maxCopies = mode === "XLR" && person.sex === "M" ? 1 : mode === "AD" ? 1 : 2;
  const [letter, setLetter] = useState<{ subject: string; body: string } | null>(null);
  const [letterErr, setLetterErr] = useState<string | null>(null);
  const [from, setFrom] = useState("");
  const [copied, setCopied] = useState(false);
  const letterRef = useRef<HTMLDivElement>(null);
  const isProband = person.id === ped.probandId;

  async function writeLetter() {
    setLetterErr(null);
    setCopied(false);
    const res = await apiFetch("/api/letter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pedigree: ped, personId: person.id, from }),
    });
    const data = await res.json();
    if (data.ok) {
      setLetter(data.letter);
      setTimeout(() => letterRef.current?.focus(), 0);
    } else setLetterErr(data.error);
  }

  const id = (s: string) => `${person.id}-${s}`;
  return (
    <section className="summary-hide card p-5 space-y-4" aria-labelledby={id("h")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id={id("h")} className="text-lg font-semibold">{label}</h2>
          {result && (
            <p className="text-sm text-muted">
              <span className="text-2xl font-semibold text-ink tabular">{pct(result.carrier)}</span> chance of carrying the variant
              {oneIn(result.carrier) ? ` (${oneIn(result.carrier)})` : ""}
              {result.obligate && <span className="ml-1 font-medium text-brand-dark">· obligate carrier</span>}
            </p>
          )}
          {result && mode !== "AD" && (
            <p className="text-sm text-muted tabular mt-0.5">
              {mode === "XLR" && person.sex === "M"
                ? `No copy ${pct(result.genotype[0])} · hemizygous ${pct(result.genotype[1])}`
                : `0 copies ${pct(result.genotype[0])} · 1 copy ${pct(result.genotype[1])} · 2 copies ${pct(result.genotype[2])}`}
            </p>
          )}
          {rank > 0 && rec && (
            <p className="mt-1 text-sm font-medium text-teal">{rank === 1 ? "The most useful test in the family" : `Number ${rank} of the most useful tests in the family`} ({rec.infoGain.toFixed(2)} bits)</p>
          )}
        </div>
        <button className="btn btn-ghost !px-2 !py-1 text-sm" onClick={onClose} aria-label="Close editor">
          Close
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className="label" htmlFor={id("name")}>Name or initials (optional)</label>
          <input id={id("name")} className="field" value={person.name ?? ""} maxLength={40} onChange={(e) => onChange({ name: e.target.value })} placeholder="e.g. Aunt Rosa" />
        </div>
        <fieldset>
          <legend className="label">Sex</legend>
          <div className="flex gap-3 text-sm">
            {(["F", "M"] as const).map((s) => (
              <label key={s} className="flex items-center gap-1.5">
                <input type="radio" name={id("sex")} checked={person.sex === s} disabled={hasChildren} onChange={() => onChange({ sex: s, test: person.test === 2 ? 1 : person.test })} />
                {s === "F" ? "Female" : "Male"}
              </label>
            ))}
          </div>
          {hasChildren && <p className="mt-1 text-sm text-muted">Fixed: this person has children in the tree.</p>}
        </fieldset>
        <div>
          <label className="label" htmlFor={id("age")}>Age</label>
          <input
            id={id("age")}
            className="field tabular"
            type="number"
            min={0}
            max={120}
            inputMode="numeric"
            value={person.age ?? ""}
            onChange={(e) => {
              const v = e.target.value === "" ? undefined : Math.max(0, Math.min(120, Number(e.target.value)));
              onChange({ age: v });
            }}
          />
        </div>
        <div>
          <label className="label" htmlFor={id("test")}>Genetic test</label>
          <select
            id={id("test")}
            className="field"
            value={person.test === null ? "" : String(person.test)}
            onChange={(e) => onChange({ test: e.target.value === "" ? null : (Number(e.target.value) as 0 | 1 | 2) })}
          >
            <option value="">Not tested</option>
            <option value="0">Negative</option>
            <option value="1">{mode === "AD" ? "Positive" : mode === "XLR" && person.sex === "M" ? "Positive (hemizygous)" : "Positive, 1 copy"}</option>
            {maxCopies === 2 && <option value="2">Positive, 2 copies</option>}
          </select>
        </div>
        <div>
          <label className="label" htmlFor={id("status")}>Condition status</label>
          <select id={id("status")} className="field" value={person.status} onChange={(e) => onChange({ status: e.target.value as Person["status"] })}>
            <option value="unknown">Unknown</option>
            <option value="affected">Affected</option>
            <option value="unaffected">Unaffected</option>
          </select>
        </div>
        <label className="col-span-2 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!person.deceased} disabled={isProband} onChange={(e) => onChange({ deceased: e.target.checked })} />
          Deceased (can't be tested; still counts in the tree)
        </label>
        {!ped.settings.usePhenotype && person.status !== "unknown" && (
          <p className="col-span-2 rounded-md bg-paper px-3 py-2 text-sm text-muted">
            Status is shown on the tree but not used in the maths. Turn on “Use affected / unaffected status” in Settings to include it.
          </p>
        )}
      </div>

      <div>
        <h3 className="label">Add to the tree</h3>
        <div className="flex flex-wrap gap-2">
          {!person.fatherId && (
            <button className="btn btn-ghost text-sm" onClick={() => onAction(addParents(ped, person.id))}>
              + Parents
            </button>
          )}
          <button className="btn btn-ghost text-sm" onClick={() => { const r = addSibling(ped, person.id, "F"); onAction(r, r.siblingId); }}>+ Sister</button>
          <button className="btn btn-ghost text-sm" onClick={() => { const r = addSibling(ped, person.id, "M"); onAction(r, r.siblingId); }}>+ Brother</button>
          <button className="btn btn-ghost text-sm" onClick={() => { const r = addChild(ped, person.id, "F"); onAction(r, r.childId); }}>+ Daughter</button>
          <button className="btn btn-ghost text-sm" onClick={() => { const r = addChild(ped, person.id, "M"); onAction(r, r.childId); }}>+ Son</button>
          <button className="btn btn-ghost text-sm" onClick={() => { const r = addPartner(ped, person.id); onAction(r, r.partnerId); }}>+ Partner</button>
          {canRemove(ped, person.id) && (
            <button className="btn btn-ghost text-sm !text-alert" onClick={() => { onAction(removePerson(ped, person.id)); onClose(); }}>
              Remove
            </button>
          )}
        </div>
      </div>

      {!isProband && !person.deceased && (
        <div className="border-t border-line pt-4 space-y-2">
          <h3 className="label">Letter to this relative</h3>
          <div className="flex gap-2">
            <label className="sr-only" htmlFor={id("from")}>Sign the letter as</label>
            <input id={id("from")} className="field" placeholder="Sign as (optional)" value={from} maxLength={60} onChange={(e) => setFrom(e.target.value)} />
            <button className="btn btn-primary shrink-0" onClick={writeLetter}>Write letter</button>
          </div>
          {letterErr && <p role="alert" className="text-sm text-alert">{letterErr}</p>}
          {letter && (
            <div ref={letterRef} tabIndex={-1} className="letter-sheet rounded-lg border border-line bg-paper p-4 outline-none">
              <p className="text-sm font-semibold text-ink">Subject: {letter.subject}</p>
              <div className="mt-2 whitespace-pre-wrap font-serif text-base font-normal leading-relaxed">{letter.body}</div>
              <div className="no-print mt-3 flex gap-2">
                <button
                  className="btn btn-ghost text-sm"
                  onClick={async () => {
                    await navigator.clipboard?.writeText(`${letter.subject}\n\n${letter.body}`);
                    setCopied(true);
                  }}
                >
                  {copied ? "Copied" : "Copy text"}
                </button>
                <button
                  className="btn btn-ghost text-sm"
                  onClick={() => {
                    document.body.dataset.print = "letter";
                    const done = () => { delete document.body.dataset.print; window.removeEventListener("afterprint", done); };
                    window.addEventListener("afterprint", done);
                    window.print();
                  }}
                >
                  Print letter
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function describeOutcome(o: Recommendation["outcomes"][number], name: (id: string) => string): string {
  const parts: string[] = [];
  const cleared = o.settles.filter((s) => s.after <= 0.01);
  const confirmed = o.settles.filter((s) => s.after >= 0.99);
  if (confirmed.length) parts.push(`${confirmed.map((s) => name(s.id)).join(", ")} → near-certain carrier`);
  if (cleared.length) parts.push(`${cleared.map((s) => name(s.id)).join(", ")} → cleared`);
  const up = o.moves.filter((m) => m.after > m.before);
  const down = o.moves.filter((m) => m.after < m.before);
  if (up.length) parts.push(`${up.length} relative${up.length > 1 ? "s" : ""} rise${up.length > 1 ? "" : "s"} (e.g. ${name(up[0].id)} ${pct(up[0].before)} → ${pct(up[0].after)})`);
  if (down.length) parts.push(`${down.length} fall${down.length > 1 ? "" : "s"} (e.g. ${name(down[0].id)} ${pct(down[0].before)} → ${pct(down[0].after)})`);
  return parts.length ? parts.join("; ") : "little change for anyone else";
}

function FamilyPlanCard({
  ped,
  result,
  name,
  onShow,
}: {
  ped: Pedigree;
  result: InferenceResult | null;
  name: (id: string) => string;
  onShow: (id: string) => void;
}) {
  const plan = useMemo(() => (result ? familyPlan(ped, result) : null), [ped, result]);
  if (!plan || (plan.first.length === 0 && plan.now.length === 0 && plan.wait.length === 0)) return null;
  const who = (e: PlanEntry, extra?: string) => (
    <button key={e.id} type="button" onClick={() => onShow(e.id)} className="min-h-10 rounded-sm border border-rule bg-white px-3 py-1.5 text-left text-sm hover:border-ink hover:bg-brand-soft">
      <span className="font-medium">{name(e.id)}</span>{" "}
      <span className="tabular text-muted">{extra ?? (e.obligate ? ">99.9%" : pct(e.carrier))}</span>
      {e.minor && <span className="ml-1 text-sm text-warn">under 18</span>}
    </button>
  );
  const topRank = result?.ranking.find((r) => r.id === plan.first[0]?.id);
  const settles = topRank ? Math.max(0, ...topRank.outcomes.filter((o) => o.probability >= 0.01).map((o) => o.settles.length)) : 0;
  const steps: { title: string; why: string; people: React.ReactNode[] }[] = [];
  if (plan.first.length)
    steps.push({
      title: plan.first.length > 1 ? `Test one of these first` : "Test first",
      why:
        settles > 0
          ? `Their result could settle ${settles} other relative${settles > 1 ? "s" : ""}, so it decides who else needs a test.`
          : topRank && topRank.outcomes.every((o) => o.settles.length === 0 && o.moves.length === 0)
            ? "Their own result is the main open question here; it changes little for anyone else."
            : "Their result tells the rest of the family the most.",
      people: plan.first.map((e) => who(e)),
    });
  if (plan.now.length)
    steps.push({
      title: "Tell now",
      why: "Their chance does not depend on the first result, so there is no reason to wait.",
      people: plan.now.map((e) => who(e)),
    });
  if (plan.wait.length)
    steps.push({
      title: "Tell once the first result is in",
      why: "Their chance swings with that result: it could fall to almost nothing or rise.",
      people: plan.wait.map((e) => who(e, `${pct(e.range[0])} to ${pct(e.range[1])}`)),
    });
  const minors = [...plan.now, ...plan.wait].some((e) => e.minor);
  return (
    <section aria-labelledby="plan-h" className="card p-5">
      <h2 id="plan-h" className="text-lg font-semibold">Who to contact, in order</h2>
      <p className="no-print mt-0.5 text-sm text-muted">From the same calculation as the tree. Click a name to see them or write their letter.</p>
      <ol className="mt-4 space-y-4">
        {steps.map((st, i) => (
          <li key={st.title} className="flex gap-3">
            <span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">{i + 1}</span>
            <div>
              <p className="font-semibold">{st.title}</p>
              <p className="text-sm text-muted">{st.why}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">{st.people}</div>
            </div>
          </li>
        ))}
      </ol>
      {plan.lowCount > 0 && (
        <p className="mt-3 text-sm text-muted">
          {plan.lowCount} living relative{plan.lowCount > 1 ? "s are" : " is"} at or near the population rate (below 1%) and {plan.lowCount > 1 ? "are" : "is"} not listed.
        </p>
      )}
      {minors && (
        <p className="mt-2 text-sm text-muted">
          Under 18: for adult-onset conditions, ASHG advises deferring predictive testing until adulthood unless there is a
          clinical step that applies in childhood. A genetic counsellor can advise.
        </p>
      )}
    </section>
  );
}

function TestNext({
  ped,
  result,
  name,
  onShow,
}: {
  ped: Pedigree;
  result: InferenceResult | null;
  name: (id: string) => string;
  onShow: (id: string) => void;
}) {
  if (!result) return <div className="card p-5 text-sm text-muted">Working out who to test next…</div>;
  const list = result.ranking.filter((r) => r.infoGain >= 0.01 && ped.people.some((p) => p.id === r.id)).slice(0, 3);
  const max = Math.max(...result.ranking.map((r) => r.infoGain), 1e-9);
  return (
    <section className="card p-5" aria-labelledby="next-h">
      <h2 id="next-h" className="text-lg font-semibold">Test next</h2>
      <p className="mt-0.5 text-sm text-muted">
        Ranked by how much each person&apos;s result would reduce uncertainty across the whole living family.
      </p>
      {list.length === 0 ? (
        <p className="mt-3 text-sm">No untested living relative&apos;s result would change the family&apos;s picture much. Add relatives or results to see a ranking.</p>
      ) : (
        <ol className="mt-4 space-y-4">
          {list.map((r, i) => {
            const best = Math.max(0, ...r.outcomes.filter((o) => o.probability >= 0.01).map((o) => o.settles.length));
            return (
              <li key={r.id} className="rounded-lg border border-line p-3">
                <div className="flex items-baseline justify-between gap-2">
                  <button className="text-left font-semibold text-brand hover:underline" onClick={() => onShow(r.id)}>
                    {i + 1}. {name(r.id)}
                  </button>
                  <span className="text-sm text-muted tabular">{r.infoGain.toFixed(2)} bits</span>
                </div>
                <div className="mt-1.5 h-1.5 bg-paper" aria-hidden="true">
                  <div className="h-1.5 bg-teal" style={{ width: `${(r.infoGain / max) * 100}%` }} />
                </div>
                {best > 0 && (
                  <p className="mt-2 text-sm">
                    Could settle the status of <strong>{best}</strong> other relative{best > 1 ? "s" : ""}.
                  </p>
                )}
                <ul className="mt-2 space-y-1.5 text-sm text-muted">
                  {r.outcomes.map((o) => (
                    <li key={o.copies}>
                      <span className="font-semibold text-ink">{o.label} ({pct(o.probability)}):</span> {describeOutcome(o, name)}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>
      )}
      {ped.people.some((p) => p.age !== undefined && p.age < 18 && p.test === null) && ped.settings.mode === "AD" && (
        <p className="mt-3 text-sm text-muted">
          Children are ranked like anyone else in the maths, but predictive testing for adult-onset conditions is usually
          deferred until adulthood.
        </p>
      )}
    </section>
  );
}

function EveryoneTable({
  ped,
  result,
  name,
  onSelect,
}: {
  ped: Pedigree;
  result: InferenceResult | null;
  name: (id: string) => string;
  onSelect: (id: string) => void;
}) {
  const rows = result
    ? [...result.people].filter((r) => ped.people.some((p) => p.id === r.id)).sort((a, b) => b.carrier - a.carrier)
    : [];
  const byId = new Map(ped.people.map((p) => [p.id, p]));
  const plan = result ? familyPlan(ped, result) : null;
  return (
    <section className="card lg:col-span-7 overflow-hidden" aria-labelledby="all-h">
      <h2 id="all-h" className="border-b border-line px-5 py-3 text-lg font-semibold">Everyone&apos;s chance</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Chance of carrying the family variant for each person</caption>
          <thead className="border-b border-rule text-left text-sm text-muted">
            <tr>
              <th scope="col" className="px-3 py-2 sm:px-5">Person</th>
              <th scope="col" className="px-3 py-2 text-right">Chance</th>
              <th scope="col" className="hidden px-3 py-2 sm:table-cell">What we know</th>
              <th scope="col" className="px-3 py-2">Next step</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const p = byId.get(r.id)!;
              const known = [
                p.test === 0 ? "tested negative" : p.test ? "tested positive" : null,
                r.obligate ? "obligate carrier" : null,
                r.cleared ? "cleared by family results" : null,
                p.status !== "unknown" ? p.status : null,
                p.deceased ? "deceased" : null,
              ].filter(Boolean);
              return (
                <tr key={r.id} className="border-t border-line">
                  <td className="px-3 py-2 align-top sm:px-5">
                    <button className="text-left underline-offset-2 hover:underline" onClick={() => onSelect(r.id)}>{name(r.id)}</button>
                    <span className="block text-sm text-muted sm:hidden">{known.join(", ") || "inherited risk only"}</span>
                  </td>
                  <td className="px-3 py-2 text-right align-top tabular">
                    <span className="font-semibold">{pct(r.carrier)}</span>
                    {oneIn(r.carrier) && <span className="block whitespace-nowrap text-sm text-muted">{oneIn(r.carrier)}</span>}
                  </td>
                  <td className="hidden px-3 py-2 align-top text-muted sm:table-cell">{known.join(", ") || "inherited risk only"}</td>
                  <td className="px-3 py-2 align-top">{plan ? nextStep(ped, plan, r.id).text : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SettingsPanel({ ped, onChange }: { ped: Pedigree; onChange: (p: Pedigree) => void }) {
  const s = ped.settings;
  const set = (patch: Partial<Pedigree["settings"]>) => onChange({ ...ped, settings: { ...s, ...patch } });
  const carrierFreq = s.mode === "XLR" ? s.alleleFreq : 2 * s.alleleFreq * (1 - s.alleleFreq);
  return (
    <section className="card p-5 space-y-4" aria-labelledby="set-h">
      <h2 id="set-h" className="text-lg font-semibold">Settings</h2>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 sm:col-span-1">
          <label className="label" htmlFor="cond">Condition</label>
          <input id="cond" className="field" value={s.condition ?? ""} maxLength={80} onChange={(e) => set({ condition: e.target.value })} placeholder="e.g. Lynch syndrome" />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label className="label" htmlFor="gene">Gene</label>
          <input id="gene" className="field" value={s.gene ?? ""} maxLength={30} onChange={(e) => set({ gene: e.target.value })} placeholder="e.g. MLH1" />
        </div>
        <div className="col-span-2">
          <label className="label" htmlFor="mode">Inheritance</label>
          <select
            id="mode"
            className="field"
            value={s.mode}
            onChange={(e) => {
              const mode = e.target.value as Mode;
              const d = defaultSettings(mode);
              onChange({
                ...ped,
                settings: { ...d, condition: s.condition, gene: s.gene },
                people: ped.people.map((p) => ({ ...p, test: p.test === 2 && (mode === "AD" || (mode === "XLR" && p.sex === "M")) ? 1 : p.test })),
              });
            }}
          >
            {(Object.keys(MODE_NAMES) as Mode[]).map((m) => (
              <option key={m} value={m}>{MODE_NAMES[m]}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="q">Variant allele frequency</label>
          <input id="q" className="field tabular" type="number" step="0.0001" min={0.0000001} max={0.5} value={s.alleleFreq} onChange={(e) => set({ alleleFreq: Math.min(0.5, Math.max(1e-7, Number(e.target.value) || 1e-7)) })} />
          <p className="mt-1 text-sm text-muted">≈ 1 in {Math.round(1 / carrierFreq).toLocaleString("en-US")} {s.mode === "XLR" ? "X chromosomes" : "people carry it"}</p>
        </div>
        <div>
          <label className="label" htmlFor="sens">Test detects variant</label>
          <div className="flex items-center gap-1">
            <input id="sens" className="field tabular" type="number" min={50} max={100} step={1} value={Math.round(s.testSensitivity * 100)} onChange={(e) => set({ testSensitivity: Math.min(1, Math.max(0.5, Number(e.target.value) / 100)) })} />
            <span className="text-sm text-muted">%</span>
          </div>
          <p className="mt-1 text-sm text-muted">100% for a targeted test of a known family variant</p>
        </div>
        <div className="col-span-2">
          <label className="label" htmlFor="mu">New-variant rate per transmission</label>
          <input id="mu" className="field tabular" type="number" min={0} max={0.01} step={0.0001} value={s.mutationRate} onChange={(e) => set({ mutationRate: Math.min(0.01, Math.max(0, Number(e.target.value) || 0)) })} />
          <p className="mt-1 text-sm text-muted">0 assumes every carrier inherited the variant. Raise it to allow for a new (de novo) variant.</p>
        </div>
      </div>
      <fieldset className="rounded-lg border border-line p-3 space-y-3">
        <legend className="px-1 text-sm font-semibold">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={s.usePhenotype} onChange={(e) => set({ usePhenotype: e.target.checked })} />
            Use affected / unaffected status
          </label>
        </legend>
        <p className="text-sm text-muted">
          Off by default for adult-onset dominant conditions, where penetrance is incomplete and varies by gene. These values are
          editable assumptions, not gene-specific estimates.
        </p>
        {s.usePhenotype && (
          <>
            <table className="w-full text-sm">
              <caption className="text-left text-sm font-semibold text-muted pb-1">Chance a person with the at-risk genotype is affected by age</caption>
              <thead className="sr-only"><tr><th>Age</th><th>Cumulative risk %</th><th>Remove</th></tr></thead>
              <tbody>
                {s.penetrance.map((pt, i) => (
                  <tr key={i}>
                    <td className="py-0.5 pr-2">
                      <label className="sr-only" htmlFor={`pa${i}`}>Age, point {i + 1}</label>
                      <input id={`pa${i}`} className="field tabular" type="number" min={0} max={120} value={pt.age} onChange={(e) => set({ penetrance: s.penetrance.map((q, j) => (j === i ? { ...q, age: Math.min(120, Math.max(0, Number(e.target.value))) } : q)) })} />
                    </td>
                    <td className="py-0.5 pr-2">
                      <label className="sr-only" htmlFor={`pr${i}`}>Risk percent, point {i + 1}</label>
                      <input id={`pr${i}`} className="field tabular" type="number" min={0} max={100} value={Math.round(pt.risk * 100)} onChange={(e) => set({ penetrance: s.penetrance.map((q, j) => (j === i ? { ...q, risk: Math.min(1, Math.max(0, Number(e.target.value) / 100)) } : q)) })} />
                    </td>
                    <td className="py-0.5 text-sm text-muted">%</td>
                    <td>
                      <button className="btn btn-ghost !px-2 !py-1 text-sm" aria-label={`Remove point ${i + 1}`} disabled={s.penetrance.length <= 1} onClick={() => set({ penetrance: s.penetrance.filter((_, j) => j !== i) })}>×</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button className="btn btn-ghost text-sm" onClick={() => set({ penetrance: [...s.penetrance, { age: Math.min(120, (s.penetrance.at(-1)?.age ?? 40) + 10), risk: s.penetrance.at(-1)?.risk ?? 0.5 }] })}>+ Add age point</button>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="pheno">Phenocopy rate %</label>
                <input id="pheno" className="field tabular" type="number" min={0} max={50} step={0.5} value={+(s.phenocopy * 100).toFixed(2)} onChange={(e) => set({ phenocopy: Math.min(0.5, Math.max(0, Number(e.target.value) / 100)) })} />
              </div>
              {s.mode === "XLR" && (
                <div>
                  <label className="label" htmlFor="het">Carrier women affected %</label>
                  <input id="het" className="field tabular" type="number" min={0} max={100} value={Math.round(s.hetFemalePenetrance * 100)} onChange={(e) => set({ hetFemalePenetrance: Math.min(1, Math.max(0, Number(e.target.value) / 100)) })} />
                </div>
              )}
            </div>
          </>
        )}
      </fieldset>
    </section>
  );
}

function PrintHeader({ ped }: { ped: Pedigree }) {
  const s = ped.settings;
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    <div className="print-only">
      <h1 className="text-2xl">Family summary for a genetic counselling appointment</h1>
      <p className="mt-1">
        {[s.condition?.trim(), s.gene?.trim(), MODE_NAMES[s.mode]].filter(Boolean).join(" · ")} · prepared {today} with CascadeMap
      </p>
      <p className="mt-2 text-sm">
        Each percentage is an estimate worked out from the family tree and the results entered. It is not a test result. Please
        check the tree and the numbers with your doctor or genetic counsellor.
      </p>
    </div>
  );
}

function Assumptions({ ped }: { ped: Pedigree }) {
  const s = ped.settings;
  return (
    <section className="print-only lg:col-span-5" aria-label="Assumptions used">
      <h2 className="text-lg">Assumptions used</h2>
      <ul className="mt-1 list-disc pl-5 text-sm">
        <li>Inheritance: {MODE_NAMES[s.mode]}</li>
        <li>Variant allele frequency: {s.alleleFreq}</li>
        <li>Test detects the family variant: {Math.round(s.testSensitivity * 100)}%</li>
        <li>New-variant rate per transmission: {s.mutationRate ?? 0}</li>
        <li>Affected or unaffected status {s.usePhenotype ? "is" : "is not"} used in the calculation</li>
      </ul>
    </section>
  );
}

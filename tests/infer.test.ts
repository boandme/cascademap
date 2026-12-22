import { describe, expect, it } from "vitest";
import { infer } from "@/lib/infer";
import { defaultSettings, getExample } from "@/lib/examples";
import type { Pedigree, Person } from "@/lib/types";
import { parsePedigree } from "@/lib/validate";

const P = (id: string, sex: "M" | "F", extra: Partial<Person> = {}): Person => ({ id, sex, test: null, status: "unknown", ...extra });
const carrier = (r: ReturnType<typeof infer>, id: string) => {
  if (!r.ok) throw new Error(r.error);
  return r.people.find((p) => p.id === id)!.carrier;
};

describe("Mendelian basics (autosomal dominant, rare variant)", () => {
  const ped = getExample("hboc").pedigree;
  const r = infer(ped);
  it("first-degree relatives are about 1/2", () => {
    for (const id of ["mom", "dad", "bro", "sis", "dau"]) expect(carrier(r, id)).toBeCloseTo(0.5, 2);
  });
  it("second-degree relatives about 1/4, cousins about 1/8", () => {
    expect(carrier(r, "aunt")).toBeCloseTo(0.25, 2);
    expect(carrier(r, "uncle")).toBeCloseTo(0.25, 2);
    expect(carrier(r, "c1")).toBeCloseTo(0.125, 2);
  });
  it("married-in relatives stay near the population rate", () => {
    expect(carrier(r, "auntH")).toBeCloseTo(2 * 0.00125, 3);
  });
  it("ranks a parent first: their result splits the family tree", () => {
    if (!r.ok) throw new Error();
    expect(["mom", "dad"]).toContain(r.ranking[0].id);
    const neg = r.ranking[0].outcomes.find((o) => o.copies === 0)!;
    // if one parent is negative the other becomes (near) obligate
    expect(neg.settles.length).toBeGreaterThanOrEqual(1);
  });
});

describe("evidence propagates", () => {
  it("a negative mother makes the father an obligate carrier (no new variants)", () => {
    const r = infer(getExample("lynch").pedigree);
    expect(carrier(r, "dad")).toBeGreaterThan(0.999);
    if (r.ok) expect(r.people.find((p) => p.id === "dad")!.obligate).toBe(true);
    expect(carrier(r, "aunt")).toBeCloseTo(0.5, 2);
    expect(carrier(r, "c1")).toBeCloseTo(0.25, 2);
    expect(carrier(r, "sis")).toBeCloseTo(0.5, 2);
  });
  it("a small new-variant rate stops the father from being certain", () => {
    const ped = getExample("lynch").pedigree;
    const r = infer({ ...ped, settings: { ...ped.settings, mutationRate: 0.001 } });
    expect(carrier(r, "dad")).toBeLessThan(0.999);
    expect(carrier(r, "dad")).toBeGreaterThan(0.5);
  });
  it("impossible evidence is reported, not hidden", () => {
    const ped: Pedigree = {
      probandId: "k",
      settings: defaultSettings("AD"),
      people: [P("f", "M", { test: 0 }), P("m", "F", { test: 0 }), P("k", "F", { fatherId: "f", motherId: "m", test: 1 })],
    };
    const r = infer(ped);
    expect(r.ok).toBe(false);
  });
});

describe("published worked examples (Ogino & Wilson, J Mol Diagn 2004)", () => {
  it("Kennedy disease: carrier mother, two affected brothers, three unaffected sons -> 1/9", () => {
    const r = infer(getExample("kennedy").pedigree);
    expect(carrier(r, "you")).toBeCloseTo(1 / 9, 3);
  });
  it("Kennedy disease without the sons -> 1/2", () => {
    const ped = getExample("kennedy").pedigree;
    const r = infer({ ...ped, people: ped.people.filter((p) => !p.id.startsWith("s")) });
    expect(carrier(r, "you")).toBeCloseTo(0.5, 3);
  });
  // The textbook treats parents of an affected child as exactly heterozygous; with a rare
  // allele the exact pedigree answer converges to it.
  const rareCf = () => {
    const ped = getExample("cf").pedigree;
    return { ...ped, settings: { ...ped.settings, alleleFreq: 1e-5 } };
  };
  it("CF: unaffected sister of an affected brother has prior 2/3", () => {
    const ped = rareCf();
    const r = infer({ ...ped, people: ped.people.map((p) => (p.id === "you" ? { ...p, test: null } : p)) });
    expect(carrier(r, "you")).toBeCloseTo(2 / 3, 3);
  });
  it("CF: negative on a 90%-sensitive panel -> 1/6", () => {
    expect(carrier(infer(rareCf()), "you")).toBeCloseTo(1 / 6, 3);
  });
  it("CF at a realistic allele frequency (q = 0.02) is slightly above the textbook value", () => {
    const c = carrier(infer(getExample("cf").pedigree), "you");
    expect(c).toBeGreaterThan(1 / 6);
    expect(c).toBeLessThan(0.18);
  });
});

describe("X-linked transmission", () => {
  it("sons of an affected man are clear, daughters are obligate carriers", () => {
    const ped: Pedigree = {
      probandId: "d",
      settings: { ...defaultSettings("XLR"), penetrance: [{ age: 0, risk: 1 }] },
      people: [
        P("f", "M", { status: "affected" }),
        P("m", "F"),
        P("d", "F", { fatherId: "f", motherId: "m" }),
        P("s", "M", { fatherId: "f", motherId: "m" }),
      ],
    };
    const r = infer(ped);
    expect(carrier(r, "d")).toBeGreaterThan(0.999);
    expect(carrier(r, "s")).toBeLessThan(0.001);
  });
});

describe("information gain", () => {
  it("is never negative and is zero for a family with nothing left to learn", () => {
    const ped: Pedigree = {
      probandId: "a",
      settings: defaultSettings("AD"),
      people: [P("a", "F", { test: 1 })],
    };
    const r = infer(ped);
    if (!r.ok) throw new Error();
    expect(r.ranking.length).toBe(0);
    const r2 = infer(getExample("hboc").pedigree);
    if (!r2.ok) throw new Error();
    for (const rec of r2.ranking) expect(rec.infoGain).toBeGreaterThanOrEqual(0);
    const sum = r2.ranking[0].outcomes.reduce((s, o) => s + o.probability, 0);
    expect(sum).toBeCloseTo(1, 6);
  });
  it("runs fast enough for an interactive page", () => {
    const r = infer(getExample("hboc").pedigree);
    if (!r.ok) throw new Error();
    expect(r.ms).toBeLessThan(2000);
  });
});

describe("validation", () => {
  it("rejects a single listed parent and cycles", () => {
    expect(typeof parsePedigree({ settings: defaultSettings(), people: [P("a", "F", { fatherId: "b" }), P("b", "M")] })).toBe("string");
    expect(
      typeof parsePedigree({
        settings: defaultSettings(),
        people: [P("a", "F", { fatherId: "b", motherId: "c" }), P("b", "M", { fatherId: "x", motherId: "a" }), P("c", "F"), P("x", "M")],
      }),
    ).toBe("string");
  });
  it("accepts every bundled example", () => {
    for (const k of ["hboc", "lynch", "kennedy", "cf"]) expect(typeof parsePedigree(getExample(k).pedigree)).toBe("object");
  });
});

import { relationshipLabels } from "@/lib/relationships";
describe("relationship labels", () => {
  it("names relatives relative to the proband", () => {
    const l = relationshipLabels(getExample("hboc").pedigree);
    expect(l.get("you")).toBe("You");
    expect(l.get("mom")).toBe("Mother");
    expect(l.get("aunt")).toBe("Maternal aunt");
    expect(l.get("uncle")).toBe("Paternal uncle");
    expect(l.get("c1")).toBe("Maternal first cousin");
    expect(l.get("mgm")).toBe("Maternal grandmother");
    expect(l.get("auntH")).toBe("Maternal aunt's partner");
    expect(l.get("partner")).toBe("Your partner");
    expect(l.get("dau")).toBe("Daughter");
    expect(l.get("sis")).toBe("Sister");
  });
  it("detects half-siblings", () => {
    const l = relationshipLabels({
      probandId: "a",
      settings: defaultSettings(),
      people: [P("f", "M"), P("m1", "F"), P("m2", "F"), P("a", "F", { fatherId: "f", motherId: "m1" }), P("b", "M", { fatherId: "f", motherId: "m2" })],
    });
    expect(l.get("b")).toBe("Half-brother");
  });
});

import { writeLetter } from "@/lib/letter";
describe("family letters", () => {
  it("states the estimate, says it is not a test result, and points to a clinician", () => {
    const l = writeLetter(getExample("hboc").pedigree, "aunt", { from: "Maya" });
    if (typeof l === "string") throw new Error(l);
    expect(l.body).toContain("Dear [Aunt's name],");
    expect(l.body).toContain("25%");
    expect(l.body).toContain("1 in 4");
    expect(l.body).toContain("not a test result");
    expect(l.body).toMatch(/genetic counsellor/);
    expect(l.body).toContain("BRCA2");
  });
  it("handles obligate carriers and refuses the proband", () => {
    const l = writeLetter(getExample("lynch").pedigree, "dad");
    if (typeof l === "string") throw new Error(l);
    expect(l.body).toContain("very likely that you carry it");
    expect(typeof writeLetter(getExample("lynch").pedigree, "you")).toBe("string");
  });
});

describe("dominant test outcomes", () => {
  it("offers only negative / positive for a dominant condition", () => {
    const r = infer(getExample("hboc").pedigree);
    if (!r.ok) throw new Error();
    for (const rec of r.ranking) expect(rec.outcomes.map((o) => o.label).sort()).toEqual(["Negative", "Positive"]);
  });
});

describe("letters to partners", () => {
  it("doesn't tell a married-in partner they may have inherited it", () => {
    const l = writeLetter(getExample("hboc").pedigree, "partner");
    if (typeof l === "string") throw new Error(l);
    expect(l.body).toContain("aren't my blood relative");
    expect(l.body).not.toContain("may have inherited");
  });
});

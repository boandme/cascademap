import { describe, expect, it } from "vitest";
import { infer } from "@/lib/infer";
import { getExample } from "@/lib/examples";
import { familyPlan } from "@/lib/plan";
import type { InferenceResult, Pedigree } from "@/lib/types";

const run = (ped: Pedigree) => {
  const r = infer(ped);
  if (!r.ok) throw new Error(r.error);
  return familyPlan(ped, r as InferenceResult);
};

describe("familyPlan (fresh positive BRCA-type result)", () => {
  const ped = getExample("hboc").pedigree;
  const plan = run(ped);
  it("tests a parent first, offering both parents as equal choices", () => {
    expect(plan.first.map((f) => f.id).sort()).toEqual(["dad", "mom"]);
  });
  it("tells siblings and children now: their 50% does not depend on which parent carries it", () => {
    expect(plan.now.map((n) => n.id).sort()).toEqual(["bro", "dau", "sis"]);
  });
  it("waits on aunts, uncles and cousins, whose chance swings with the parents' result", () => {
    const ids = plan.wait.map((w) => w.id);
    for (const id of ["aunt", "uncle", "c1", "c2"]) expect(ids).toContain(id);
    const aunt = plan.wait.find((w) => w.id === "aunt")!;
    expect(aunt.range[0]).toBeLessThan(0.01);
    expect(aunt.range[1]).toBeGreaterThan(0.45);
  });
  it("leaves married-in partners out as near the population rate", () => {
    expect(plan.lowCount).toBeGreaterThanOrEqual(2);
    expect([...plan.first, ...plan.now, ...plan.wait].map((e) => e.id)).not.toContain("auntH");
  });
});

describe("minors", () => {
  it("never puts a child first and flags them", () => {
    const ped = structuredClone(getExample("hboc").pedigree);
    ped.people.find((p) => p.id === "dau")!.age = 12;
    const plan = run(ped);
    expect(plan.first.some((f) => f.id === "dau")).toBe(false);
    expect(plan.now.find((n) => n.id === "dau")!.minor).toBe(true);
  });
});

describe("every example family", () => {
  it("produces a plan where nobody appears twice", async () => {
    const { EXAMPLES } = await import("@/lib/examples");
    for (const ex of EXAMPLES) {
      const plan = run(ex.pedigree);
      const ids = [...plan.first, ...plan.now, ...plan.wait].map((e) => e.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

describe("nextStep", () => {
  it("gives each person in the BRCA2 family a step that matches the plan", async () => {
    const { nextStep } = await import("@/lib/plan");
    const ped = getExample("hboc").pedigree;
    const plan = run(ped);
    expect(nextStep(ped, plan, "you").kind).toBe("proband");
    expect(nextStep(ped, plan, "mom").kind).toBe("first");
    expect(nextStep(ped, plan, "sis").kind).toBe("now");
    expect(nextStep(ped, plan, "aunt").kind).toBe("wait");
    expect(nextStep(ped, plan, "auntH").kind).toBe("low");
    expect(nextStep(ped, plan, "mgm").kind).toBe("deceased");
  });
  it("marks tested relatives and flags minors in the words", async () => {
    const { nextStep } = await import("@/lib/plan");
    const ped = structuredClone(getExample("lynch").pedigree);
    expect(nextStep(ped, run(ped), "mom")).toEqual({ kind: "tested", text: "Tested negative" });
    const h = structuredClone(getExample("hboc").pedigree);
    h.people.find((p) => p.id === "dau")!.age = 12;
    const s = nextStep(h, run(h), "dau");
    expect(s.kind).toBe("now");
    expect(s.text).toMatch(/under 18/);
  });
});

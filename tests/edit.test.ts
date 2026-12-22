import { describe, expect, it } from "vitest";
import { addChild, addParents, addSibling, removePerson } from "@/lib/edit";
import { defaultSettings } from "@/lib/examples";
import { infer } from "@/lib/infer";
import { parsePedigree } from "@/lib/validate";
import type { Pedigree } from "@/lib/types";

const start: Pedigree = { probandId: "you", settings: defaultSettings("AD"), people: [{ id: "you", sex: "F", test: 1, status: "unknown" }] };

describe("editing a family", () => {
  it("builds a valid tree step by step and the maths follows", () => {
    let ped = addParents(start, "you").ped;
    const sib = addSibling(ped, "you", "M");
    ped = sib.ped;
    const kid = addChild(ped, "you", "F");
    ped = kid.ped;
    const grandkid = addChild(ped, sib.siblingId, "M");
    ped = grandkid.ped;
    expect(typeof parsePedigree(ped)).toBe("object");
    const r = infer(ped);
    if (!r.ok) throw new Error(r.error);
    const c = (id: string) => r.people.find((p) => p.id === id)!.carrier;
    expect(c(sib.siblingId)).toBeCloseTo(0.5, 2);
    expect(c(kid.childId)).toBeCloseTo(0.5, 2);
    expect(c(grandkid.childId)).toBeCloseTo(0.25, 2);
  });
  it("adding a sibling to someone without parents creates the parents", () => {
    const r = addSibling(start, "you", "F");
    expect(r.ped.people.length).toBe(4);
    expect(typeof parsePedigree(r.ped)).toBe("object");
  });
  it("won't remove a parent or the proband", () => {
    const ped = addParents(start, "you").ped;
    const dad = ped.people.find((p) => p.sex === "M")!;
    expect(removePerson(ped, dad.id).error).toBeTruthy();
    expect(removePerson(ped, "you").error).toBeTruthy();
  });
});

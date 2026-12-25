import { describe, expect, it } from "vitest";
import { fromPed, toPed } from "@/lib/ped";
import { getExample, defaultSettings } from "@/lib/examples";
import { infer } from "@/lib/infer";

describe("PED files", () => {
  it("round-trips the structure and affected status of an example family", () => {
    const ped = getExample("hboc").pedigree;
    const text = toPed(ped);
    expect(text.split("\n")[0].split("\t")).toHaveLength(6);
    const back = fromPed(text, ped.settings);
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect(back.pedigree.people).toHaveLength(ped.people.length);
    const you = back.pedigree.people.find((p) => p.id === "you")!;
    expect(you).toMatchObject({ sex: "F", fatherId: "dad", motherId: "mom", status: "affected", test: null });
  });
  it("adds missing parents as founders and runs through the engine", () => {
    const r = fromPed("F1 kid dad mom 2 0\nF1 sib dad mom 1 1\n", defaultSettings("AD"));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.pedigree.people.map((p) => p.id).sort()).toEqual(["dad", "kid", "mom", "sib"]);
    r.pedigree.people.find((p) => p.id === "kid")!.test = 1;
    expect(infer(r.pedigree).ok).toBe(true);
  });
  it("explains what is wrong with a bad file", () => {
    const s = defaultSettings("AD");
    expect(fromPed("", s)).toMatchObject({ ok: false });
    expect(fromPed("F1 a b 1 0", s)).toMatchObject({ ok: false, error: expect.stringMatching(/six columns/) });
    expect(fromPed("F1 a dad 0 1 0", s)).toMatchObject({ ok: false, error: expect.stringMatching(/one parent/) });
    expect(fromPed("F1 a 0 0 3 0", s)).toMatchObject({ ok: false, error: expect.stringMatching(/sex/) });
  });
});

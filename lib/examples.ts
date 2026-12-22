import type { Pedigree, Person, Settings } from "./types";

export const DEFAULT_PENETRANCE_AD = [
  { age: 30, risk: 0.05 },
  { age: 50, risk: 0.3 },
  { age: 70, risk: 0.6 },
];

export function defaultSettings(mode: Settings["mode"] = "AD"): Settings {
  return {
    mode,
    alleleFreq: mode === "AD" ? 0.00125 : mode === "AR" ? 0.02 : 0.0001,
    testSensitivity: 1,
    mutationRate: 0,
    usePhenotype: mode !== "AD",
    penetrance: mode === "AD" ? DEFAULT_PENETRANCE_AD : [{ age: 0, risk: 1 }],
    phenocopy: 0,
    hetFemalePenetrance: 0,
  };
}

const P = (id: string, sex: "M" | "F", extra: Partial<Person> = {}): Person => ({
  id,
  sex,
  test: null,
  status: "unknown",
  ...extra,
});

export interface Example {
  key: string;
  title: string;
  blurb: string;
  pedigree: Pedigree;
}

export const EXAMPLES: Example[] = [
  {
    key: "hboc",
    title: "Just got a positive result",
    blurb:
      "A woman tests positive for a familial BRCA-type variant. Nobody else has been tested yet. Who should hear first, and whose test tells the family the most?",
    pedigree: {
      probandId: "you",
      settings: { ...defaultSettings("AD"), condition: "hereditary breast and ovarian cancer", gene: "BRCA2" },
      people: [
        P("mgf", "M", { deceased: true }),
        P("mgm", "F", { deceased: true }),
        P("pgf", "M", { deceased: true }),
        P("pgm", "F", { deceased: true }),
        P("dad", "M", { fatherId: "pgf", motherId: "pgm", age: 71 }),
        P("mom", "F", { fatherId: "mgf", motherId: "mgm", age: 68 }),
        P("aunt", "F", { fatherId: "mgf", motherId: "mgm", age: 64 }),
        P("auntH", "M", { age: 66 }),
        P("uncle", "M", { fatherId: "pgf", motherId: "pgm", age: 74 }),
        P("c1", "F", { fatherId: "auntH", motherId: "aunt", age: 38 }),
        P("c2", "M", { fatherId: "auntH", motherId: "aunt", age: 35 }),
        P("you", "F", { fatherId: "dad", motherId: "mom", age: 42, test: 1, status: "affected" }),
        P("bro", "M", { fatherId: "dad", motherId: "mom", age: 45 }),
        P("sis", "F", { fatherId: "dad", motherId: "mom", age: 38 }),
        P("partner", "M", { age: 44 }),
        P("dau", "F", { fatherId: "partner", motherId: "you", age: 19 }),
      ],
    },
  },
  {
    key: "lynch",
    title: "Two results already in",
    blurb:
      "Lynch syndrome. The proband is positive and his mother tested negative, so the variant almost certainly came from his father's side. Watch the father become an obligate carrier.",
    pedigree: {
      probandId: "you",
      settings: { ...defaultSettings("AD"), alleleFreq: 0.0014, condition: "Lynch syndrome", gene: "MLH1" },
      people: [
        P("pgf", "M", { deceased: true }),
        P("pgm", "F", { age: 88 }),
        P("dad", "M", { fatherId: "pgf", motherId: "pgm", age: 63 }),
        P("mom", "F", { age: 61, test: 0 }),
        P("aunt", "F", { fatherId: "pgf", motherId: "pgm", age: 59 }),
        P("auntH", "M", { age: 60 }),
        P("uncle", "M", { fatherId: "pgf", motherId: "pgm", age: 57 }),
        P("uncleW", "F", { age: 55 }),
        P("c1", "F", { fatherId: "auntH", motherId: "aunt", age: 33 }),
        P("c2", "F", { fatherId: "auntH", motherId: "aunt", age: 30 }),
        P("c3", "M", { fatherId: "uncle", motherId: "uncleW", age: 28 }),
        P("you", "M", { fatherId: "dad", motherId: "mom", age: 36, test: 1, status: "affected" }),
        P("sis", "F", { fatherId: "dad", motherId: "mom", age: 32 }),
      ],
    },
  },
  {
    key: "kennedy",
    title: "X-linked: Kennedy disease",
    blurb:
      "The worked example from Ogino & Wilson (2004): two affected brothers, a carrier mother and three unaffected sons. Her carrier risk drops from 1/2 to 1/9.",
    pedigree: {
      probandId: "you",
      settings: {
        ...defaultSettings("XLR"),
        penetrance: [{ age: 0, risk: 1 }],
        condition: "Kennedy disease (spinal and bulbar muscular atrophy)",
        gene: "AR",
      },
      people: [
        P("gf", "M", { age: 75 }),
        P("gm", "F", { age: 73, test: 1 }),
        P("b1", "M", { fatherId: "gf", motherId: "gm", age: 50, status: "affected" }),
        P("b2", "M", { fatherId: "gf", motherId: "gm", age: 47, status: "affected" }),
        P("you", "F", { fatherId: "gf", motherId: "gm", age: 45 }),
        P("hus", "M", { age: 46 }),
        P("s1", "M", { fatherId: "hus", motherId: "you", age: 24, status: "unaffected" }),
        P("s2", "M", { fatherId: "hus", motherId: "you", age: 22, status: "unaffected" }),
        P("s3", "M", { fatherId: "hus", motherId: "you", age: 20, status: "unaffected" }),
      ],
    },
  },
  {
    key: "cf",
    title: "Recessive: cystic fibrosis",
    blurb:
      "An unaffected woman whose brother had CF tests negative on a panel that detects 90% of variants. Ogino & Wilson's answer: 1/6.",
    pedigree: {
      probandId: "you",
      settings: { ...defaultSettings("AR"), alleleFreq: 0.02, testSensitivity: 0.9, condition: "cystic fibrosis", gene: "CFTR" },
      people: [
        P("dad", "M", { age: 60 }),
        P("mom", "F", { age: 58 }),
        P("bro", "M", { fatherId: "dad", motherId: "mom", deceased: true, status: "affected" }),
        P("you", "F", { fatherId: "dad", motherId: "mom", age: 29, status: "unaffected", test: 0 }),
      ],
    },
  },
];

export function getExample(key: string): Example {
  return EXAMPLES.find((e) => e.key === key) ?? EXAMPLES[0];
}

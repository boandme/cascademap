export type Sex = "M" | "F";
export type Mode = "AD" | "AR" | "XLR";
/** Number of copies of the family variant a test found. null = not tested. */
export type TestResult = null | 0 | 1 | 2;
export type Status = "unknown" | "affected" | "unaffected";

export interface Person {
  id: string;
  sex: Sex;
  /** Optional nickname or initials. Never required. */
  name?: string;
  fatherId?: string;
  motherId?: string;
  age?: number;
  deceased?: boolean;
  test: TestResult;
  status: Status;
}

export interface PenetrancePoint {
  age: number;
  /** Cumulative chance of being affected by this age, 0..1 */
  risk: number;
}

export interface Settings {
  mode: Mode;
  /** Population frequency of the variant allele (q). */
  alleleFreq: number;
  /** Chance the test detects a copy of the variant that is present (per allele). */
  testSensitivity: number;
  /** Chance a new variant arises in a transmitted gamete. */
  mutationRate: number;
  /** Use affected / unaffected status as evidence. */
  usePhenotype: boolean;
  /** Cumulative penetrance curve for people with the at-risk genotype. */
  penetrance: PenetrancePoint[];
  /** Chance of being affected without the at-risk genotype (phenocopy), by any age. */
  phenocopy: number;
  /** X-linked only: cumulative penetrance multiplier for heterozygous females (0 = never affected). */
  hetFemalePenetrance: number;
  condition?: string;
  gene?: string;
}

export interface Pedigree {
  people: Person[];
  probandId: string;
  /** Pairs of partners that have no children yet. */
  partners?: [string, string][];
  settings: Settings;
}

export interface PersonResult {
  id: string;
  /** P(genotype = 0, 1, 2). For XLR males index 2 is always 0. */
  genotype: [number, number, number];
  /** P(at least one copy) */
  carrier: number;
  obligate: boolean;
  cleared: boolean;
}

export interface Shift {
  id: string;
  before: number;
  after: number;
}

export interface Outcome {
  label: string;
  copies: number;
  probability: number;
  /** People whose carrier probability becomes <=1% or >=99% because of this result. */
  settles: Shift[];
  /** People whose carrier probability moves by at least 10 percentage points. */
  moves: Shift[];
}

export interface Recommendation {
  id: string;
  /** Expected reduction in total genotype uncertainty across living untested relatives, bits. */
  infoGain: number;
  outcomes: Outcome[];
  /** Expected number of relatives (other than this person) whose status becomes settled. */
  expectedSettled: number;
}

export interface InferenceResult {
  ok: true;
  people: PersonResult[];
  totalUncertainty: number;
  ranking: Recommendation[];
  ms: number;
}

export interface InferenceError {
  ok: false;
  error: string;
}

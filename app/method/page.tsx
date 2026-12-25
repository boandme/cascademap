import type { Metadata } from "next";

export const metadata: Metadata = { title: "Method · CascadeMap" };

function Eq({ children }: { children: React.ReactNode }) {
  return <p className="my-3 overflow-x-auto rounded-lg bg-paper px-4 py-3 font-mono text-sm">{children}</p>;
}

export default function Method() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 leading-relaxed">
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">How CascadeMap computes each number</h1>
      <p className="mt-4 text-lg text-muted">
        Everything is exact probability over a model you can read below. No sampling, no trained model, no hidden presets.
      </p>

      <h2 className="mt-10 text-xl font-semibold">1. The model</h2>
      <p className="mt-2">
        Each person <i>i</i> has an unknown genotype <i>g<sub>i</sub></i>: the number of copies of the family variant they carry (0, 1
        or 2; for males under X-linked inheritance, 0 or 1). The family tree defines a Bayesian network:
      </p>
      <ul className="mt-3 list-disc space-y-2 pl-6">
        <li>
          <strong>Founders</strong> (people whose parents aren&apos;t in the tree) get Hardy–Weinberg priors from the variant allele
          frequency <i>q</i>: P(0) = (1−q)², P(1) = 2q(1−q), P(2) = q². X-linked males: P(1) = q.
        </li>
        <li>
          <strong>Everyone else</strong> inherits by Mendel&apos;s first law: a parent with <i>g</i> copies passes the variant on with
          probability <i>g</i>/2, plus an optional new-variant rate μ for a copy that wasn&apos;t there. Under X-linked inheritance, sons
          get their X only from their mother and daughters always get their father&apos;s X.
        </li>
        <li>
          <strong>Test results</strong> are evidence. Each copy that is present is detected with probability <i>s</i> (100% for a
          targeted test of a known family variant; 90% reproduces the CF panel example), and there are no false positives. For a
          dominant condition the test reads positive or negative: P(negative | g) = (1−s)<sup>g</sup>. For recessive and X-linked
          conditions it reports the number of copies <i>k</i>, with likelihood C(g,k)·s<sup>k</sup>(1−s)<sup>g−k</sup>.
        </li>
        <li>
          <strong>Affected / unaffected status</strong> (optional) uses an editable cumulative penetrance curve <i>f</i>(age): P(affected
          by this age | at-risk genotype) = f(age), with an editable phenocopy rate for people without it. It is off by default for
          adult-onset dominant conditions because penetrance varies by gene and population.
        </li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold">2. Exact inference</h2>
      <p className="mt-2">The posterior for person <i>j</i> sums the joint distribution over every other person&apos;s genotype:</p>
      <Eq>P(g_j | evidence) ∝ Σ over all other g  Π_founders P(g_i) · Π_children P(g_c | g_father, g_mother) · Π_i P(evidence_i | g_i)</Eq>
      <p>
        Summing naively over 3<sup>n</sup> combinations grows fast (43 million terms for 16 people, over 10<sup>19</sup> for 40, and the
        ranking repeats it for every candidate and result), so the engine uses
        variable elimination: it multiplies the factors that mention one person, sums that person out, and repeats, choosing at each
        step the person whose elimination creates the smallest table. Family trees are close to trees, so the tables stay tiny and a
        full update with the ranking takes milliseconds. Loops (for example cousins who have children together) are
        handled exactly too, because elimination works on any graph.
      </p>
      <p className="mt-3">
        If the evidence has probability zero (two parents who both tested negative and a positive child, with μ = 0), the planner says
        so instead of showing numbers.
      </p>

      <h2 className="mt-10 text-xl font-semibold">3. Who to test next</h2>
      <p className="mt-2">
        Uncertainty in the family is the sum of the Shannon entropies of every living person&apos;s genotype distribution. For each
        living, untested relative <i>c</i>, the engine considers each possible test result <i>r</i>, re-runs exact inference with that
        result added, and computes the expected information gain:
      </p>
      <Eq>IG(c) = H(family) − Σ_r P(r) · H(family | c tests r)</Eq>
      <p>
        Relatives are ranked by IG in bits. To make the number readable, the planner also lists, for each possible result, who would be
        settled (carrier chance moving from between 1% and 99% to ≤1% or ≥99%) and who would move by 10 percentage points or more.
      </p>
      <p className="mt-3">
        The ranking is a statement about information, not a recommendation to test anyone. Whether to test is the relative&apos;s choice;
        testing children for adult-onset conditions is usually deferred (ASHG, Botkin et al. 2015).
      </p>
      <p className="mt-3">
        <strong>Who to contact, in order.</strong> Step 1 is the top-ranked adult (relatives within 0.05 bits of the top are offered
        together, such as both parents). Step 2 is every other living, untested relative at 1% or more whose carrier chance moves by less
        than 10 points under every likely result of step 1, so there is no reason to wait. Step 3 is everyone whose chance does move, shown
        as the range it could land in.
      </p>

      <h2 className="mt-10 text-xl font-semibold">4. Validation</h2>
      <p className="mt-2">The automated test suite checks the engine against cases with known answers:</p>
      <ul className="mt-3 list-disc space-y-1.5 pl-6">
        <li>Kennedy disease, carrier mother, two affected brothers, three unaffected sons: 1/9 (Ogino &amp; Wilson 2004).</li>
        <li>Cystic fibrosis, unaffected sister of an affected brother: 2/3; after a negative 90%-detection panel: 1/6.</li>
        <li>Rare dominant variant: parents, siblings and children 1/2, aunts and uncles 1/4, first cousins 1/8.</li>
        <li>A negative mother makes the father an obligate carrier; a small μ keeps him below certainty.</li>
        <li>X-linked: daughters of an affected man are obligate carriers, his sons are clear.</li>
        <li>Expected outcomes sum to 1 and information gain is never negative.</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold">5. Limits</h2>
      <ul className="mt-3 list-disc space-y-1.5 pl-6">
        <li>One variant at a time. It does not estimate cancer risk the way BOADICEA/CanRisk or BRCAPRO do.</li>
        <li>Penetrance and phenocopy values are user assumptions. The default AD curve is a placeholder for teaching, not a gene estimate.</li>
        <li>No linkage, no reduced fertility, no mosaicism; people are assumed to be biological relatives as drawn.</li>
        <li>Family trees up to 40 people.</li>
        <li>
          A family can be saved as a CascadeMap file, or exported and opened as a six-column PED (LINKAGE) file: family, person, father,
          mother, sex and affected status. PED holds no test results or ages, so those are entered after opening one.
        </li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold">References</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-6 text-sm">
        <li>
          Ogino S, Wilson RB. Bayesian analysis and risk assessment in genetic counseling and testing. <i>J Mol Diagn</i>{" "}
          2004;6(1):1–9. <a className="text-brand underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC1867463">PMC1867463</a>
        </li>
        <li>
          Caswell-Jin JL, et al. Cascade genetic testing of relatives for hereditary cancer risk: results of an online initiative.{" "}
          <i>J Natl Cancer Inst</i> 2018;111(1):95–98.{" "}
          <a className="text-brand underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6335111">PMC6335111</a>
        </li>
        <li>
          Centers for Disease Control and Prevention. Cascade testing.{" "}
          <a className="text-brand underline" href="https://www.cdc.gov/cascade-testing/about/index.html">cdc.gov/cascade-testing</a>
        </li>
        <li>
          Botkin JR, Belmont JW, Berg JS, et al. Points to consider: ethical, legal, and psychosocial implications of genetic testing in
          children and adolescents. <i>Am J Hum Genet</i> 2015;97(1):6–21.{" "}
          <a className="text-brand underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4570999">PMC4570999</a>
        </li>
      </ol>
    </article>
  );
}

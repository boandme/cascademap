import type { Metadata } from "next";
import Link from "next/link";
import { BayesTable } from "@/components/BayesTable";
import { SonsExplorer } from "@/components/SonsExplorer";

export const metadata: Metadata = { title: "Learn the maths · CascadeMap" };

export default function Learn() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-10">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-teal">Teaching mode</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Bayesian risk, one table at a time</h1>
        <p className="mt-3 max-w-3xl text-lg text-muted">
          Genetic counsellors combine what inheritance predicts (the prior) with what has been observed (the conditional) to get an
          updated risk (the posterior). These are the worked examples from Ogino and Wilson&apos;s review of Bayesian analysis in
          genetic counselling. CascadeMap&apos;s engine reproduces each one from a drawn family tree, and the test suite checks it.
        </p>
      </header>

      <section className="card grid gap-8 p-6 md:grid-cols-2 md:items-start" aria-labelledby="k-h">
        <div>
          <h2 id="k-h" className="text-xl font-semibold">1. Kennedy disease (X-linked)</h2>
          <p className="mt-2 text-muted">
            A woman&apos;s two brothers have Kennedy disease (spinal and bulbar muscular atrophy, from a CAG repeat expansion in the
            androgen receptor gene). Her mother is an obligate carrier, so before anything else is known her own chance of being a
            carrier is 1/2. She has three sons, all unaffected.
          </p>
          <p className="mt-3 text-muted">
            If she were a carrier, each son would have had a 1/2 chance of being affected; three unaffected sons had a (1/2)³ = 1/8
            chance. Move the slider to see how the evidence accumulates.
          </p>
          <Link href="/planner?example=kennedy" className="btn btn-primary mt-4">Open this family in the planner</Link>
        </div>
        <SonsExplorer />
      </section>

      <section className="card grid gap-8 p-6 md:grid-cols-2 md:items-start" aria-labelledby="cf-h">
        <div>
          <h2 id="cf-h" className="text-xl font-semibold">2. Cystic fibrosis (autosomal recessive)</h2>
          <p className="mt-2 text-muted">
            An unaffected woman&apos;s brother died of CF. Both parents must be carriers, so of her four equally likely genotypes one
            (two copies) is ruled out because she is unaffected, leaving a 2/3 prior. She then tests negative on a panel that detects
            90% of disease alleles: a carrier would test negative only 1 time in 10.
          </p>
          <p className="mt-3 text-muted">
            The textbook assumes her parents are exactly heterozygous. With a realistic allele frequency (q = 0.02) the full pedigree
            calculation allows a small chance that a parent carries two copies, and gives about 17.2% instead of 16.7%. The planner
            shows the exact figure; set q very low and it converges to 1/6.
          </p>
          <Link href="/planner?example=cf" className="btn btn-primary mt-4">Open this family in the planner</Link>
        </div>
        <BayesTable
          caption="Bayesian table"
          rows={[
            { label: "Prior", carrier: "2/3", non: "1/3" },
            { label: "Conditional (negative, 90% detection)", carrier: "1/10", non: "≈ 1" },
            { label: "Joint", carrier: "1/15", non: "1/3" },
            { label: "Posterior", carrier: "1/6", non: "5/6" },
          ]}
        />
      </section>

      <section className="card grid gap-8 p-6 md:grid-cols-2 md:items-start" aria-labelledby="dmd-h">
        <div>
          <h2 id="dmd-h" className="text-xl font-semibold">3. Duchenne muscular dystrophy (an imperfect test)</h2>
          <p className="mt-2 text-muted">
            A woman&apos;s brother and maternal uncle are affected, so her mother is essentially an obligate carrier and her prior is
            1/2. A serum creatine kinase (CK) test comes back normal. In carrier women this test is raised about 67% of the time and is
            normal in 95% of non-carriers, so a normal result is only weak evidence.
          </p>
          <p className="mt-3 text-muted">
            The planner models DNA tests for a known family variant, which have no false positives. This example shows why the same
            Bayesian logic still works for a test with both kinds of error.
          </p>
        </div>
        <BayesTable
          caption="Bayesian table"
          rows={[
            { label: "Prior", carrier: "0.50", non: "0.50" },
            { label: "Conditional (normal CK)", carrier: "0.33", non: "0.95" },
            { label: "Joint", carrier: "0.165", non: "0.475" },
            { label: "Posterior", carrier: "≈ 0.26", non: "≈ 0.74" },
          ]}
        />
      </section>

      <section className="card p-6" aria-labelledby="cascade-h">
        <h2 id="cascade-h" className="text-xl font-semibold">4. From one person to the whole family</h2>
        <p className="mt-2 max-w-3xl text-muted">
          A hand calculation works one consultand at a time. In a real family, every result changes everyone else&apos;s numbers: a
          negative mother makes the father an obligate carrier, which doubles his sister&apos;s chance, which doubles her children&apos;s.
          CascadeMap does the same Bayesian update for every person at once, exactly, by summing over every combination of genotypes the
          family could have (see the <Link className="text-brand underline" href="/method">method</Link>).
        </p>
      </section>

      <p className="text-sm text-muted">
        Reference: Ogino S, Wilson RB. Bayesian analysis and risk assessment in genetic counseling and testing.{" "}
        <i>J Mol Diagn</i> 2004;6(1):1–9.{" "}
        <a className="underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC1867463">PMC1867463</a>
      </p>
    </div>
  );
}

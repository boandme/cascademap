import Link from "next/link";
import { HeroDemo } from "@/components/HeroDemo";

export default function Home() {
  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 lg:grid-cols-2 lg:items-center lg:py-16">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-teal">Cascade genetic testing planner</p>
            <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              One positive result. <span className="text-brand">A whole family to tell.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              Draw your family, enter the genetic results you already have, and CascadeMap works out every relative&apos;s
              chance of carrying the family variant, ranks whose test would tell the family the most, and drafts a plain-language
              letter for each person.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/planner" className="btn btn-primary !px-5 !py-3 text-base">Open the planner</Link>
              <Link href="/learn" className="btn btn-ghost !px-5 !py-3 text-base">See the maths</Link>
            </div>
            <p className="mt-4 text-sm text-muted">No sign-up. No names needed. Nothing is stored.</p>
          </div>
          <HeroDemo />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12">
        <h2 className="text-2xl font-semibold tracking-tight">Why this matters</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          <figure className="card p-5">
            <p className="text-4xl font-semibold text-brand tabular">47.5%</p>
            <figcaption className="mt-2 text-sm text-muted">
              of invited first-degree relatives were tested, even when testing was free or low-cost, in an online cascade programme for
              hereditary cancer risk.
            </figcaption>
          </figure>
          <figure className="card p-5">
            <p className="text-4xl font-semibold text-brand tabular">12.0%</p>
            <figcaption className="mt-2 text-sm text-muted">
              of relatives who tested positive went on to invite more relatives. Beyond first-degree relatives, the cascade mostly stops.
            </figcaption>
          </figure>
          <figure className="card p-5">
            <p className="text-4xl font-semibold text-brand">On the patient</p>
            <figcaption className="mt-2 text-sm text-muted">
              Confidentiality rules keep clinicians from contacting relatives directly, so the job of informing the family falls
              mainly on the person who got the result.
            </figcaption>
          </figure>
        </div>
        <p className="mt-3 text-xs text-muted">
          Source: Caswell-Jin JL et al. Cascade genetic testing of relatives for hereditary cancer risk: results of an online
          initiative. <i>J Natl Cancer Inst</i> 2018;111(1):95–98.{" "}
          <a className="underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6335111">PMC6335111</a>
        </p>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <h2 className="text-2xl font-semibold tracking-tight">What CascadeMap does</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {[
              {
                t: "Exact chance for every relative",
                d: "Bayesian inference over the whole pedigree, not a rule of thumb. Mendelian transmission, population priors and every known result are combined exactly, so an obligate carrier or a cleared branch shows up the moment the evidence implies it.",
              },
              {
                t: "Whose test helps most",
                d: "For each untested relative, CascadeMap simulates every possible result and measures how much it would reduce uncertainty across the family, then says in plain words who would be settled either way.",
              },
              {
                t: "A letter for each person",
                d: "One click writes a calm, plain-language letter with that relative's estimate, why it matters for this inheritance pattern, and a nudge to talk to a doctor or genetic counsellor.",
              },
            ].map((f) => (
              <div key={f.t} className="rounded-xl border border-line p-5">
                <h3 className="font-semibold">{f.t}</h3>
                <p className="mt-2 text-sm text-muted">{f.d}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
            {["Autosomal dominant (e.g. BRCA, Lynch, FH)", "Autosomal recessive (e.g. CFTR carriers)", "X-linked recessive (e.g. Kennedy, Duchenne)", "Checked against published worked examples"].map((x) => (
              <p key={x} className="rounded-lg bg-paper px-4 py-3 font-medium">{x}</p>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="rounded-2xl bg-brand px-6 py-8 text-white sm:px-10">
          <h2 className="text-2xl font-semibold">Try it with a fictional family</h2>
          <p className="mt-2 max-w-2xl text-white/85">
            Four example families are built in: a fresh positive BRCA2 result, a Lynch syndrome family with two results already in, and
            the Kennedy disease and cystic fibrosis cases from a genetics textbook paper.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/planner?example=hboc" className="btn bg-white text-brand hover:bg-brand-soft">BRCA2 family</Link>
            <Link href="/planner?example=lynch" className="btn bg-white text-brand hover:bg-brand-soft">Lynch family</Link>
            <Link href="/planner?example=kennedy" className="btn bg-white text-brand hover:bg-brand-soft">Kennedy disease</Link>
            <Link href="/planner?example=cf" className="btn bg-white text-brand hover:bg-brand-soft">Cystic fibrosis</Link>
          </div>
        </div>
      </section>
    </>
  );
}

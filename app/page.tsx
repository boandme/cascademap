import Link from "next/link";
import { HeroDemo } from "@/components/HeroDemo";

const EXAMPLES = [
  { key: "hboc", name: "BRCA2 family", what: "A woman has just tested positive. Nobody else has been tested. 16 people across four generations.", mode: "Autosomal dominant" },
  { key: "lynch", name: "Lynch syndrome family", what: "He tested positive and his mother tested negative, so his father becomes an obligate carrier.", mode: "Autosomal dominant" },
  { key: "kennedy", name: "Kennedy disease", what: "The textbook case: a sister of two affected brothers, with three unaffected sons. Her chance is 1 in 9.", mode: "X-linked recessive" },
  { key: "cf", name: "Cystic fibrosis", what: "The sibling of an affected child, before and after a negative carrier panel.", mode: "Autosomal recessive" },
];

export default function Home() {
  return (
    <>
      <section className="border-b border-rule bg-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-12 lg:grid-cols-[5fr_7fr] lg:items-start lg:py-16">
          <div>
            <h1 className="text-4xl leading-tight sm:text-5xl">One positive result. A whole family to tell.</h1>
            <p className="mt-6 max-w-xl text-lg text-muted">
              You have just learned you carry a variant for hereditary breast and ovarian cancer, Lynch syndrome or familial
              hypercholesterolemia. Draw your family and CascadeMap works out each relative&apos;s chance of carrying it, who to
              contact first, and a plain-language letter for each of them.
            </p>
            <p className="mt-4 max-w-xl text-muted">
              Made for the person holding the result, and for the genetic counsellor helping them plan who to tell.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Link href="/planner" className="btn btn-primary !px-6 text-lg">Draw your family</Link>
              <Link href="/method" className="link">How each number is worked out</Link>
            </div>
            <p className="mt-6 text-sm text-muted">No sign-up and no names needed. The family stays on this device.</p>
          </div>
          <HeroDemo />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12" aria-labelledby="why-h">
        <div className="grid gap-8 lg:grid-cols-[5fr_7fr]">
          <div>
            <h2 id="why-h" className="text-2xl">Most relatives never hear about it</h2>
            <p className="mt-4 text-muted">
              Clinicians can&apos;t contact your relatives for you, because of confidentiality rules. So the person who just got the
              result has to work out who is at risk, how likely each person is to carry it, and who to call first. In one programme
              where testing cost relatives $50, most of the cascade stopped after the first step.
            </p>
          </div>
          <div>
            <table className="w-full border-y border-rule text-left">
              <caption className="sr-only">Uptake of cascade testing in an online hereditary cancer programme</caption>
              <tbody>
                <tr className="border-b border-line">
                  <th scope="row" className="py-4 pr-6 align-top font-normal">Invited first-degree relatives who were tested</th>
                  <td className="py-4 text-right font-serif text-3xl font-semibold tabular text-brand">47.5%</td>
                </tr>
                <tr>
                  <th scope="row" className="py-4 pr-6 align-top font-normal">Relatives who tested positive and then invited anyone else</th>
                  <td className="py-4 text-right font-serif text-3xl font-semibold tabular text-brand">12.0%</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-3 text-sm text-muted">
              Caswell-Jin JL et al. Cascade genetic testing of relatives for hereditary cancer risk: results of an online initiative.
              J Natl Cancer Inst 2018;111(1):95-98.{" "}
              <a className="link" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6335111">PMC6335111</a>
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-rule bg-white" aria-labelledby="get-h">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 lg:grid-cols-[5fr_7fr]">
          <div>
            <h2 id="get-h" className="text-2xl">What you take away</h2>
            <p className="mt-4 text-muted">
              Every number comes from one exact calculation over the whole family tree, the same Bayesian reasoning a genetic
              counsellor does by hand, checked against published worked examples.
            </p>
          </div>
          <dl className="divide-y divide-line border-y border-rule">
            <div className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt className="font-serif text-lg font-semibold">A chance for every relative</dt>
              <dd className="text-muted">
                Shown on the tree and as &quot;about 1 in 4&quot;. Enter one more result and every other number updates, including
                obligate carriers and branches that are now clear.
              </dd>
            </div>
            <div className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt className="font-serif text-lg font-semibold">Who to contact, in order</dt>
              <dd className="text-muted">
                Whose test tells the family the most, who to tell now because their chance won&apos;t change, and who to tell once that
                first result is in.
              </dd>
            </div>
            <div className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt className="font-serif text-lg font-semibold">A letter for each person</dt>
              <dd className="text-muted">
                Calm and plain: what was found, their estimated chance, why their result helps others, and a suggestion to talk to a
                doctor or genetic counsellor. Copy it or print it.
              </dd>
            </div>
            <div className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt className="font-serif text-lg font-semibold">A summary for the appointment</dt>
              <dd className="text-muted">
                One printout with the tree, the contact order, everyone&apos;s chance and the assumptions used, to take to a genetic
                counselling visit.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12" aria-labelledby="ex-h">
        <h2 id="ex-h" className="text-2xl">Try a fictional family first</h2>
        <ul className="mt-6 divide-y divide-line border-y border-rule bg-white sm:hidden">
          {EXAMPLES.map((e) => (
            <li key={e.key} className="px-3 py-4">
              <p className="font-serif text-lg font-semibold">{e.name}</p>
              <p className="text-sm text-muted">{e.mode}</p>
              <p className="mt-2 text-muted">{e.what}</p>
              <Link href={`/planner?example=${e.key}`} className="btn btn-ghost mt-3">Open this family</Link>
            </li>
          ))}
        </ul>
        <div className="relative mt-6 hidden sm:block">
          <table className="w-full border-y border-rule bg-white text-left">
            <thead className="border-b border-rule text-sm text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Family</th>
                <th scope="col" className="px-4 py-3 font-semibold">What it shows</th>
                <th scope="col" className="hidden px-4 py-3 font-semibold sm:table-cell">Inheritance</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody>
              {EXAMPLES.map((e) => (
                <tr key={e.key} className="border-b border-line last:border-0">
                  <th scope="row" className="px-3 py-4 align-top font-serif text-lg font-semibold sm:px-4">
                    {e.name}
                    <span className="mt-1 block font-sans text-sm font-normal text-muted sm:hidden">{e.mode}</span>
                  </th>
                  <td className="px-3 py-4 align-top text-muted sm:px-4">{e.what}</td>
                  <td className="hidden whitespace-nowrap px-4 py-4 align-top text-sm sm:table-cell">{e.mode}</td>
                  <td className="px-3 py-4 text-right align-top sm:px-4">
                    <Link href={`/planner?example=${e.key}`} className="btn btn-ghost whitespace-nowrap">
                      Open<span className="sr-only"> the {e.name}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

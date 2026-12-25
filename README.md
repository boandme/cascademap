# CascadeMap

**Live site: https://boandme.github.io/cascademap/**

When one person learns they carry a variant for an inherited condition such as hereditary breast and ovarian cancer, Lynch
syndrome or familial hypercholesterolemia, their blood relatives can be offered a test for that exact variant. CascadeMap is
for that person, and for the genetic counsellor helping them decide who to tell.

You draw the family (no names needed) and enter the results you know. CascadeMap works out each relative's exact chance of
carrying the family variant, says who to contact first and who can be told now, writes a plain-language letter for each
relative, and prints a one-page summary to take to a genetic counselling appointment.

![The planner: a family tree with each relative's chance, and who to contact in order](docs/screenshots/02-planner-test-next.png)

## How it works
- The family tree becomes a Bayesian network: Hardy-Weinberg priors for founders, Mendelian transmission for everyone else,
  and each test result or affected status as evidence.
- Every relative's chance is computed exactly by variable elimination (`lib/factor.ts`, `lib/model.ts`, `lib/infer.ts`).
- For each untested relative, the planner simulates each possible result and measures how much uncertainty it would remove
  from the rest of the family (expected information gain). `lib/plan.ts` turns that ranking into an order of contact.
- `lib/letter.ts` writes the family letters; `lib/relationships.ts` names each relative from the tree.
- `lib/ped.ts` exports and opens six-column PED (LINKAGE) files, so a counsellor can bring a tree from another tool.
- Autosomal dominant, autosomal recessive and X-linked recessive inheritance.

## Run it
```bash
npm install
npm run dev        # http://localhost:3000
npm test           # engine tests: published worked examples, Mendelian cases, the contact plan
```

Hosted on GitHub Pages: every push to `main` builds the static site, where the API handlers (`app/api/*/route.api.ts`) run
in the browser, so the family never leaves the device. On a Node host, `npm run build && npm start` serves the same handlers
as API routes. No environment variables.

## Sources
- Worked examples from Ogino S, Wilson RB. Bayesian analysis and risk assessment in genetic counseling and testing.
  J Mol Diagn 2004;6(1):1-9 (PMC1867463). The test suite checks the engine against them.
- Uptake figures from Caswell-Jin JL et al., J Natl Cancer Inst 2018;111(1):95-98 (PMC6335111).
- Advice on deferring predictive testing of children: Botkin JR et al., ASHG Points to Consider, Am J Hum Genet 2015
  (PMC4570999).

## Limits
- An educational prototype. It is not genetic counselling, medical advice or a medical device.
- Penetrance (affected status) is off by default for adult-onset dominant conditions, because it varies by gene; the
  values offered are editable assumptions, not gene-specific estimates.
- A test for a known family variant is assumed to have no false positives.
- All example families are fictional.

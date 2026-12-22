# CascadeMap: who in the family should be tested next?

## Problem
When one person learns they carry a pathogenic variant for a treatable inherited condition
(hereditary breast and ovarian cancer, Lynch syndrome, familial hypercholesterolemia), their
blood relatives can be offered a cheap, targeted test for that exact variant. CDC calls this
cascade testing: "the process of informing family members of a genetic condition discovered
within the family, followed by family members getting tested for the condition"
([CDC](https://www.cdc.gov/cascade-testing/about/index.html)).

It mostly doesn't happen. In an online initiative with free or low-cost testing, only 47.5%
of invited first-degree relatives were tested, and only 12.0% of relatives who tested positive
went on to invite more relatives; the authors note cascade rates beyond first-degree relatives
are not described in the literature, and that privacy rules leave the job of informing
relatives to the patient (Caswell-Jin et al., JNCI 2018,
[PMC6335111](https://pmc.ncbi.nlm.nih.gov/articles/PMC6335111)).

The person holding the result has to work out, alone, who is at risk, how likely each person
is to carry it, and in what order to reach them. Genetic counsellors answer this with
Bayesian risk analysis, which "plays a central role in genetic risk assessment"
(Ogino & Wilson, J Mol Diagn 2004, [PMC1867463](https://pmc.ncbi.nlm.nih.gov/articles/PMC1867463)),
but that reasoning is done by hand, one relative at a time, and families never see it.

## Who it helps
Patients who just received a pathogenic result and want to tell their family; genetic
counselling students learning Bayesian pedigree risk; counsellors who want a quick visual.

## Solution
A web app where you draw the family (no names needed), set the inheritance mode, and mark
what is known: who tested positive or negative, who is affected, unaffected at what age.
- **Exact Bayesian inference over the whole pedigree** (variable elimination on a factor graph
  of genotypes, Mendelian transmission, Hardy-Weinberg founder priors, optional
  age-dependent penetrance), so every relative's carrier probability updates when anyone's
  result is entered. Obligate carriers and cleared branches appear automatically.
- **"Test next" ranking**: for each untested relative, the expected reduction in total
  uncertainty across the family (expected information gain) if that person were tested,
  translated into plain terms ("testing your aunt would settle the status of 4 cousins").
- **Plain-language family letters** per relative, based on CDC's sample-letter guidance,
  with their probability and why it matters, printable.
- **Teaching mode**: textbook Bayesian examples (e.g. Ogino & Wilson's Kennedy disease case,
  posterior 1/9) worked step by step with prior, conditional, joint and posterior rows.
- Autosomal dominant, autosomal recessive and X-linked recessive inheritance.
- Everything runs in the browser and API routes; no data stored.

## Novelty (uniqueness check)
- Family-communication tools exist (GIFT online tool, Family Gene Toolkit, ShareDNA app,
  Cascade Chatbot) but focus on sharing and education, not computing each relative's
  probability from the pedigree.
- Risk models (BayesMendel/BRCAPRO, CanRisk) estimate a person's cancer risk; they do not
  rank which relative's test would be most informative for the rest of the family.
- I found no tool that combines exact pedigree inference, an information-gain "test next"
  ranking and per-relative letters. Searches: "cascade genetic testing relatives tool family
  letter pedigree app carrier probability", "web tool Bayesian pedigree carrier risk
  calculation", "digital tool family communication cascade testing".

## Ideas considered
1. CascadeMap: Bayesian pedigree cascade-testing planner (chosen)
2. VUS reclassification tracker using ClinVar snapshots
3. Polygenic score ancestry-portability visualiser
4. Pharmacogenomic star-allele to phenotype explainer (CPIC)
5. Couple carrier-risk simulator for hemoglobinopathies
6. Hardy-Weinberg / genetic drift classroom simulator
7. Consanguinity recessive-risk calculator
8. Mitochondrial heteroplasmy bottleneck simulator

## Scoring (GenomeX weights; 0-10)
| Idea | Scientific accuracy 30% | Innovation 25% | Impact 20% | Research & execution 15% | Presentation 10% | Weighted |
|---|---|---|---|---|---|---|
| CascadeMap | 9 | 8 | 8 | 8 | 8 | **8.30** |
| VUS tracker | 7 | 7 | 7 | 7 | 7 | 7.00 |
| PRS portability | 8 | 6 | 6 | 7 | 8 | 6.95 |
| PGx explainer | 8 | 5 | 7 | 7 | 7 | 6.80 |

## Critique and refinement
**Round 1. "Counsellors already have pedigree software."** Progeny draws pedigrees; CanRisk
computes cancer risk. Neither answers "whose test tells us the most about everyone else?".
Sharpened the core to the information-gain ranking and the family letters.

**Round 2. "How do we know your probabilities are right?"** Exact inference (not sampling),
validated in tests against published worked examples (Ogino & Wilson 2004) and hand-derived
Mendelian cases (siblings 1/2, aunt 1/4 given an obligate-carrier parent, etc.). A teaching
view shows the prior/conditional/joint/posterior table so a judge can check it.

**Round 3. "Penetrance numbers are disease-specific; you'll mislead people."** Default
inference uses genetic test results and inheritance only. Age-dependent penetrance is an
explicit, editable option with the values shown, not hidden presets. Clear "educational, not
genetic counselling" notice; letters recommend talking to a clinician or genetic counsellor.

## Final scope
- Next.js + TypeScript + Tailwind. Pages: `/` landing, `/planner` pedigree editor + results,
  `/learn` worked Bayesian examples, `/method`.
- `lib/inference.ts`: factor-graph variable elimination for AD / AR / XLR; tested.
- `lib/infogain.ts`: expected entropy reduction per candidate test.
- API: `POST /api/infer` (pedigree + evidence → posteriors + ranking), `POST /api/letter`.
- Example families bundled (fictional): BRCA-style three-generation family, Lynch-style
  family, X-linked Kennedy example.

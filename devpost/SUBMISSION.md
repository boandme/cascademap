# Project name
CascadeMap

# Tagline
One positive genetic result, a whole family to tell: exact carrier chances for every relative, whose test would tell the family the most, and a letter for each person.

# About the project

## Inspiration
When someone learns they carry a variant for a treatable inherited condition, such as hereditary breast and ovarian cancer, Lynch syndrome or familial hypercholesterolemia, their blood relatives can be offered a targeted test for that exact variant. The CDC calls this cascade testing: "the process of informing family members of a genetic condition discovered within the family."

In practice it mostly stalls. In an online programme where relatives could be tested for $50 out of pocket, only 47.5% of invited first-degree relatives were tested, and only 12.0% of relatives who tested positive went on to invite anyone else (Caswell-Jin et al., JNCI 2018). Confidentiality rules stop clinicians from contacting relatives, so the work falls on the person who just got the result. They have to figure out, mostly alone, who is at risk, how likely each person is to carry it, and who to talk to first.

Genetic counsellors answer the "how likely" question with Bayesian risk analysis, but by hand, for one consultand at a time. I wanted something that does the same reasoning for the whole family at once, shows its working, and then helps with the hard part: the conversation.

## What it does
CascadeMap is a website with three parts.

**Planner.** You draw the family (no names needed) by clicking a person and adding parents, siblings, a partner or children. For each person you can enter a genetic test result, age, whether they are deceased, and optionally whether they are affected. You pick the inheritance pattern: autosomal dominant, autosomal recessive or X-linked recessive. Every relative's chance of carrying the family variant updates on the tree as you type, in a colour scale with the number underneath. Relationship names ("Maternal aunt", "First cousin once removed", "Aunt's partner") are worked out from the tree. Obligate carriers and cleared branches appear on their own: enter a negative result for the mother of a positive proband and the father becomes an obligate carrier, his sister goes from 25% to 50%, and the mother's sister drops to the population rate.

**Test next.** For every living, untested relative, CascadeMap simulates each possible test result, re-runs the full calculation, and measures how much the family's total uncertainty would drop on average (expected information gain, in bits). The top three are explained in plain words, for example: "Mother: Negative (50%): Father becomes a near-certain carrier; Maternal aunt and both cousins cleared. Positive (50%): Father and Paternal uncle cleared; 3 relatives rise." It is a ranking of information, not an instruction to test anyone, and it notes that predictive testing of children for adult-onset conditions is usually deferred.

**Who to contact, in order.** The ranking becomes a three-step plan. Step 1 is the adult whose test tells the family the most (both parents, when they tie). Step 2 is everyone whose own chance does not depend on that result, so there is no reason to wait (in the example, the brother, sister and daughter at 50%). Step 3 is everyone whose chance swings with it, shown as a range: the maternal aunt sits between 0.1% and 50% until a parent is tested. Relatives below 1% are left out, and anyone under 18 is flagged with the ASHG advice to defer predictive testing for adult-onset conditions.

**Letters.** For any relative, one click writes a calm, plain-language letter: what was found, that person's estimated chance (as a percentage and as "about 1 in N"), that it is an estimate and not a test result, why it matters for this inheritance pattern, how their result would help others, and a suggestion to talk to a doctor or genetic counsellor. It can be copied or printed. Partners who married into the family get a different letter, because their own chance is just the population rate.

There is also a **Learn** page with interactive Bayesian tables for the worked examples in Ogino and Wilson's review (Kennedy disease, cystic fibrosis, Duchenne muscular dystrophy), and a **Method** page with the full model.

## Scientific background
- **Inheritance model.** Each person has a genotype: 0, 1 or 2 copies of the variant (0 or 1 for males under X-linked inheritance). People whose parents are not in the tree get Hardy-Weinberg priors from the allele frequency q: (1-q)², 2q(1-q), q². Everyone else inherits by Mendel's first law: a parent with g copies transmits the variant with probability g/2. Under X-linked inheritance, sons inherit their X only from their mother and daughters always receive their father's X. An optional new-variant (de novo) rate can be added per transmission.
- **Evidence.** A targeted test for a known family variant is modelled with a detection rate s (default 100%, no false positives). For recessive and X-linked conditions the test reports the number of copies found. Affected/unaffected status can optionally be used through an editable cumulative penetrance curve by age and a phenocopy rate. This is off by default for adult-onset dominant conditions, where penetrance is incomplete and varies by gene, so the app does not hide gene-specific assumptions.
- **Bayes over a pedigree.** The posterior for each person is the sum of the joint probability over all other people's genotypes, which is exactly the prior × conditional → joint → posterior reasoning counsellors do by hand, extended to everyone in the family at once.

## How we built it
I built it as a Next.js (App Router, TypeScript) site with Tailwind CSS. The calculations live in two API route handlers, `/api/infer` and `/api/letter`. The live site is a static build on GitHub Pages that runs them in the browser, so family data never leaves the device. There are no external services or keys. A family can be saved to and reopened from a local JSON file.

The core is a small exact-inference engine written from scratch:
1. The family tree becomes a factor graph: one prior factor per founder, one transmission factor P(child | father, mother) per child, and evidence likelihoods multiplied in.
2. Marginals are computed by **variable elimination**. It repeatedly picks the person whose elimination makes the smallest table, multiplies the factors that mention them, and sums them out. Pedigrees are nearly trees, so the tables stay tiny. Loops, such as cousins having children together, are still handled exactly.
3. The **test-next ranking** is IG(c) = H(family) − Σᵣ P(r)·H(family | c tests r), where H is the sum of Shannon entropies of every living person's genotype distribution. For the 16-person example family the whole update, including the ranking (about 15 candidates × 2 outcomes × 16 marginals), takes tens of milliseconds.
4. Relationship names are computed from the closest common ancestor (generations up from the proband, generations down to the relative, maternal or paternal side, half or full).
5. The tree is drawn with standard pedigree symbols in SVG. The layout assigns generations, groups partners into units, orders each generation by the positions of parents and children, and places people with an isotonic-regression step so siblings centre under their parents without overlapping.

The project has 32 automated tests (Vitest). They check it against the published worked examples (Kennedy disease 1/9; CF sibling 2/3, and 1/6 after a negative 90%-detection panel) and against hand-derived Mendelian cases (parents, siblings and children 1/2, aunts 1/4, first cousins 1/8; daughters of an affected man obligate carriers under X-linked inheritance). They also cover impossible-evidence detection, information-gain properties, the tree editor, relationship labels, the contact plan and the letters.

## Challenges we ran into
- **Matching the textbook, then disagreeing with it on purpose.** My first CF test failed: the engine said 17.2%, not the textbook's 1/6. The engine was right. The textbook treats the parents of an affected child as exactly heterozygous, while the full model with a realistic allele frequency (q = 0.02) allows a small chance that a parent carries two copies. With a very rare allele the engine converges to 1/6. Now the test suite checks both, and the Learn page explains the difference.
- **Making "information gain" mean something to a family.** "2.85 bits" means nothing to a worried person. I added a second layer that lists, for each possible result, who would be settled (moved from between 1% and 99% to below 1% or above 99%) and who would move by at least 10 points.
- **Dominant test outcomes.** I first modelled every test as reporting 0, 1 or 2 copies, which made the dominant ranking show a meaningless "positive, 2 copies (<0.1%)" outcome. Dominant tests are now modelled as positive or negative.
- **Pedigree layout.** Drawing a readable family tree automatically is hard, especially when both the maternal and paternal sides are present. I went through several approaches before settling on generation layers with barycentre ordering and isotonic placement.
- **Switching families mid-calculation.** In review I found that switching example families could briefly pair the new tree with the previous tree's results and crash the page. The planner now clears stale results and ignores rows for people who are no longer in the tree.
- **Impossible evidence.** Two negative parents and a positive child cannot happen without a new variant. Instead of showing numbers that are nonsense, the planner says the results don't fit and suggests checking them or allowing new variants.

## Accomplishments that we're proud of
- The engine is exact, not approximate, and it reproduces published Bayesian genetic counselling examples straight from a drawn family tree.
- One calculation covers the whole family: a single new result instantly updates every relative, including obligate carriers several steps away.
- The "test next" ranking. I couldn't find another tool that ranks which relative's test would tell the rest of the family the most.
- It is honest about uncertainty: assumptions are visible and editable, the penetrance model is opt-in, and every letter says it is an estimate and points to a professional.
- It is accessible: every person in the tree is keyboard-focusable with a full spoken description, form fields are labelled, and the layout works on a phone.

## What I learned
- How Bayesian risk assessment is done in genetic counselling, and how it maps onto probabilistic graphical models.
- How variable elimination works in practice, and why elimination order matters.
- That most of the impact here is in communication, not calculation. Most of my iterations went into how numbers are phrased: "about 1 in 4", "near-certain carrier", "it's okay if you would rather not know".
- That a textbook answer can be an approximation, and that a test suite should record why the exact answer differs.

## What's next
- Gene-specific penetrance curves from published sources, clearly cited and editable, so affected status can be used safely for common dominant conditions.
- Reading and writing standard pedigree formats (for example PED files) so counsellors can bring in existing family trees.
- A printable one-page family summary for a genetic counselling appointment.
- Testing the letters and the "test next" wording with genetic counsellors and families, then revising them based on what they say.

## Real-world applications
- A person who has just received a positive result for a condition like hereditary breast and ovarian cancer, Lynch syndrome or familial hypercholesterolemia, deciding who to tell and in what order.
- Genetic counselling students learning Bayesian pedigree risk, with every number checkable against the hand method.
- Counsellors who want a quick visual of how one relative's result would change the rest of the family's risk.

CascadeMap is an educational prototype. It is not genetic counselling, medical advice or a medical device, and all example families are fictional.

# References
1. Centers for Disease Control and Prevention. About Cascade Testing. https://www.cdc.gov/cascade-testing/about/index.html
2. Caswell-Jin JL, Zimmer AD, Stedden W, Kingham KE, Zhou AY, Kurian AW. Cascade genetic testing of relatives for hereditary cancer risk: results of an online initiative. J Natl Cancer Inst. 2018;111(1):95–98. https://pmc.ncbi.nlm.nih.gov/articles/PMC6335111
3. Ogino S, Wilson RB. Bayesian analysis and risk assessment in genetic counseling and testing. J Mol Diagn. 2004;6(1):1–9. https://pmc.ncbi.nlm.nih.gov/articles/PMC1867463
4. Botkin JR, Belmont JW, Berg JS, et al. Points to consider: ethical, legal, and psychosocial implications of genetic testing in children and adolescents. Am J Hum Genet. 2015;97(1):6–21. https://pmc.ncbi.nlm.nih.gov/articles/PMC4570999

No genetic datasets are used. All example families are invented, and no real person's data is involved.

# Built with
Next.js, React, TypeScript, Tailwind CSS, Node.js, SVG, Vitest, Playwright, GitHub Pages

# Links
- GitHub: https://github.com/boandme/cascademap
- Website: https://boandme.github.io/cascademap/

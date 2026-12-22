# Review (strict judge pass)

| Criterion | Weight | Score | Notes |
|---|---|---|---|
| Scientific accuracy | 30% | 9 | Exact inference; reproduces Ogino & Wilson examples; textbook-vs-exact CF difference explained; penetrance opt-in and editable |
| Innovation & creativity | 25% | 8 | Information-gain "test next" ranking across a whole pedigree, plus per-relative letters |
| Potential impact | 20% | 8 | Targets the documented cascade-testing gap (47.5% / 12.0%, Caswell-Jin 2018) |
| Research & execution | 15% | 8 | 26 tests, two API routes, editor, layout, keyboard access |
| Presentation | 10% | 8 | Clean landing with a live demo; learn and method pages |

Weaknesses found and fixed:
1. Switching example families crashed the planner (stale results paired with a new tree). Fixed: results cleared on load and table/ranking ignore missing people.
2. No way to keep a family between visits. Added Save file / Open file (JSON, validated by the API before loading).
3. Letters to married-in partners said "you may have inherited the same variant". They now explain that the partner's own chance is the population rate.

Also: dominant tests modelled as positive/negative (removed a meaningless 2-copy outcome); method page corrected; Koller & Friedman reference dropped because I could not open it to verify.
Checks: `npm run build` passes, 26/26 tests pass, no secrets in repo, PMC links return 200, CDC page verified via fetch.
Performance: a 37-person family runs inference and ranking in about 0.5 s.

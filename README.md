# CascadeMap

**Live site: https://boandme.github.io/genomex-project/**

Draw a family tree, enter the genetic test results you know, and CascadeMap computes each relative's exact chance of carrying the
family variant, ranks whose test would reduce the family's uncertainty most, and writes a plain-language letter for each relative.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # engine tests (published worked examples, Mendelian cases)
```

- `lib/factor.ts`, `lib/model.ts`: genotype factor graph and exact variable elimination
- `lib/infer.ts`: posteriors, obligate carriers, expected-information-gain ranking
- `lib/letter.ts`: family letters; `lib/relationships.ts`: relationship names
- `app/api/infer`, `app/api/letter`: API route handlers (JSON in, JSON out, nothing stored)

Hosted on GitHub Pages: every push to `main` builds the static site, where the API handlers (`route.api.ts`) run in the browser. On a Node host, `npm run build && npm start` serves the same handlers as API routes. No environment variables.

Educational prototype, not genetic counselling or medical advice. Example families are fictional.

# Quality Score

Project: `BP Analyzer MVP`

## Current quality dimensions

- Correctness:
  analysis responses must conform to the shared three-layer contract and preserve scene-specific differences.
- Reliability:
  the main flow must degrade cleanly when parsing fails, DeepSeek errors, or schema normalization has to recover missing fields.
- Readability:
  frontend must present the product as a diagnosis workbench, not a generic AI output page.
- Maintainability:
  frontend and backend must continue to depend on `app/shared/analysis.ts` as the scoring source of truth.
- Product fit:
  output must reflect the product direction from the meeting: three-layer scoring, missing items, red flags, follow-up, and report export.
- Speed of validation:
  typecheck, build, and at least one real smoke request against the API should stay easy to run locally.

## Required checks

- lint:
  `cd app && npm run lint`
- build:
  `cd app && npm run build`
- smoke:
  start the server and validate `/api/analyze` with a real BP text sample in both `competition` and `investment` modes when contract logic changes
- docs update required for structural changes:
  yes

## Drift signs

- UI starts collapsing back into a two-panel “upload + result” demo without layer navigation and action framing
- shared contract changes but frontend or backend silently diverge
- report output no longer matches the three-layer diagnosis model
- red flags, missing items, or scene-specific metrics disappear from the user-visible flow

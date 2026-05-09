# BP Diagnosis Agent

Scene-aware MVP for diagnosing business plans (`BP`) under competition and investment lenses.

## What is in the repo

The product is a workbench, not a one-shot summary page.

Current runtime shape:

1. the browser parses `pdf`, `docx`, `txt`, or `md` into text
2. the operator chooses `competition` or `investment`
3. the server runs a three-layer diagnosis against DeepSeek
4. the UI shows top issues, rewrite actions, consistency checks, and follow-up entry points
5. follow-up and report export stay bound to the same in-memory session

## Current MVP scope

- `layer1` document basics:
  completeness, structure, clarity, consistency, missing items, red flags
- `layer2` generic business evaluation:
  problem, market, solution, traction, business model, team
- `layer3` scene-specific evaluation:
  competition or investment
- follow-up Q&A against the current session
- markdown report export
- server-side session binding for analyze, follow-up, and export

## Repo layout

- `app/`
  React frontend plus Express backend
- `app/server/index.ts`
  live API entrypoint exposing `/api/analyze`, `/api/ask`, and `/api/report`
- `app/shared/analysis.ts`
  shared contract for frontend and backend
- `docs/design-docs/`
  local UI and architecture exploration notes
- `docs/exec-plans/`
  local execution plans
- `docs/product-specs/`
  local product-facing scope and flow docs
- `docs/references/`
  local meeting notes and distilled product references
- `reference/`
  broader research material and imported reference projects
- `samples/`
  local-only sample BP inputs for manual validation

## Local development

Server:

```bash
cd app
npm install
npm run dev
```

Client:

```bash
cd app
npm run dev:client
```

Typecheck:

```bash
cd app
npm run lint
```

Frontend build:

```bash
cd app
npm run build
```

Test command status:

`npm run test` currently only discovers local files under `app/wip/tests/**/*.test.ts`. There is no tracked regression suite in the repo at the moment.

## Environment

Local development can use `app/.env.local`:

```env
DEEPSEEK_API_KEY=...
PORT=3001
```

Runtime precedence:

1. shell environment variables
2. `app/.env.local`
3. `app/.env`

For public deployment, prefer shell or process-manager environment injection rather than keeping a real key on disk inside the repo workspace.

Example:

```bash
cd app
DEEPSEEK_API_KEY=... \
PORT=18081 \
node --import tsx server/index.ts
```

Or use the bundled launcher:

```bash
cd app
DEEPSEEK_API_KEY=... PORT=18081 bash scripts/start-prod.sh
```

## Current implementation notes

- the backend has already been reduced to a smaller agent stack:
  `config`, `deepseek`, `prompts`, `scoring`, `service`, `session-store`
- the frontend has been collapsed into a single workbench surface under `app/src/features/workbench/Workbench.tsx`
- session state is in memory only
- source text is truncated before model calls and surfaced back as `sourceWindow`

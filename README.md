# BP Analyzer MVP

Agent-first MVP for diagnosing business plans (`BP`) under different evaluation scenes.

## What this project is

This is not a generic “AI summary page”. It is a BP diagnosis agent with a workbench UI.

The core workflow is:

1. upload or paste a BP
2. choose a target scene
3. run a three-layer diagnosis
4. inspect top issues and rewrite actions
5. ask follow-up questions
6. export a structured report

## Why it exists

The product direction comes from the `0503` meeting:

- first ship a demo-capable MVP
- center the product on BP analysis rather than PPT generation
- move from a flat 7-dimension view toward a three-layer framework
- support dual scenes:
  - competition mode
  - investment mode
- add follow-up questioning and report download

## Current MVP scope

- `layer1` document basics:
  completeness, structure, clarity, consistency, missing items, red flags
- `layer2` generic business evaluation:
  problem, market, solution, traction, business model, team
- `layer3` scene-specific evaluation:
  competition or investment
- follow-up Q&A
- markdown report export
- server-side session binding for analyze / follow-up / export

## Repo layout

- `app/`
  frontend and backend code
- `app/shared/analysis.ts`
  shared reasoning contract
- `docs/design-docs/`
  durable architecture decisions
- `docs/exec-plans/`
  active and completed work plans
- `docs/references/`
  meeting notes and distilled product references
- `reference/`
  broader research material and imported reference projects
- `samples/`
  local-only sample BP inputs for manual validation

## Commands

```bash
cd app
npm install
npm run dev
```

Typecheck:

```bash
cd app
npm run lint
```

Build:

```bash
cd app
npm run build
```

## Environment

Use `app/.env`:

```env
DEEPSEEK_API_KEY=...
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL_PROD=deepseek-v4-flash
PORT=3001
```

## Current status

- three-layer contract is implemented
- workbench UI is in place
- real DeepSeek smoke checks have already been run against a local sample BP under `samples/local/`
- the backend has been modularized into agent capabilities

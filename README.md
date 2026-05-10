# BP Diagnosis Agent

Scene-aware MVP for diagnosing business plans (`BP`) under competition and investment lenses.

The product is a workbench, not a one-shot summary page. The current runtime loop is:

1. Upload a `pdf`, `docx`, `txt`, or `md` file.
2. Parse the document into normalized text in the browser.
3. Generate an understanding draft on the server.
4. Edit and confirm the understanding draft manually.
5. Run the three-layer analysis.
6. Ask follow-up questions or request rewrite help against the same in-memory session.
7. Export the report as markdown.

## Repo layout

- `app/`
  React frontend plus Express backend
- `app/server/index.ts`
  live API entrypoint exposing `/api/understand`, `/api/analyze`, `/api/ask`, and `/api/report`
- `app/shared/analysis.ts`
  shared contract for frontend and backend
- `docs/LOCAL_RUN.md`
  local startup, model switching, and operator tutorial
- `docs/exec-plans/`
  local execution plans
- `docs/references/`
  local meeting notes and distilled product references
- `reference/`
  broader research material and imported reference projects
- `samples/`
  local-only sample BP inputs for manual validation

## Maintainer entry points

- [AGENTS.md](AGENTS.md)
  repo operating rules, source-of-truth docs, and current project shape
- [docs/LOCAL_RUN.md](docs/LOCAL_RUN.md)
  local startup, restart, smoke validation, and model switching runbook
- [docs/BEGINNER_PROMPTS.md](docs/BEGINNER_PROMPTS.md)
  copy-paste prompts for beginner feature work, commit, and PR drafting
- [app/.env.example](app/.env.example)
  required backend environment variables

## Run locally

Local development uses two processes. Run them in this order.

1. Prepare env and install dependencies:

```bash
cd app
cp .env.example .env.local
npm install
```

2. Start the backend:

```bash
cd app
npm run dev
```

Backend default:
`http://127.0.0.1:3001`

3. In a second terminal, start the frontend:

```bash
cd app
npm run dev:client
```

Frontend default:
`http://127.0.0.1:3000`

4. Open:

```text
http://127.0.0.1:3000
```

## Run one production-like process

If you want one process that serves both the built frontend and the API:

```bash
cd app
npm run build
DEEPSEEK_API_KEY=... \
DEEPSEEK_BASE_URL=https://api.deepseek.com \
DEEPSEEK_MODEL_PROD=deepseek-v4-pro \
PORT=18081 \
bash scripts/start-prod.sh
```

Then open `http://127.0.0.1:18081`.

## Model switching

The backend now reads the model name from `DEEPSEEK_MODEL_PROD` at startup. All three server-side stages share that one setting:

- `/api/understand`
- `/api/analyze`
- `/api/ask`

To switch from `flash` to `pro`, change the env value and restart the backend:

```env
DEEPSEEK_MODEL_PROD=deepseek-v4-flash
```

to:

```env
DEEPSEEK_MODEL_PROD=deepseek-v4-pro
```

You can change it either in `app/.env.local` for local persistence or inline in the shell for a one-off run.

## Validation commands

Typecheck:

```bash
cd app
npm run lint
```

Tests:

```bash
cd app
npm test
```

Build:

```bash
cd app
npm run build
```

`npm test` currently executes local regression checks under `app/wip/tests`. Those tests are repo-local and gitignored, so treat them as a local validation layer rather than shared CI coverage.

## Detailed runbook

See [docs/LOCAL_RUN.md](docs/LOCAL_RUN.md) for:

- required env variables
- development and production-like startup steps
- a minimal API smoke command
- the current operator workflow in the UI
- model switching examples

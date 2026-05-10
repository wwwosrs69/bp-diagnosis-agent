# Agent Guide

This repository is operated as an AI-first workspace for the `BP Analyzer MVP`.

## Start here

- Read [ARCHITECTURE.md](ARCHITECTURE.md) for system boundaries and current product shape.
- Read [PLANS.md](PLANS.md) before starting any work that spans multiple files or sessions.
- Read [docs/LOCAL_RUN.md](docs/LOCAL_RUN.md) when the task involves local startup, service restart, smoke validation, or model switching.
- Read [docs/BEGINNER_PROMPTS.md](docs/BEGINNER_PROMPTS.md) when the task is to drive an agent through feature work, commit, and PR drafting.
- Check `docs/exec-plans/active/` for the current workstream before opening new implementation threads.

## Run the project

For local development, run the backend and frontend in two terminals:

1. Backend

```bash
cd app
cp .env.example .env.local
npm install
npm run dev
```

Backend default:
`http://127.0.0.1:3001`

2. Frontend

```bash
cd app
npm run dev:client
```

Frontend default:
`http://127.0.0.1:3000`

Open `http://127.0.0.1:3000`.

If the task is to run one production-like process that serves both UI and API:

```bash
cd app
npm run build
DEEPSEEK_API_KEY=... \
DEEPSEEK_BASE_URL=https://api.deepseek.com \
DEEPSEEK_MODEL_PROD=deepseek-v4-pro \
PORT=18081 \
bash scripts/start-prod.sh
```

Open `http://127.0.0.1:18081`.

## Operating rules

- Treat the repository as the source of truth for stable product, architecture, and quality decisions.
- Write or update an exec plan before non-trivial implementation, refactors, or product pivots.
- Keep references, research conclusions, and durable decisions in repo-local markdown instead of relying on chat history.
- Save runnable evidence, screenshots, and output artifacts under `artifacts/`.
- When architecture, reliability, quality bars, or secret handling changes, update the corresponding root or `docs/` file in the same workstream.
- When local startup, environment variables, service entrypoints, or model wiring changes, update both `README.md` and `docs/LOCAL_RUN.md` in the same workstream.
- When agent instructions depend on a specific startup path, update this `Run the project` section in `AGENTS.md` in the same workstream.

## Current project shape

- Product: BP analysis workbench for commercial plans.
- Core flow: upload BP -> generate understanding -> manually confirm understanding -> run three-layer analysis -> inspect scene-specific scoring -> ask follow-up questions -> export report.
- Primary stack: `Vite + React + TypeScript` frontend and `Express + DeepSeek API` backend in `app/`.

## Key paths

- [README.md](README.md)
- [ARCHITECTURE.md](ARCHITECTURE.md)
- [PLANS.md](PLANS.md)
- [docs/LOCAL_RUN.md](docs/LOCAL_RUN.md)
- [docs/BEGINNER_PROMPTS.md](docs/BEGINNER_PROMPTS.md)
- [docs/QUALITY_SCORE.md](docs/QUALITY_SCORE.md)
- [docs/RELIABILITY.md](docs/RELIABILITY.md)
- [docs/SECURITY.md](docs/SECURITY.md)
- [docs/exec-plans/active/](docs/exec-plans/active/)
- [docs/exec-plans/completed/](docs/exec-plans/completed/)
- [docs/references/](docs/references/)
- [artifacts/README.md](artifacts/README.md)
- [reference/README.md](reference/README.md)
- [samples/README.md](samples/README.md)
- [app/.env.example](app/.env.example)
- `app/`

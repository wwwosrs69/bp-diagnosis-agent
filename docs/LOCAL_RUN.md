# Local Run Guide

This guide covers local setup, service startup, model switching, validation commands, and the current operator workflow.

## Fastest way to run the project

If you just want the project up with the normal local developer workflow:

1. First terminal:

```bash
cd app
cp .env.example .env.local
npm install
npm run dev
```

2. Second terminal:

```bash
cd app
npm run dev:client
```

3. Open:

```text
http://127.0.0.1:3000
```

Backend default:
`http://127.0.0.1:3001`

## Prerequisites

- Node.js 20 or newer
- `npm`
- A valid DeepSeek API key

## Required environment variables

The backend now requires all of the following at startup:

- `DEEPSEEK_API_KEY`
- `DEEPSEEK_BASE_URL`
- `DEEPSEEK_MODEL_PROD`
- `PORT`

For local development, copy the example file:

```bash
cd app
cp .env.example .env.local
```

Then edit `app/.env.local`.

Example:

```env
DEEPSEEK_API_KEY=your_key_here
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL_PROD=deepseek-v4-pro
PORT=3001
```

`DEEPSEEK_MODEL_PROD` is the single model switch used by all current server-side stages. Despite the variable name, it is also used in local development.

## Development startup

The development setup is split into backend and frontend processes.

### 1. Install dependencies

```bash
cd app
npm install
```

### 2. Start the backend

```bash
cd app
npm run dev
```

Default backend URL:

```text
http://127.0.0.1:3001
```

### 3. Start the frontend

In a second terminal:

```bash
cd app
npm run dev:client
```

Default frontend URL:

```text
http://127.0.0.1:3000
```

The Vite dev server proxies API requests to the backend.

## Production-like startup

Use this mode when you want one process to serve both the built frontend and the API.

### 1. Build the frontend

```bash
cd app
npm run build
```

### 2. Start the production launcher

```bash
cd app
DEEPSEEK_API_KEY=your_key_here \
DEEPSEEK_BASE_URL=https://api.deepseek.com \
DEEPSEEK_MODEL_PROD=deepseek-v4-pro \
PORT=18081 \
bash scripts/start-prod.sh
```

Open:

```text
http://127.0.0.1:18081
```

Notes:

- `scripts/start-prod.sh` sets `NODE_ENV=production`.
- In production mode, [app/server/index.ts](../app/server/index.ts) serves `app/dist/` and the API from the same port.
- If you change `DEEPSEEK_MODEL_PROD`, restart this process. The backend reads the model once at startup.

## How to switch from flash to pro

Persistent local switch:

1. Edit `app/.env.local`.
2. Change `DEEPSEEK_MODEL_PROD` from `deepseek-v4-flash` to `deepseek-v4-pro`.
3. Restart the backend.

One-off shell override:

```bash
cd app
DEEPSEEK_MODEL_PROD=deepseek-v4-pro npm run dev
```

Current behavior:

- `understand`, `analyze`, and `ask` all use the same model setting.
- There is no per-stage model routing in the current codebase.

## Minimal smoke check

After the backend starts, you can verify the first stage with:

```bash
curl -sS -X POST http://127.0.0.1:3001/api/understand \
  -H 'Content-Type: application/json' \
  -d '{"sourceText":"项目面向中小企业提供数字化服务，已完成试点，计划复制到更多客户。"}'
```

Expected result:

- HTTP `200`
- JSON body containing `understanding` and `sourceWindow`

## Validation commands

Run all three before changing agent logic or startup code:

```bash
cd app
npm test
npm run lint
npm run build
```

Current caveat:

- `npm test` runs local WIP regression files under `app/wip/tests`.
- `app/wip/` is gitignored, so this is a local validation layer, not a tracked CI suite.

## Current operator workflow

The workbench flow in the browser is:

1. Upload a BP file.
2. Choose `competition` or `investment` mode.
3. Click `生成理解`.
4. Review the understanding draft in `理解确认`.
5. Edit if needed, then click `确认理解`.
6. Click `正式分析` or `重新分析`.
7. Inspect the right-side tabs: `理解`, `结论`, `明细`, `追问`.
8. In `追问`, ask explanation questions, rewrite questions, or re-evaluation questions about what changes after more evidence is added.
9. Export the report when the session result is stable enough for sharing.

## API surface

Current backend routes:

- `POST /api/understand`
- `POST /api/analyze`
- `POST /api/ask`
- `POST /api/report`

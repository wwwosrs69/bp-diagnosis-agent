# Architecture

Project: `BP Analyzer MVP`
Mode: `retrofit`
Stack: `fullstack`

## Mission

This repository contains an agent-first MVP for BP diagnosis. The product is not a static scoring page; it is a BP analysis agent with a workbench UI. Its job is to ingest a commercial plan, reason through a three-layer evaluation model, adapt the final layer to a target scene such as competition or fundraising, answer follow-up questions, and export a structured report.

## Major surfaces

- Operator console:
  `app/src/` contains the React workbench used to control the agent, inspect diagnosis state, and trigger follow-up or export actions.
- Agent orchestration layer:
  `app/server/` exposes `/api/analyze`, `/api/ask`, and `/api/report`, manages prompts, calls DeepSeek, and normalizes output.
- Shared reasoning contract:
  `app/shared/analysis.ts` is the source of truth for the three-layer diagnosis schema shared by frontend and backend.
- Inputs and references:
  meeting notes under `docs/references/`, research under `reference/`, and local sample BP files under `samples/local/` define product intent and validation data.
- Validation and artifacts:
  smoke evidence, screenshots, and run outputs belong under `artifacts/`.

## Agent loop

1. Ingest:
   parse source files into normalized BP text
2. Frame:
   set or confirm the target scene
3. Analyze:
   produce a three-layer diagnosis
4. Prioritize:
   derive top issues and rewrite actions
5. Interact:
   answer follow-up questions against the current analysis state
6. Export:
   generate a report artifact from the same session state

The UI should support this loop. It is not the loop itself.

## Current boundaries

- What belongs in this repo:
  the MVP agent code, shared scoring contract, workbench UI, orchestration layer, report generation, execution plans, and durable project docs.
- What stays outside this repo:
  production auth, persistence, hosted infrastructure, background workers, and external data systems not required for MVP validation.
- What is still undecided:
  whether session state remains in-memory or becomes persistent, whether report export stays markdown-first or moves to polished PDF, and whether future scenes expand beyond competition and investment.

## Domain model

- `layer1` document basics:
  completeness, structure, clarity, and consistency, plus missing items and red flags.
- `layer2` generic BP evaluation:
  problem, market, solution, traction, business model, and team.
- `layer3` scene-specific evaluation:
  competition mode uses social value, compliance, and defense readiness.
  investment mode uses growth potential, capital efficiency, and investor fit.
- `overall` synthesis:
  weighted score, verdicts, top issues, rewrite suggestions, and recommended follow-up questions.

## Session state

The minimum durable session object should include:

- source text
- source file metadata
- selected scene
- normalized analysis object
- follow-up Q&A state
- export payload

The MVP currently keeps this in memory on the server side and uses a `sessionId` to bind analyze, follow-up, and report flows. Future changes may move this to persistence, but should preserve the session-oriented design.

## Integration points

- DeepSeek API:
  used as the current model backend for structured diagnosis and follow-up.
- Local document parsing:
  frontend currently parses `pdf`, `docx`, `txt`, and `md` before submitting analysis requests.
- Report export:
  server renders markdown from the normalized analysis state.

## Known risks

- LLM output drift:
  model responses may deviate from the required schema or overstate unsupported claims.
- Product drift:
  future frontend work may regress into a generic AI result page if the agent loop stops guiding design.
- Secret leakage:
  local `.env` use is necessary for MVP validation but must never leak into docs, examples, or artifacts.

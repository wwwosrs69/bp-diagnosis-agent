# Exec Plan: Agent-First BP Analyzer MVP

## Goal

Turn the current repository into an agent-first MVP for BP diagnosis, where the frontend is the operator console and the backend orchestration layer is the real product core.

## Why now

The product direction has already moved beyond a generic analysis page. The real project is an agent that ingests a BP, applies a three-layer reasoning framework, adapts to a target scene, supports follow-up questioning, and exports a report. If implementation continues without adopting that framing, future work will drift toward UI polish instead of product capability.

## Current facts

- The code lives under `app/` with a React frontend and Express backend.
- `app/shared/analysis.ts` already defines a shared three-layer contract.
- The frontend has been restructured toward a workbench-style control surface and now preserves follow-up history within the current session.
- The backend now supports `/api/analyze`, `/api/ask`, and `/api/report` through modular agent capability files instead of a monolithic server file.
- Real DeepSeek-backed smoke validation has succeeded against the local sample BP in `samples/local/`.
- Repo-level harness files now exist, including architecture, planning, quality, reliability, and security docs.
- A repo-local meeting summary has been added under `docs/references/meeting-2026-05-03-summary.md`.

## Plan

1. Lock the product framing as agent-first.
   Outcome:
   root architecture and design docs describe the system as an agent with a workbench UI, not a static results page.
2. Preserve the shared reasoning contract as the agent backbone.
   Outcome:
   analysis, follow-up, and export all depend on the same normalized session object.
3. Continue product iteration around the agent loop.
   Outcome:
   future work focuses on session state, follow-up continuity, PDF preview anchoring, and report quality instead of surface-only polish.
4. Use execution plans for each significant capability expansion.
   Outcome:
   scene expansion, PDF preview, persistence, and report upgrades each become scoped workstreams instead of ad hoc edits.

## Progress notes

- Completed:
  modularized backend into config, prompts, model adapter, scoring capability, reporting capability, service layer, and routes
- Completed:
  upgraded prompt framing from generic structured assistant toward BP diagnosis agent behavior
- Completed:
  added README and product spec aligned with the meeting goal
- Completed:
  added session-like follow-up history in the current frontend workbench
- Verified:
  `npm run build` passes
- Verified:
  real `/api/analyze` and `/api/ask` smoke calls succeed against the sample BP after the refactor

## Validation

- docs:
  root architecture and design docs must consistently use agent-first language
- code:
  keep `cd app && npm run lint` and `cd app && npm run build` passing
- smoke:
  preserve successful `/api/analyze` validation for both `competition` and `investment` modes
- product:
  UI changes should still map cleanly to the ingest -> frame -> analyze -> prioritize -> interact -> export loop

## Open questions

- Should the next capability plan focus on session memory and follow-up continuity first?
- Should PDF visual preview be tied to diagnostic anchors in the next milestone?
- Should the report path remain markdown-first for MVP, or move toward styled PDF generation next?

## Done criteria

- Repo docs consistently frame the product as an agent-first BP diagnosis system.
- The current implementation is understood as a control console plus orchestration layer, not as a one-shot LLM page.
- Future capability work can proceed from this framing without re-arguing the product model.

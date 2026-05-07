# Agent Guide

This repository is operated as an AI-first workspace for the `BP Analyzer MVP`.

## Start here

- Read [ARCHITECTURE.md](/Users/leixiang/Desktop/BID/ARCHITECTURE.md) for system boundaries and current product shape.
- Read [PLANS.md](/Users/leixiang/Desktop/BID/PLANS.md) before starting any work that spans multiple files or sessions.
- Check `docs/exec-plans/active/` for the current workstream before opening new implementation threads.

## Operating rules

- Treat the repository as the source of truth for stable product, architecture, and quality decisions.
- Write or update an exec plan before non-trivial implementation, refactors, or product pivots.
- Keep references, research conclusions, and durable decisions in repo-local markdown instead of relying on chat history.
- Save runnable evidence, screenshots, and output artifacts under `artifacts/`.
- When architecture, reliability, quality bars, or secret handling changes, update the corresponding root or `docs/` file in the same workstream.

## Current project shape

- Product: BP analysis workbench for commercial plans.
- Core flow: upload BP -> run three-layer analysis -> inspect scene-specific scoring -> ask follow-up questions -> export report.
- Primary stack: `Vite + React + TypeScript` frontend and `Express + DeepSeek API` backend in `app/`.

## Key paths

- [ARCHITECTURE.md](/Users/leixiang/Desktop/BID/ARCHITECTURE.md)
- [PLANS.md](/Users/leixiang/Desktop/BID/PLANS.md)
- [docs/QUALITY_SCORE.md](/Users/leixiang/Desktop/BID/docs/QUALITY_SCORE.md)
- [docs/RELIABILITY.md](/Users/leixiang/Desktop/BID/docs/RELIABILITY.md)
- [docs/SECURITY.md](/Users/leixiang/Desktop/BID/docs/SECURITY.md)
- [docs/exec-plans/active/](/Users/leixiang/Desktop/BID/docs/exec-plans/active/)
- [docs/exec-plans/completed/](/Users/leixiang/Desktop/BID/docs/exec-plans/completed/)
- [docs/references/](/Users/leixiang/Desktop/BID/docs/references/)
- [artifacts/README.md](/Users/leixiang/Desktop/BID/artifacts/README.md)
- [reference/README.md](/Users/leixiang/Desktop/BID/reference/README.md)
- [samples/README.md](/Users/leixiang/Desktop/BID/samples/README.md)
- `app/`

# Harness Principles

Use these principles when bootstrapping or evolving an AI-first repo.

## 1. Minimal by default

Start with the smallest durable structure that answers the highest-frequency questions.

Default layers should usually be:

- `AGENTS.md`
- `PROMPT.md`
- `PLANS.md`
- `docs/WORK_RECORDS.md`
- `docs/plans/active/`
- `docs/plans/completed/`

Do not pre-create large doc taxonomies unless the project already needs them.

## 2. Separate stable context from current work

Keep different kinds of knowledge in different places:

- `AGENTS.md`: stable operating context for the repo
- `PROMPT.md`: current task bundle
- `docs/WORK_RECORDS.md`: what actually happened and what comes next
- `docs/plans/active/`: breakdown of one meaningful milestone

This separation makes handoff and context recovery much easier.

## 3. Promote only when repetition appears

Use a growth model instead of a fixed taxonomy:

1. Put immediate intent in `PROMPT.md`.
2. Record actual progress in `docs/WORK_RECORDS.md`.
3. Promote repeated operating facts into `AGENTS.md`.
4. Add `docs/knowledge/` only when durable facts no longer fit cleanly elsewhere.
5. Add `ARCHITECTURE.md` only when boundaries become important enough to deserve their own document.
6. Add `artifacts/` only when evidence is worth keeping.

## 4. Avoid empty shells

Empty templates and unused directories make it harder for new sessions to know what matters.

Prefer:

- fewer files with clearer roles
- on-demand expansion
- real examples over placeholder sprawl

## 5. Use the repo as the source of truth

If a fact matters to repeated execution, it should live in the repo rather than only in chat history.

The goal is not to document everything. The goal is to preserve the facts that help the next session act correctly.

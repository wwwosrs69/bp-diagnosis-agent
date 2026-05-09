# Operating Loop

Use this lightweight loop after bootstrap.

## 1. Read the current task bundle

Start with `PROMPT.md` to understand:

- what the current bundle is trying to achieve
- what should happen next
- what context matters
- what constraints apply

## 2. Read the repo operating context

Read `AGENTS.md` to understand:

- project structure
- terminology
- environment invariants
- standard operating procedures

## 3. Read current progress

Check `docs/WORK_RECORDS.md` and any active plan in `docs/plans/active/`.

This gives you the current state instead of just the intended state.

## 4. Plan before risky work

If the task is multi-step, risky, or spans multiple files, create or update a plan before implementation.

## 5. Validate and promote facts

After making changes:

- validate with the strongest relevant checks
- update `PROMPT.md` if the task bundle changed
- update `docs/WORK_RECORDS.md` with progress and next actions
- update `AGENTS.md` only when a fact became a stable operating rule
- create `docs/knowledge/`, `ARCHITECTURE.md`, or `artifacts/` only when there is real value in doing so

# Planning Rules

This repository uses execution plans as first-class project artifacts.

## Write a plan before implementation when

- the work spans frontend, backend, and product contract together
- the task will likely take more than one focused session
- the user is changing product direction, not just requesting a bugfix
- the work affects scoring logic, report output, or scene-specific behavior
- the task introduces new integrations, new secret handling, or new artifact flows

## Plan locations

- Active plans: `docs/exec-plans/active/`
- Completed plans: `docs/exec-plans/completed/`
- Use `docs/exec-plans/EXEC_PLAN_TEMPLATE.md` only as a starting scaffold; replace placeholders immediately

## Minimum plan contents

- goal and product reason
- current facts and constraints
- phased implementation steps
- validation strategy
- open questions or deferred decisions
- done criteria tied to user-visible outcomes

## During execution

- update the plan when a milestone completes or scope changes
- keep notes factual; do not paste raw chat transcripts
- record important evidence paths under `artifacts/` when relevant
- move the plan to `completed/` when the workstream closes

## Current expectation

For this project, any material work on:
- the three-layer scoring contract
- the workbench information architecture
- scene-specific evaluation logic
- report export behavior

should begin with or update an active exec plan.

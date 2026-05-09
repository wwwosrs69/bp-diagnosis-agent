---
name: project-harness-bootstrap
description: |
  Bootstrap a new or existing repository for agent-first, harness-driven development.

  Use when the user wants to start a new project, convert an existing repo into a lightweight AI-plannable workspace, or asks for AGENTS.md, PROMPT.md, execution plans, repo-local docs, work records, or harness-style project structure inspired by OpenAI's Harness Engineering workflow.

  Core behavior: scaffold a minimal but durable repo harness, keep AGENTS.md focused on project structure, terminology, environment invariants, and SOPs, add a project-level PROMPT.md for the current task bundle, and let extra docs and artifacts grow only when the project complexity actually demands them.
---

# Project Harness Bootstrap

Use this skill when a repository should be easy for AI agents to plan, execute, and maintain over time.

## When this skill applies

Typical triggers:

- The user is starting a new project from scratch
- The user says the repo should be "AI-first", "100% AI", or "agent-first"
- The user asks for a harness, bootstrap, AGENTS.md, PLANS.md, PROMPT.md, work records, or execution-plan workflow
- The user wants a repo-local operating system before feature work starts
- The user wants to retrofit an existing repo so AI can plan and operate inside it reliably

Do not use this skill for:

- Tiny throwaway scripts
- One-off bugfixes in repos that already have a good operating harness
- Purely exploratory notebooks where no durable repo workflow is needed

## Design principle: minimal by default

Start with the smallest structure that answers the highest-frequency questions. Do not pre-generate a large docs taxonomy just because it might become useful later.

Default bootstrap should create only:

- `AGENTS.md`
- `PROMPT.md`
- `PLANS.md`
- `docs/WORK_RECORDS.md`
- `docs/plans/active/`
- `docs/plans/completed/`

Everything else is optional and should appear only when complexity warrants it.

## Document roles

Keep these files distinct:

- `AGENTS.md`: project-specific structure, terminology, environment invariants, and common SOPs
- `PROMPT.md`: the current task bundle, expressed as Objective, Workbench, Context, Tasks, and Constraints
- `PLANS.md` plus `docs/plans/active/`: when and how to break one milestone into executable steps
- `docs/WORK_RECORDS.md`: what actually happened, what changed, and what comes next

Optional layers:

- `ARCHITECTURE.md`: only when stable system boundaries are complex enough to deserve a separate document
- `docs/knowledge/`: only when repeated facts no longer fit cleanly in `AGENTS.md` or `WORK_RECORDS.md`
- `artifacts/`: only when there is real evidence to keep, such as logs, screenshots, or benchmark output

If `AGENTS.md` starts turning into a weekly task list, move that content into `PROMPT.md`. If `PROMPT.md` starts becoming a repo handbook, move that content into `AGENTS.md` or `docs/knowledge/`.

## PROMPT.md structure

Use this five-part shape for the current task bundle:

- `Objective`: why this bundle exists and what should be delivered
- `Workbench`: the next actions to push immediately
- `Context`: references to code, docs, and knowledge rather than pasting a giant brief inline
- `Tasks`: expanded task specifications with scope, expected change, validation, and output
- `Constraints`: the rules that prevent drift and keep the work inside the intended lane

This structure is intentionally layered:

- `Objective` answers why and what outcome matters
- `Workbench` answers what to execute now
- `Context` keeps source material referenced instead of bloating the prompt body
- `Tasks` turns the workbench into clear specifications
- `Constraints` centralizes the rules so they do not scatter across the file

## Growth rules

Default to this promotion path:

1. Write immediate intent in `PROMPT.md`.
2. Record actual progress and decisions in `docs/WORK_RECORDS.md`.
3. If a fact repeats across multiple task bundles, promote it into `AGENTS.md`.
4. If stable technical or product knowledge keeps accumulating, create `docs/knowledge/`.
5. If system boundaries become materially important, create `ARCHITECTURE.md`.
6. If evidence matters, create `artifacts/<task-or-date>/` on demand.

Do not create empty categories just to make the tree look comprehensive.

## Default workflow

1. Identify the project goal, repo root, primary stack, and whether this is greenfield or retrofit.
2. Run `scripts/bootstrap_harness.py` from this skill to scaffold the base harness into the target repo.
3. Keep the generated `AGENTS.md` concise but project-specific. It should define repo structure, core terms, environment assumptions, and recurring SOPs.
4. Keep `PROMPT.md` focused on the current task bundle only.
5. Use `docs/WORK_RECORDS.md` as the running record of progress, blockers, and handoffs.
6. For any non-trivial milestone, create a plan in `docs/plans/active/` before implementation.
7. Grow `ARCHITECTURE.md`, `docs/knowledge/`, and `artifacts/` only when there is concrete value in doing so.

## Recommended operating loop

Default to this five-step loop for development and debugging:

1. Read `PROMPT.md` first to understand the current objective, workbench, context, tasks, and constraints.
2. Read `AGENTS.md` to learn the project structure, vocabulary, environment invariants, and common SOPs before changing code.
3. Read the relevant code, `docs/WORK_RECORDS.md`, and any active plan in `docs/plans/active/`.
4. Plan before code for any task that is multi-step, risky, or likely to span multiple files.
5. Validate with the strongest available checks, then update `PROMPT.md`, `AGENTS.md`, and `docs/WORK_RECORDS.md` when operating facts changed.

This loop is intentionally lightweight. The goal is fast context recovery and clean handoffs, not process for its own sake.

## Bundled resources

- `scripts/bootstrap_harness.py` - scaffolds the repo harness from templates
- `references/harness-principles.md` - concise design principles for AI-first repos
- `references/operating-loop.md` - planning and upkeep loop after bootstrap
- `templates/` - starter files for the minimal operating harness plus a few optional layers

## Bootstrap command

Run from the target machine:

```bash
python /path/to/project-harness-bootstrap/scripts/bootstrap_harness.py \
  --root /path/to/target-repo \
  --project "Project Name" \
  --mode greenfield \
  --stack generic
```

Optional layers can be added up front if they are clearly needed:

```bash
python /path/to/project-harness-bootstrap/scripts/bootstrap_harness.py \
  --root /path/to/target-repo \
  --project "Project Name" \
  --mode retrofit \
  --stack fullstack \
  --with-architecture \
  --with-knowledge \
  --with-artifacts
```

Common stacks for `--stack` are `generic`, `python`, `node`, `research`, and `fullstack`.

## Required outcomes

After using this skill, the target repo should have all of the following:

- An `AGENTS.md` that defines project structure, terminology, environment invariants, and common SOPs
- A root-level `PROMPT.md` that defines the current task bundle with Objective, Workbench, Context, Tasks, and Constraints
- `PLANS.md` describing when to write execution plans
- `docs/WORK_RECORDS.md` as the current-focus and handoff index
- `docs/plans/active/` and `docs/plans/completed/`
- A clear next step, usually the first active plan for the first milestone

Optional outcomes, only when needed:

- `ARCHITECTURE.md`
- `docs/knowledge/`
- `artifacts/`

## Editing guidance

- Prefer the smallest durable harness that still gives agents clear operating lanes.
- Keep `AGENTS.md` operational but stable. It should describe how this repo works, not what this week happens to be doing.
- Keep `PROMPT.md` scoped to the current task bundle. It should not become a dump of background material or a long-lived architecture note.
- Keep `docs/WORK_RECORDS.md` practical and current; avoid turning it into a diary of every tiny change.
- If the project already has docs, merge carefully instead of replacing them blindly.
- When retrofitting, preserve existing repo structure and add harness files around it.
- If the stack implies better defaults, adapt the generated docs instead of forcing generic wording.

## Completion checklist

Before calling the bootstrap done, verify:

- `AGENTS.md` explains the repo structure, project terms, environment invariants, and common SOPs
- `PROMPT.md` clearly states the current objective, workbench, task specs, and constraints
- generated files use the real project name and stack
- `docs/WORK_RECORDS.md` has an initial entry or clear placeholder for current focus
- the first active plan exists when meaningful work is about to begin
- the user can now start a new workstream without re-explaining the repo layout

## References

Open only what you need:

- `references/harness-principles.md`
- `references/operating-loop.md`

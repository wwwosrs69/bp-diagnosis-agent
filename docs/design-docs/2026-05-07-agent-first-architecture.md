# Agent-First Architecture

## Core framing

This project should be treated as a BP analysis agent, not as a static scoring page.

The UI is only the operator console for that agent. The real product value is the agent's ability to:

- read and normalize a BP input
- choose the correct evaluation scene
- reason through a three-layer scoring framework
- identify missing information and red flags
- synthesize the most important issues
- answer follow-up questions with awareness of prior analysis
- export a reusable report artifact

If the implementation is designed as “a frontend that calls an LLM once and shows cards”, it will drift into a demo. If it is designed as “an agent with a controlled reasoning loop and stable contract”, it can grow into a real product.

## Agent objective

Given a BP document and a target scene, the agent should produce a diagnosis that helps the user decide:

1. whether the BP is currently convincing enough for that scene
2. where the biggest weaknesses are
3. what should be rewritten first
4. what questions are likely to come next

The MVP does not need autonomous multi-step browsing or external research. It does need a stable analysis loop and explicit state.

## Agent state

The minimum durable state for one BP session is:

- source document text
- source file metadata
- selected scene: `competition` or `investment`
- normalized analysis result
- follow-up Q&A history
- exportable report payload

This means the product should be designed around a session object, even if the MVP currently keeps that state in memory.

## Agent loop

The core loop should be:

1. Ingest
   Parse `pdf/docx/txt/md` into source text and capture file metadata.
2. Frame
   Decide or confirm the target scene.
3. Analyze
   Run the three-layer reasoning contract and normalize the output.
4. Prioritize
   Compress the diagnosis into top issues and rewrite actions.
5. Interact
   Accept follow-up questions against the same analysis state.
6. Export
   Render the current state into a report artifact.

This loop is the product backbone. The UI should expose and support this loop, not replace it.

## Why the three-layer model matters

The three-layer model is not just a display structure. It is the agent's reasoning schema.

- `layer1` answers:
  can this BP be trusted and read efficiently at all?
- `layer2` answers:
  does the business logic stand up under general scrutiny?
- `layer3` answers:
  does this BP fit the specific audience and context?

Without this layered reasoning, the agent cannot separate foundational defects from scene-specific weaknesses.

## Surfaces in an agent-first product

### 1. Control console

This is the current frontend workbench.

Its purpose is to:
- ingest the document
- set or switch the scene
- visualize the current diagnosis state
- trigger follow-up or export actions

It is not the intelligence layer.

### 2. Agent orchestration layer

This is the backend service in `app/server/`.

Its purpose is to:
- hold prompts and output constraints
- invoke DeepSeek
- normalize output into the shared contract
- preserve the session reasoning context for follow-up questions
- enforce scene-specific behavior

This is the MVP's real product core.

### 3. Shared reasoning contract

This is `app/shared/analysis.ts`.

It defines:
- what the agent must return
- how the frontend can trust and render it
- how report export stays aligned with the same diagnosis object

The contract is what prevents prompt drift from becoming product drift.

## Recommended near-term architecture direction

For the MVP, the agent can remain a single orchestrator with a single model backend.

But it should already be structured as if later it can gain internal sub-capabilities:

- parser capability
- scoring capability
- red-flag capability
- rewrite-planning capability
- follow-up Q&A capability
- report-render capability

The current implementation does not need separate processes for these. It should keep the code boundaries clear enough that they could be split later.

## Product implication

If this is an agent, the next UI improvements should not be generic polish first.

The next meaningful improvements are:

- make session state explicit
- add PDF preview tied to diagnosis anchors
- make follow-up history persistent within a session
- improve rewrite suggestions so they look like task planning, not only comments
- prepare for scene expansion beyond competition and investment

## Current conclusion

The correct framing for this repository is:

- not “BP scoring webpage”
- not “LLM summary demo”
- but “agent-first BP diagnosis product with a workbench UI”

All future design, architecture, and evaluation decisions should be checked against that framing.

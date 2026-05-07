# Meeting Goal Gap Checklist

This file tracks the remaining gaps between the 2026-05-03 meeting goals and the current repository state.

## Status legend

- `done`: already implemented and usable in the current MVP
- `partial`: implemented in the main flow, but not yet strong enough or not yet finished end-to-end
- `open`: not yet implemented

## Goal-by-goal checklist

### 1. BP upload and ingestion

- Status: `done`
- Current state:
  - upload supports `pdf / docx / txt / md`
  - frontend can extract text
  - PDF preview is already connected
- Remaining gap:
  - no evidence-to-PDF anchor linkage yet

### 2. Dual-scene output: competition and investment

- Status: `done`
- Current state:
  - frontend supports mode switching
  - backend prompt and normalization support both scenes
  - outputs differ at layer3 and overall verdict level
- Remaining gap:
  - scene-specific depth can still improve, especially for investment judgment quality

### 3. Three-layer diagnosis model

- Status: `done`
- Current state:
  - `layer1`: document basics
  - `layer2`: business core
  - `layer3`: scene dynamics
- Remaining gap:
  - none for MVP structure

### 4. Product should help revision, not only show a score

- Status: `done`
- Current state:
  - top issues
  - rewrite suggestions
  - blocker note / missing items / red flags
  - consistency checks
- Remaining gap:
  - rewrite suggestions are still general in some cases and can become more section-specific

### 5. Follow-up interaction after first diagnosis

- Status: `done`
- Current state:
  - server-side session-backed follow-up is working
  - frontend shows follow-up input and history
- Remaining gap:
  - session persistence is still in-memory only
  - follow-up UX can become more like a dedicated session console

### 6. Report export

- Status: `partial`
- Current state:
  - report export is implemented
  - report includes three-layer analysis and consistency section
- Remaining gap:
  - output is still markdown-first
  - report presentation is not yet polished enough for a stronger demo or delivery artifact

### 7. Business-model evaluation quality

- Status: `partial`
- Current state:
  - business model is already part of layer2 scoring
  - consistency checks partially constrain business-model plausibility
- Remaining gap:
  - this is still the largest quality gap from the meeting standard
  - the system needs stronger judgment around:
    - revenue mechanism clarity
    - repeatability and expansion path
    - unit economics credibility
    - customer payment logic
    - service-to-product transition logic

### 8. Stronger report depth and structure

- Status: `partial`
- Current state:
  - report structure is present
  - follow-up and rewrite outputs are included
- Remaining gap:
  - section hierarchy can be clearer
  - citations/evidence are not yet surfaced in a strong way
  - output still feels MVP-level rather than presentation-grade

### 9. Analysis workbench, not decorative landing page

- Status: `partial`
- Current state:
  - frontend is already a workbench rather than a one-shot summary page
  - document pane and analysis sidebar structure are in place
- Remaining gap:
  - empty state and result-state UI are still being refined
  - some terminology and visual hierarchy still need cleanup
  - mobile result-state quality still needs another pass

### 10. Backend should behave like an analysis agent

- Status: `partial`
- Current state:
  - prompt, normalization, report generation, consistency checks, and sessions are separated into backend capabilities
  - server-side session flow is already in place
- Remaining gap:
  - evidence/source-location capability is not complete
  - session persistence is not durable
  - deeper operator/debug observability is still missing

## Highest-priority remaining gaps

These are the most important remaining gaps if we continue aligning the repo with the meeting standard.

1. Strengthen business-model evaluation quality.
2. Add structured evidence/source-location output and connect it to PDF preview.
3. Improve report quality beyond markdown-first MVP output.
4. Continue refining the workbench UI, especially empty state, mobile result state, and terminology cleanup.
5. Decide whether session persistence is required for the next milestone.

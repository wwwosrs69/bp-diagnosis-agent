# Reliability

Project: `BP Analyzer MVP`

## Reliability goals

- A user can upload a BP, run analysis, inspect three-layer results, ask one follow-up question, and export a report without leaving the workbench.
- Failures in model response formatting should be absorbed by server-side normalization whenever possible.
- Parsing and model failures must surface as clear UI errors instead of blank or half-rendered states.

## Critical flows

- Flow 1:
  parse a local `pdf/docx/txt/md` file into text in the frontend.
- Flow 2:
  send the source text plus scene mode to `/api/analyze` and render a valid three-layer result.
- Flow 3:
  ask a follow-up question against an existing analysis context and receive a bounded answer plus action suggestions.
- Flow 4:
  export a markdown report from the current analysis object.

## Signals and evidence

- logs:
  server startup logs and API error responses
- screenshots:
  UI evidence should go under `artifacts/screenshots/`
- run outputs:
  shell smoke logs or captured responses can go under `artifacts/runs/`
- smoke checks:
  at minimum, one competition-mode and one investment-mode request against `/api/analyze`

## Failure handling

- parsing failure:
  block analysis and show a user-facing error
- DeepSeek failure:
  return a server error with the model/provider message, do not fake a success state
- schema mismatch:
  normalize missing arrays, scores, and strings to safe defaults, while keeping the response shape valid
- escalation path:
  if repeated smoke checks fail after a scoring-contract change, stop UI iteration and repair the shared contract path first

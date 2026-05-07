# Product Spec: BP Analyzer MVP

## Scope

Build a demo-capable BP analysis agent that can evaluate a business plan under different scenes and help users improve the document.

The MVP should support:

- business plan upload and text ingestion
- competition mode and investment mode
- three-layer diagnosis
- top issues and rewrite suggestions
- follow-up questioning
- report export

## Non-goals

- automatic PPT generation as a core workflow
- multi-user accounts or persistence
- external market research retrieval
- autonomous internet browsing by the product itself
- polished production-grade report rendering beyond MVP needs

## Target users

- student or competition teams preparing BP materials
- founders or operators polishing a fundraising BP
- internal reviewers who need a structured first-pass diagnosis

## Success criteria

- the product can clearly show why a BP is weak, not only output a score
- competition and investment modes produce visibly different scene judgments
- a user can ask follow-up questions without restating the entire document context
- report output is structured enough to be reused in review or revision work

## Critical flows

1. Upload a BP and run first-pass diagnosis.
2. Inspect the three-layer result and identify the highest-priority issues.
3. Ask a follow-up question about weak sections or rewrite priorities.
4. Export the diagnosis as a structured report.

## Product requirements from the meeting

- preserve dual-scene thinking:
  competition and investment
- evolve from the earlier 6+1 / 7-dimension view into a three-layer framework
- strengthen business-model evaluation quality
- support iterative interaction after the first diagnosis
- improve report output depth and structure

## Open questions

- should PDF preview become part of the next MVP milestone
- should report export remain markdown-first or move to styled PDF
- whether the next new scene should be CVC / strategic investment or something else

## Tracking docs

- [Meeting goal gap checklist](./meeting-goal-gap-checklist.md)

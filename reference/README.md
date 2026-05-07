# Reference Library

Stable external reference material lives here.

## Layout

- `research/`
  text references that directly inform product direction, scoring logic, or prompt design
- `imported-projects/`
  third-party or prior internal reference projects kept for selective borrowing
- `archives/`
  local-only binary archives and PDFs; ignored from git by default

## Usage rules

- Prefer `research/` for durable markdown notes that should be searchable in git.
- Treat `imported-projects/` as read-only reference code unless a plan explicitly says otherwise.
- `imported-projects/` is ignored by default in git; add only curated notes or extracted learnings, not the full workspace.
- Do not rely on `archives/` in tracked docs or tests because those files are intentionally ignored.

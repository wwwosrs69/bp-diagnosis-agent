# Security

Project: `BP Analyzer MVP`

## Secrets and credentials

- Local secrets currently live in `app/.env`.
- Required environment variables:
  - `DEEPSEEK_API_KEY`
  - `DEEPSEEK_BASE_URL`
  - `DEEPSEEK_MODEL_PROD`
  - `PORT`
- Current testing default:
  use `deepseek-v4-flash` unless a specific workstream needs a different model.
- Example configs must use placeholders only.
- Real keys must never be copied into docs, templates, screenshots, or exported artifacts.

## Sensitive data

- BP source text can contain commercially sensitive information.
- Follow-up questions and generated reports may repeat sensitive details from the original BP.
- Parsed BP text, model prompts, or raw responses should not be casually stored under repo-visible artifact paths unless explicitly needed for debugging.

## Current expectations

- The DeepSeek key must stay server-side and never be exposed to frontend bundles.
- Report export should be generated from server-side analysis state, not by embedding secrets or provider details in the client.
- If sample BP files are used for demos, treat them as restricted project inputs rather than generic fixtures.

## Review checklist

- shared contract changes reviewed for accidental secret or raw prompt leakage
- server routes reviewed for unbounded logging of BP contents
- artifact and temp directories checked before preserving run outputs
- `.env.example` retains placeholders only

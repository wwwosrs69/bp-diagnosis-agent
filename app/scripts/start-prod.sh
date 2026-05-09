#!/usr/bin/env bash
set -euo pipefail

: "${DEEPSEEK_API_KEY:?DEEPSEEK_API_KEY is required}"

export PORT="${PORT:-18081}"
export NODE_ENV="${NODE_ENV:-production}"

exec node --import tsx server/index.ts

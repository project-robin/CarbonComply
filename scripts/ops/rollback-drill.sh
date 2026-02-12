#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "${ROOT_DIR}"

TIMESTAMP_UTC="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
CURRENT_SHA="$(git rev-parse --short HEAD)"
PREVIOUS_SHA="$(git rev-parse --short HEAD~1 2>/dev/null || true)"
REPORT_PATH="plans/rollback-drill-report.md"

run_check() {
  local name="$1"
  local command="$2"
  if eval "${command}" >/dev/null 2>&1; then
    echo "- [x] ${name}"
  else
    echo "- [ ] ${name}"
    return 1
  fi
}

{
  echo "# Rollback Drill Report"
  echo
  echo "- Timestamp (UTC): ${TIMESTAMP_UTC}"
  echo "- Current commit: ${CURRENT_SHA}"
  echo "- Previous commit candidate: ${PREVIOUS_SHA:-N/A}"
  echo
  echo "## Preconditions"
  run_check "Runbook exists" "test -f docs/incident-response-runbook.md"
  run_check "CI release gates workflow exists" "test -f .github/workflows/release-gates.yml"
  run_check "Rollback drill script exists" "test -f scripts/ops/rollback-drill.sh"
  echo
  echo "## Dry-run rollback plan"
  echo "1. Freeze releases and declare incident in war-room channel."
  echo "2. Select previous known-good commit (${PREVIOUS_SHA:-<fill-manually>})."
  echo "3. Redeploy application from selected commit via CI release gates workflow."
  echo "4. Redeploy Convex functions from selected commit."
  echo "5. Run smoke checks and monitor alert dashboard for 15 minutes."
  echo "6. Publish incident update and recovery status."
  echo
  echo "## Verification commands"
  echo "- \`npm run lint\`"
  echo "- \`npm run typecheck\`"
  echo "- \`npm run test\`"
} > "${REPORT_PATH}"

echo "Rollback drill report written to ${REPORT_PATH}"

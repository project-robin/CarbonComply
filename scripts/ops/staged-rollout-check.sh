#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "${ROOT_DIR}"

TIMESTAMP_UTC="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
REPORT_PATH="plans/staged-rollout-check-report.md"

pass=true

check_file() {
  local label="$1"
  local file="$2"
  if [[ -f "${file}" ]]; then
    echo "- [x] ${label}: \`${file}\`"
  else
    echo "- [ ] ${label}: \`${file}\`"
    pass=false
  fi
}

{
  echo "# Staged Rollout Readiness Check"
  echo
  echo "- Timestamp (UTC): ${TIMESTAMP_UTC}"
  echo
  echo "## Required artifacts"
  check_file "Release gates workflow" ".github/workflows/release-gates.yml"
  check_file "Monitoring baseline" "docs/monitoring-baseline.md"
  check_file "Rollback runbook" "docs/incident-response-runbook.md"
  check_file "Staged rollout and UAT plan" "docs/staged-rollout-uat.md"
  check_file "Pilot sign-off template" "plans/pilot-uat-signoff.md"
  echo
  echo "## Command checklist"
  echo "- \`npm run lint\`"
  echo "- \`npm run typecheck\`"
  echo "- \`npm run test\`"
  echo "- \`npm run test:artifacts\`"
  echo
  if [[ "${pass}" == "true" ]]; then
    echo "## Status"
    echo "- PASS"
  else
    echo "## Status"
    echo "- FAIL (missing required rollout artifacts)"
  fi
} > "${REPORT_PATH}"

if [[ "${pass}" != "true" ]]; then
  echo "Staged rollout check failed. See ${REPORT_PATH}" >&2
  exit 1
fi

echo "Staged rollout check passed. Report written to ${REPORT_PATH}"

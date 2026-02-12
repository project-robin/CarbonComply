#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-3100}"
BASE_URL="http://127.0.0.1:${PORT}"

cleanup() {
  if [[ -n "${SERVER_PID:-}" ]] && kill -0 "${SERVER_PID}" 2>/dev/null; then
    kill "${SERVER_PID}" || true
    wait "${SERVER_PID}" 2>/dev/null || true
  fi
}
trap cleanup EXIT

NEXT_TELEMETRY_DISABLED=1 npm run start -- -H 127.0.0.1 -p "${PORT}" >/tmp/carboncomply-e2e-smoke.log 2>&1 &
SERVER_PID=$!

for _ in {1..60}; do
  if curl -sSf "${BASE_URL}/" >/dev/null; then
    break
  fi
  sleep 1
done

curl -sSf "${BASE_URL}/" | rg -q "CarbonComply"
curl -sSf "${BASE_URL}/privacy" | rg -q "Privacy Policy"
curl -sSf "${BASE_URL}/terms" | rg -q "Terms of Service"
curl -sS -o /dev/null -w "%{http_code}" "${BASE_URL}/sign-in" | rg -q "200"

# Auth-protected routes should not return server errors; redirect is acceptable.
dashboard_status="$(curl -sS -o /dev/null -w "%{http_code}" "${BASE_URL}/dashboard")"
if [[ "${dashboard_status}" == "500" ]]; then
  echo "Dashboard returned 500 during smoke test" >&2
  exit 1
fi

reports_status="$(curl -sS -o /dev/null -w "%{http_code}" "${BASE_URL}/reports")"
if [[ "${reports_status}" == "500" ]]; then
  echo "Reports returned 500 during smoke test" >&2
  exit 1
fi

echo "E2E smoke checks passed on ${BASE_URL}"

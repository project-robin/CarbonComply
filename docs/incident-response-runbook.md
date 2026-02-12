# Incident Response and Rollback Runbook

Phase 4 Item 3 baseline.

## Severity Levels
- `SEV-1`: Full outage, auth unavailable, or report generation broken for all users.
- `SEV-2`: Major feature degradation with significant business impact.
- `SEV-3`: Minor degradation or isolated defects with workaround.

## Trigger Conditions
- Error-rate alert in monitoring dashboard crosses threshold.
- Auth failure spike alert is active for more than 5 minutes.
- Report failure spike or p95 latency alert persists for 15 minutes.

## Immediate Response (0 to 15 min)
1. Declare incident in incident channel with severity and start time.
2. Assign roles: Incident Commander, Communications Lead, Triage Engineer.
3. Freeze deployments.
4. Capture current evidence:
   - Active alerts from `monitoring.getOperationalOverview`
   - Recent events from `monitoring.listRecentEvents`
   - Last successful release SHA

## Triage and Containment (15 to 30 min)
1. Confirm blast radius: affected plans, regions, routes, and APIs.
2. Validate whether issue is app deploy, Convex deploy, or env/config drift.
3. Contain impact:
   - Disable risky rollout stage
   - Gate affected feature path if needed
   - Switch to previous stable release candidate

## Rollback Procedure
1. Identify target rollback SHA (`HEAD~1` or last known-good CI deploy).
2. Re-run release pipeline against target SHA.
3. Redeploy application and Convex functions from same SHA.
4. Run post-rollback verification:
   - `npm run lint`
   - `npm run typecheck`
   - `npm run test`
   - smoke checks on `/`, `/dashboard`, `/reports`
5. Monitor alerts and metrics for 15 minutes.
6. Close incident only when alerts return to normal and UAT smoke passes.

## Communications
- Initial status update within 15 minutes.
- Update cadence every 30 minutes for SEV-1/SEV-2.
- Final summary must include:
  - Root cause
  - Time to detect and recover
  - User impact and remediation

## Post-Incident (within 24 hours)
1. Record timeline and root cause.
2. Create action items with owners and due dates.
3. Add regression tests and/or alert tuning.
4. Link postmortem and incident ID in `plans/`.

## Drill Execution
- Run rollback drill monthly:
  - `npm run ops:rollback-drill`
- Store drill output in:
  - `plans/rollback-drill-report.md`

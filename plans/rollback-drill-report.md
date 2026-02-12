# Rollback Drill Report

- Timestamp (UTC): 2026-02-12T05:58:51Z
- Current commit: 678ce48
- Previous commit candidate: N/A

## Preconditions
- [x] Runbook exists
- [x] CI release gates workflow exists
- [x] Rollback drill script exists

## Dry-run rollback plan
1. Freeze releases and declare incident in war-room channel.
2. Select previous known-good commit (<fill-manually>).
3. Redeploy application from selected commit via CI release gates workflow.
4. Redeploy Convex functions from selected commit.
5. Run smoke checks and monitor alert dashboard for 15 minutes.
6. Publish incident update and recovery status.

## Verification commands
- `npm run lint`
- `npm run typecheck`
- `npm run test`

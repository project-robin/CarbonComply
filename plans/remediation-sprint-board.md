# Launch Remediation Sprint Board

## Sprint Scope
- Goal: Close launch-critical defects before production rollout.
- Window: Immediate hotfix sprint.
- Rule: All `P0` tickets must pass automated + manual acceptance before release.

## Ticket Board

### P0-001: Sanitize user-facing backend errors
- Priority: `P0`
- Status: `Done`
- Owner: Engineering
- Problem: Raw Convex internals (request IDs, file paths, handler traces) were shown in UI errors.
- Remediation:
  - Added shared sanitizer: `lib/user-facing-errors.mjs`.
  - Routed key UI surfaces to sanitizer (`facilities`, `activity`, `reports`, `settings`, `error boundary`, `user initializer`).
  - Added known-message mapping for plan-limit and linked-activity deletion constraints.
- Acceptance criteria:
  1. No toast/dialog/error panel shows `Request ID`, `../convex`, or handler stack fragments.
  2. Known business errors show clear actionable copy.
  3. Unknown backend failures return safe generic fallback copy.
- Automated regression tests:
  - `tests/launch-blockers.test.mjs`:
    - `user-facing errors sanitize raw Convex internals and map known cases`
    - `critical UI flows use shared user-facing error sanitizer`
- Manual QA test cases:
  1. Trigger facility limit error on Exporter plan (create 6th facility when max is 5).
     - Expected: user-safe message only.
  2. Try deleting facility with linked activities.
     - Expected: actionable but sanitized message.

### P0-002: Eliminate `"Unknown"` facility labels in exports
- Priority: `P0`
- Status: `Done`
- Owner: Engineering
- Problem: JSON export used `"Unknown"` when activity facility references were orphaned, reducing traceability.
- Remediation:
  - Added export resolver in `convex/reports.ts` (`buildExportActivities`).
  - Replaced `"Unknown"` fallback with traceable fallback: `Archived Facility (<facilityId>)`.
  - Added `facilityId` per activity row in export payload.
  - Added `metadata.dataQuality` with orphaned counts/IDs.
- Acceptance criteria:
  1. Export payload never emits `facility: "Unknown"` for activities.
  2. Every activity row has facility traceability (`facility` label + `facilityId`).
  3. Export metadata includes orphaned-facility visibility when present.
- Automated regression tests:
  - `tests/launch-blockers.test.mjs`:
    - `report export uses traceable facility fallback instead of 'Unknown'`
- Manual QA test cases:
  1. Generate JSON export for periods including legacy/orphaned activity rows.
     - Expected: `Archived Facility (<id>)` instead of `Unknown`.
  2. Verify `metadata.dataQuality.orphanedActivityCount` and `orphanedFacilityIds` appear when applicable.

### P1-001: Fix Settings action dead-ends
- Priority: `P1`
- Status: `Open`
- Owner: Product + Engineering
- Problem: `Upgrade` and `Change Password` in Settings provide no clear flow.
- Proposed remediation:
  - Wire `Upgrade` to billing/plan page or pricing modal.
  - Wire `Change Password` to Clerk account/security modal route with explicit success/failure feedback.
- Acceptance criteria:
  1. Both buttons produce deterministic navigation/action.
  2. Both flows provide user feedback on failure.
- Manual QA test cases:
  1. Click `Upgrade` from all plans.
  2. Click `Change Password`, confirm navigation to security flow.

### P1-002: Align landing CTA semantics (`Contact Sales`)
- Priority: `P1`
- Status: `Open`
- Owner: Product + Growth
- Problem: `Contact Sales` currently routes to sign-up, mismatching intent.
- Proposed remediation:
  - Either route to real sales contact flow, or relabel CTA to `Create Account`.
- Acceptance criteria:
  1. CTA label and destination are semantically aligned.
  2. Conversion path still measurable via analytics.
- Manual QA test cases:
  1. Validate CTA route + destination content match user expectation.

## Release Gate for this Sprint
- Required commands:
  1. `npm run lint`
  2. `npm run test`
  3. `npm run typecheck`
- Exit condition:
  - `P0-001` and `P0-002` are both `Done` and all gates pass.

# Staged Rollout and UAT Plan

Phase 4 Item 4 baseline.

## Rollout Stages
1. Stage A (Internal): 0% external, internal team only.
2. Stage B (Pilot): up to 10% pilot orgs.
3. Stage C (Broad): 50% traffic after pilot sign-off.
4. Stage D (General): 100% after all gates pass.

## Stage Gates
- CI release gates all green:
  - lint, typecheck, tests, build, artifacts, e2e smoke, security audit
- No active critical alerts in monitoring overview.
- Reconciliation consistency confirmed in report metadata.
- Rollback drill report current (within last 30 days).

## UAT Scenario Matrix
- Auth:
  - Sign in with OTP
  - Sign out and re-login
- Core workflow:
  - Create facility
  - Add activity
  - Edit/delete facility/activity
- Reporting:
  - Generate CBAM XML
  - Generate Carbon JSON/PDF/XLSX
  - Validate reconciliation metadata exists and is consistent
- Guardrails:
  - Invalid period is blocked gracefully
  - Plan-gated features show correct CTA

## Acceptance Criteria
- No P0/P1 defects in pilot stage.
- No critical active alerts for 24h in pilot.
- UAT checklist pass rate 100% for required scenarios.

## Sign-off
- Use template: `plans/pilot-uat-signoff.md`
- Required approvers:
  - Product owner
  - QA lead
  - Engineering owner

# Production Readiness Phase Task List

## Phase Gates
- Rule 1: Do not start a later phase until the current phase exit criteria is fully met.
- Rule 2: Every fix ships with automated regression coverage and verification commands.
- Rule 3: Every phase closes with an explicit go/no-go checkpoint.

## Phase 0: Launch Blockers (Feb 11 to Feb 14)
- [x] Update CSP for Clerk worker usage and validate sign-in/sign-out redirects.
- [x] Add strict runtime environment validation and deployment key mismatch checks.
- [x] Enforce tier gating in UI before protected report calls.
- [x] Align pricing/report claims with actual behavior.
- [x] Bind sidebar plan text/capabilities to real org state.
- [x] Add regression checks for auth, plan gating, and security headers.
- Exit criteria: passed.

## Phase 1: Core Product Value Path (Feb 15 to Feb 21)
- [x] Replace fallback/mock-like displays with real loading/empty/onboarding states.
- [x] Implement complete user journey from onboarding to first export.
- [x] Add edit/delete flows for facilities and activities.
- [x] Add in-app guidance about required inputs and expected outputs.
- [x] Add regression checks for onboarding progression and dashboard data-source parity.
- Exit criteria: passed.

## Phase 2: Reporting and Compliance Parity (Feb 22 to Feb 28)
- [x] Item 1: Real artifact parity for advertised formats.
- [x] Item 1.1: CBAM remains XML artifact export.
- [x] Item 1.2: Carbon report JSON artifact export (real file).
- [x] Item 1.3: Carbon report XLSX artifact export (real workbook).
- [x] Item 1.4: Carbon report PDF artifact export (real PDF file).
- [x] Item 1.5: Report catalog format labels match actual generated artifacts.
- [x] Item 1.6: Add regression tests proving format implementation parity.
- [x] Item 2: BRSR strategy decision (ship MVP vs remove promise) and implementation.
- [x] Item 3: Add traceability metadata (factor source, period, org, timestamp, version).
- Exit criteria: passed.

## Phase 3: Data Integrity and Trust (Mar 1 to Mar 7)
- [x] Add strict validation for units, factors, period ranges, and facility ownership.
- [x] Add immutable audit trail for create/update/delete/report generation events.
- [x] Add reconciliation checks between dashboard totals and exported totals.
- [x] Add regression tests for validation and reconciliation invariants.
- Exit criteria: passed.

## Phase 4: Production Hardening and Go-Live (Mar 8 to Mar 14)
- [x] Add monitoring/alerts for error rate, auth failures, report failures, and latency.
- [x] Add CI release gates for unit/integration/E2E/security/artifact validation.
- [x] Define and test rollback + incident response runbook.
- [x] Run staged rollout + UAT with pilot users and capture sign-off.
- Exit criteria: passed.

# Pilot UAT Execution Report

- Date: 2026-02-12
- Environment: `http://localhost:3000`
- Session: `agent-browser` (`phase4uat`)

## Executed Scenarios
1. Auth OTP sign-in using Clerk email/password + OTP.
2. Facility CRUD: create `UAT Facility P4`, edit location, delete.
3. Activity CRUD: create `UAT activity P4`, edit quantity, delete.
4. Reporting exports:
   - Carbon JSON
   - Carbon PDF
   - Carbon XLSX
   - CBAM XML
5. Reconciliation validation from JSON payload metadata.
6. Guardrails:
   - Invalid future period blocked with user-facing error.
   - BRSR remains disabled (`Coming Soon`).
7. Auth sign-out from user menu.

## Evidence Highlights
- Exported blob MIME types captured:
  - `application/json`
  - `application/pdf`
  - `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
  - `application/xml`
- Reconciliation metadata from JSON:
  - `isConsistent: true`
  - `maxAbsDeltaKg: 0`
  - `summary.totalEmissionsKg === reconciliation.fromCalculations.grandKg`

## Result
- PASS for pilot UAT checklist scenarios.

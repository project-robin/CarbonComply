# Phase 5 Ticket: Market Match + Compliance Fit (MVP)

## Objective
Build an actionable module for Indian exporters that ranks EU buyer-market opportunities by combining:
1. Commercial fit (product/HS/demand/logistics).
2. Compliance fit (CBAM readiness + certification coverage).

## Scope (Implemented in this ticket)
1. Add a new dashboard module at `/market-match`.
2. Collect company profile inputs:
   - Product category
   - HS code
   - Annual export capacity
   - CBAM readiness
   - Certifications
   - Preferred port region
   - Target EU markets
3. Compute ranked opportunities via `POST /api/market-match`.
4. Return:
   - Ranked matches (score, confidence, fit breakdown)
   - Compliance actions
   - Risk flags
5. Add navigation entry in sidebar.

## Implementation Files
1. `app/(dashboard)/market-match/page.tsx`
2. `app/api/market-match/route.ts`
3. `lib/market-match-engine.mjs`
4. `lib/market-match-data.mjs`
5. `components/sidebar.tsx`
6. `tests/market-match-engine.test.mjs`
7. `tests/market-match-ui.test.mjs`

## Acceptance Criteria
1. User can submit a profile and receive ranked opportunities without page reload.
2. At least 5 opportunities are ranked with deterministic scoring.
3. Each opportunity includes compliance actions and risk flags.
4. UI is available from sidebar under `Market Match`.
5. Automated regression tests pass for engine behavior and UI wiring.

## Out of Scope (Next ticket)
1. Live ingestion from DGFT/EU datasets.
2. Verified importer identity enrichment (EORI/registry linking).
3. CRM export + outreach workflow.
4. Persistent saved profiles and team collaboration.


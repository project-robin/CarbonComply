# Phase 5.1 Strategy: Market Match Real-Data Upgrade

Date: 2026-02-12  
Owner: Product + QA

## 1. Problem we are solving

Indian exporters need a practical answer to three questions before EU outreach:

1. Which destination markets are currently strongest for my HS/product profile?
2. Which buyers/segments can accept my current compliance maturity?
3. What compliance gap must I close to reduce deal-risk under CBAM workflows?

## 2. What the feature should become

`Market Match + Compliance Fit` should move from static opportunities to data-backed opportunity ranking.

Expected output for each exporter profile:

1. Ranked destination-country and buyer-cluster opportunities.
2. Confidence based on data freshness and HS/category alignment.
3. Country-specific compliance action plan and risk flags.
4. Source provenance and timestamp for every ranking run.

## 3. Data-source reality (official channels)

### India-side

1. TradeStat (Department of Commerce): destination + commodity views for India trade flows.
2. India Trade Analytics portal: official policy-oriented trade data access.
3. APEDA exporter/member directories: sector-level participant discovery (agri/food-linked segments).

### EU-side

1. Eurostat Comext: EU import/export trade data by CN/partner.
2. CBAM guidance + regulation annexes: applicable product groups/CN coverage and reporting requirements.

### Constraint

Official public datasets are strong on trade flow metrics, but company-level importer naming is not consistently open across the EU at one central official API endpoint. The product should therefore:

1. Use buyer clusters from trade data as default.
2. Add named-buyer enrichment only where lawful/public registries are available per country.

## 4. Product design implications

1. Separate ranking logic from source ingestion.
2. Expose provenance to user (`generated_trade_dataset` vs fallback).
3. Block production launch if app is still on heuristic seed mode.
4. Keep CBAM-fit actions coupled to ranked outputs.

## 5. Ticket sequence

### P0 (must ship)

1. Data provenance in API and UI.
2. Generated-dataset loader with staleness gate and fallback behavior.
3. Ingestion script and normalized input contract.

### P1 (next)

1. Automated pull jobs for India + Eurostat feeds.
2. Country/product-specific opportunity generation rules.
3. Importer enrichment adapter layer (country-by-country compliance checks).
4. Confidence scoring tied to data recency and coverage.

## 6. QA gates for launch

1. Every ranked response includes `dataProvenance`.
2. No `heuristic_seed` mode allowed in production runtime.
3. Stale generated datasets auto-fallback and raise warning.
4. Ranking changes when product/HS/targets change on fresh data snapshots.

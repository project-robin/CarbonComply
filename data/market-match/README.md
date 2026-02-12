# Market Match Data Pipeline

This module supports two data modes:

1. `generated_trade_dataset` (preferred for production)
2. `heuristic_seed` (fallback if generated dataset is missing/stale/invalid)

## Files

1. `raw/normalized-trade-flows.sample.json`
2. `opportunities.generated.json` (generated artifact, created by script)

## Build a generated dataset

```bash
node scripts/market-match/build-opportunities-dataset.mjs \
  --input data/market-match/raw/normalized-trade-flows.sample.json \
  --output data/market-match/opportunities.generated.json
```

## Input schema (`normalized-trade-flows`)

```json
{
  "asOf": "2026-01-31",
  "sources": [
    { "name": "Source Name", "url": "https://example.com", "lastRefreshedAt": "2026-02-12" }
  ],
  "rows": [
    {
      "country": "Germany",
      "productCategory": "steel",
      "hsCode": "7208",
      "annualDemandTonnes": 280000,
      "cbamExposure": "high",
      "buyerCluster": "Industrial Flat Steel Processors",
      "buyerType": "Tier-1 Components",
      "marginBand": "6-9%",
      "preferredCertifications": ["ISO14064", "LCA"],
      "preferredIndianPorts": ["west"]
    }
  ]
}
```

## Recommended source workflow

1. India-side trade extraction:
   1. Pull destination-country + HS flows from TradeStat (Department of Commerce).
   2. Optionally supplement sector directories from APEDA/Export Promotion Councils.
2. EU-side demand extraction:
   1. Pull CN8/EU-country imports from Eurostat Comext.
   2. Overlay CBAM sector constraints from EU CBAM guidance and implementing regulation annexes.
3. Normalize both feeds into `normalized-trade-flows`.
4. Generate `opportunities.generated.json`.

## Production note

Do not launch with `heuristic_seed` mode. The API now returns `dataProvenance` so clients can enforce this gate.

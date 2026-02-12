import test from "node:test";
import assert from "node:assert/strict";
import {
  findMarketMatches,
  findMarketMatchesWithMetadata,
  normalizeMarketProfile,
  scoreMarketOpportunity,
} from "../lib/market-match-engine.mjs";
import { MARKET_OPPORTUNITIES } from "../lib/market-match-data.mjs";

test("normalizeMarketProfile applies safe defaults", () => {
  const normalized = normalizeMarketProfile({});
  assert.equal(normalized.productCategory, "");
  assert.equal(normalized.cbamReadiness, "low");
  assert.equal(normalized.annualExportTonnes, 0);
  assert.deepEqual(normalized.certifications, []);
});

test("scoreMarketOpportunity rewards direct product + HS alignment", () => {
  const opportunity = MARKET_OPPORTUNITIES.find((item) => item.id === "de-steel-flat-001");
  assert.ok(opportunity);

  const aligned = scoreMarketOpportunity(opportunity, {
    productCategory: "steel",
    hsCode: "720812",
    annualExportTonnes: 180000,
    cbamReadiness: "high",
    certifications: ["ISO14064", "LCA"],
    preferredPort: "west",
  });

  const misaligned = scoreMarketOpportunity(opportunity, {
    productCategory: "ceramics",
    hsCode: "690810",
    annualExportTonnes: 180000,
    cbamReadiness: "low",
    certifications: [],
    preferredPort: "east",
  });

  assert.ok(aligned.score > misaligned.score);
  assert.ok(aligned.score <= 100 && aligned.score >= 0);
});

test("findMarketMatches filters by target markets and sorts descending", () => {
  const matches = findMarketMatches(
    {
      productCategory: "steel",
      hsCode: "721700",
      annualExportTonnes: 90000,
      cbamReadiness: "medium",
      certifications: ["ISO14064"],
      preferredPort: "west",
      targetMarkets: ["Poland", "Germany"],
    },
    { limit: 6 }
  );

  assert.ok(matches.length >= 1);
  assert.ok(matches.every((item) => ["Poland", "Germany"].includes(item.country)));

  for (let index = 1; index < matches.length; index += 1) {
    assert.ok(matches[index - 1].score >= matches[index].score);
  }
});

test("findMarketMatchesWithMetadata returns provenance payload", () => {
  const { matches, provenance } = findMarketMatchesWithMetadata(
    {
      productCategory: "steel",
      hsCode: "720812",
      annualExportTonnes: 120000,
      cbamReadiness: "medium",
      certifications: ["ISO14064"],
      preferredPort: "west",
    },
    {
      marketOpportunities: MARKET_OPPORTUNITIES.slice(0, 2),
      limit: 2,
    }
  );

  assert.equal(provenance.mode, "in_memory_override");
  assert.equal(matches.length, 2);
});

test("high exposure with low readiness adds compliance-risk actioning", () => {
  const highExposure = MARKET_OPPORTUNITIES.find((item) => item.cbamExposure === "high");
  assert.ok(highExposure);

  const scored = scoreMarketOpportunity(highExposure, {
    productCategory: highExposure.productCategory,
    hsCode: highExposure.hsPrefixes[0],
    annualExportTonnes: 75000,
    cbamReadiness: "low",
    certifications: [],
    preferredPort: "east",
  });

  assert.ok(scored.complianceActions.some((action) => action.toLowerCase().includes("cbam readiness sprint")));
  assert.ok(scored.riskFlags.length >= 1);
});

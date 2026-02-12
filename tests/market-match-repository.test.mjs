import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getMarketOpportunityDataset } from "../lib/market-match-repository.mjs";

function withTempDir(run) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "market-match-repo-"));
  try {
    run(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("repository falls back to heuristic seed when generated dataset is missing", () => {
  const dataset = getMarketOpportunityDataset({
    datasetPath: path.join(process.cwd(), "data", "market-match", "not-found.generated.json"),
  });

  assert.equal(dataset.provenance.mode, "heuristic_seed");
  assert.equal(dataset.provenance.reason, "generated_dataset_missing");
  assert.ok(Array.isArray(dataset.opportunities));
  assert.ok(dataset.opportunities.length > 0);
});

test("repository loads generated dataset when file is fresh and valid", () => {
  withTempDir((dir) => {
    const datasetPath = path.join(dir, "opportunities.generated.json");
    const payload = {
      generatedAt: "2026-02-10T00:00:00.000Z",
      asOf: "2026-02-09T00:00:00.000Z",
      sources: [{ name: "TradeStat India" }, { name: "Eurostat Comext" }],
      opportunities: [
        {
          id: "de-steel-001",
          country: "Germany",
          buyerCluster: "Industrial Flat Steel Processors",
          productCategory: "steel",
          hsPrefixes: ["7208"],
          annualDemandTonnes: 100000,
          cbamExposure: "high",
          preferredCertifications: ["ISO14064"],
          preferredIndianPorts: ["west"],
          buyerType: "Tier-1 Components",
          marginBand: "6-9%",
        },
      ],
    };
    fs.writeFileSync(datasetPath, JSON.stringify(payload), "utf8");

    const dataset = getMarketOpportunityDataset({
      datasetPath,
      now: new Date("2026-02-12T00:00:00.000Z"),
      maxDataAgeDays: 120,
    });

    assert.equal(dataset.provenance.mode, "generated_trade_dataset");
    assert.equal(dataset.provenance.stale, false);
    assert.equal(dataset.provenance.sourceCount, 2);
    assert.equal(dataset.opportunities.length, 1);
  });
});

test("repository falls back when generated dataset is stale", () => {
  withTempDir((dir) => {
    const datasetPath = path.join(dir, "opportunities.generated.json");
    const payload = {
      generatedAt: "2024-01-10T00:00:00.000Z",
      asOf: "2024-01-01T00:00:00.000Z",
      sources: [{ name: "Old Snapshot" }],
      opportunities: [
        {
          id: "de-steel-001",
          country: "Germany",
          buyerCluster: "Industrial Flat Steel Processors",
          productCategory: "steel",
          hsPrefixes: ["7208"],
          annualDemandTonnes: 100000,
          cbamExposure: "high",
          preferredCertifications: ["ISO14064"],
          preferredIndianPorts: ["west"],
          buyerType: "Tier-1 Components",
          marginBand: "6-9%",
        },
      ],
    };
    fs.writeFileSync(datasetPath, JSON.stringify(payload), "utf8");

    const dataset = getMarketOpportunityDataset({
      datasetPath,
      now: new Date("2026-02-12T00:00:00.000Z"),
      maxDataAgeDays: 120,
    });

    assert.equal(dataset.provenance.mode, "heuristic_seed");
    assert.equal(dataset.provenance.reason, "generated_dataset_stale");
  });
});

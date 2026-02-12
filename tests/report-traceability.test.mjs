import test from "node:test";
import assert from "node:assert/strict";
import {
  REPORT_ARTIFACT_VERSION,
  REPORT_SCHEMA_VERSION,
  buildTraceabilityMetadata,
  extractFactorSources,
} from "../lib/report-traceability.mjs";

test("extractFactorSources returns sorted unique non-empty factor sources", () => {
  const sources = extractFactorSources([
    { emissionFactorSource: "IPCC 2006" },
    { emissionFactorSource: "CEA v21.0" },
    { emissionFactorSource: "IPCC 2006" },
    { emissionFactorSource: "" },
    {},
  ]);

  assert.deepEqual(sources, ["CEA v21.0", "IPCC 2006"]);
});

test("buildTraceabilityMetadata includes required parity fields", () => {
  const metadata = buildTraceabilityMetadata({
    reportId: "rpt_123",
    reportType: "carbon-footprint",
    artifactFormat: "pdf",
    period: "2026-02",
    orgId: "org_001",
    orgName: "Acme Industries",
    activities: [{ emissionFactorSource: "IPCC 2006" }],
    generatedAt: "2026-02-11T10:00:00.000Z",
  });

  assert.equal(metadata.schemaVersion, REPORT_SCHEMA_VERSION);
  assert.equal(metadata.artifactVersion, REPORT_ARTIFACT_VERSION);
  assert.equal(metadata.organization.name, "Acme Industries");
  assert.equal(metadata.organization.id, "org_001");
  assert.equal(metadata.factorSources[0], "IPCC 2006");
});

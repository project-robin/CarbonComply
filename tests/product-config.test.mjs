import test from "node:test";
import assert from "node:assert/strict";
import {
  LANDING_PRICING_FEATURES,
  REPORT_DEFINITIONS,
  getReportAvailability,
  getSidebarPlanSummary,
} from "../lib/product-config.mjs";

test("CBAM report is gated for free plan and enabled for exporter plan", () => {
  const cbam = REPORT_DEFINITIONS.find((report) => report.id === "cbam");
  assert.ok(cbam);

  const freeAvailability = getReportAvailability(cbam, "free");
  assert.equal(freeAvailability.enabled, false);
  assert.equal(freeAvailability.reason, "plan-upgrade");

  const exporterAvailability = getReportAvailability(cbam, "exporter");
  assert.equal(exporterAvailability.enabled, true);
});

test("BRSR report is marked as coming soon for all plans", () => {
  const brsr = REPORT_DEFINITIONS.find((report) => report.id === "brsr");
  assert.ok(brsr);
  assert.equal(brsr.minimumPlan, "free");
  assert.equal(brsr.name.includes("Roadmap"), true);

  const enterpriseAvailability = getReportAvailability(brsr, "enterprise");
  assert.equal(enterpriseAvailability.enabled, false);
  assert.equal(enterpriseAvailability.reason, "coming-soon");
});

test("carbon footprint report advertises JSON/PDF/XLSX exports", () => {
  const carbonFootprint = REPORT_DEFINITIONS.find((report) => report.id === "carbon-footprint");
  assert.ok(carbonFootprint);
  assert.equal(carbonFootprint.format.includes("JSON"), true);
  assert.equal(carbonFootprint.format.includes("PDF"), true);
  assert.equal(carbonFootprint.format.includes("XLSX"), true);
  assert.deepEqual(carbonFootprint.supportedFormats, ["json", "pdf", "xlsx"]);
});

test("landing pricing features avoid unimplemented promises", () => {
  const exporterFeatures = LANDING_PRICING_FEATURES.exporter.join(" | ");
  assert.equal(exporterFeatures.includes("BRSR Section B reports"), false);
  assert.equal(exporterFeatures.includes("Excel export with formulas"), false);
});

test("sidebar plan summary reflects org plan and limits", () => {
  const freeSummary = getSidebarPlanSummary({ plan: "free", maxFacilities: 1 });
  assert.equal(freeSummary.label, "Free");
  assert.equal(freeSummary.detail, "1 facility • Core features");

  const exporterSummary = getSidebarPlanSummary({ plan: "exporter", maxFacilities: 5 });
  assert.equal(exporterSummary.label, "Exporter");
  assert.equal(exporterSummary.detail, "5 facilities • Advanced features");
});

import test from "node:test";
import assert from "node:assert/strict";
import { getTotalEmissionsKg, resolveReportingPeriod } from "../lib/report-utils.mjs";

test("resolveReportingPeriod prefers first activity period when available", () => {
  const period = resolveReportingPeriod([{ period: "2026-02" }], "2026-04");
  assert.equal(period, "2026-02");
});

test("resolveReportingPeriod falls back to requested period when activities are empty", () => {
  const period = resolveReportingPeriod([], "2026-04");
  assert.equal(period, "2026-04");
});

test("resolveReportingPeriod falls back when activity period is missing", () => {
  const period = resolveReportingPeriod([{ subType: "diesel" }], "2026-04");
  assert.equal(period, "2026-04");
});

test("getTotalEmissionsKg returns null while calculations are loading", () => {
  assert.equal(getTotalEmissionsKg(undefined), null);
});

test("getTotalEmissionsKg returns zero when no calculations exist", () => {
  assert.equal(getTotalEmissionsKg(null), 0);
});

test("getTotalEmissionsKg returns calculation grand total when present", () => {
  assert.equal(getTotalEmissionsKg({ grandTotal: 28741.14 }), 28741.14);
});

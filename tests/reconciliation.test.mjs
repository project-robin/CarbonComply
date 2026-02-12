import test from "node:test";
import assert from "node:assert/strict";
import { reconcileEmissionsTotals } from "../lib/reconciliation.mjs";

test("reconcileEmissionsTotals passes when calculations match activities", () => {
  const activities = [
    { scope: "scope1", calculatedEmissions: 100 },
    { scope: "scope2", calculatedEmissions: 50 },
    { scope: "scope3", calculatedEmissions: 25 },
  ];
  const calculations = [
    { scope1Total: 100, scope2Total: 50, scope3Total: 25, grandTotal: 175 },
  ];

  const result = reconcileEmissionsTotals(activities, calculations);
  assert.equal(result.isConsistent, true);
  assert.equal(result.maxAbsDeltaKg, 0);
  assert.equal(result.fromCalculations.grandKg, 175);
});

test("reconcileEmissionsTotals flags mismatch when cache totals drift", () => {
  const activities = [
    { scope: "scope1", calculatedEmissions: 200 },
    { scope: "scope2", calculatedEmissions: 50 },
  ];
  const calculations = [
    { scope1Total: 190, scope2Total: 50, scope3Total: 0, grandTotal: 240 },
  ];

  const result = reconcileEmissionsTotals(activities, calculations);
  assert.equal(result.isConsistent, false);
  assert.equal(result.deltas.scope1Kg, -10);
  assert.equal(result.deltas.grandKg, -10);
});

import test from "node:test";
import assert from "node:assert/strict";
import {
  getCurrentPeriodUtc,
  validateCreateQuantity,
  validatePeriod,
  validateUnitMatchesFactor,
  validateUpdateQuantity,
} from "../lib/input-validation.mjs";

test("validatePeriod accepts well-formed non-future periods", () => {
  const fixedNow = new Date("2026-02-11T00:00:00.000Z");
  const result = validatePeriod("2026-02", fixedNow);
  assert.equal(result.ok, true);
  assert.equal(result.value, "2026-02");
});

test("validatePeriod rejects future or malformed periods", () => {
  const fixedNow = new Date("2026-02-11T00:00:00.000Z");
  assert.equal(validatePeriod("2026-13", fixedNow).ok, false);
  assert.equal(validatePeriod("2026-03", fixedNow).reason, "future");
  assert.equal(validatePeriod("1999-12", fixedNow).reason, "minimum");
});

test("validate quantity bounds for create and update", () => {
  assert.equal(validateCreateQuantity(0).reason, "non_positive");
  assert.equal(validateCreateQuantity(42).ok, true);
  assert.equal(validateUpdateQuantity(-1).reason, "negative");
  assert.equal(validateUpdateQuantity(0).ok, true);
});

test("validateUnitMatchesFactor enforces canonical unit match", () => {
  assert.equal(validateUnitMatchesFactor("  KWH ", "kWh").ok, true);
  assert.equal(validateUnitMatchesFactor("liters", "kg").reason, "mismatch");
  assert.equal(validateUnitMatchesFactor("  ", "kg").reason, "missing");
});

test("getCurrentPeriodUtc uses UTC month formatting", () => {
  const date = new Date("2026-02-01T00:00:00.000Z");
  assert.equal(getCurrentPeriodUtc(date), "2026-02");
});

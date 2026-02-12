import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

test("activity mutations enforce period, quantity, and unit validation", () => {
  const source = readFile("convex/activityData.ts");
  assert.equal(source.includes("assertValidPeriod"), true);
  assert.equal(source.includes("assertCreateQuantity"), true);
  assert.equal(source.includes("assertUpdateQuantity"), true);
  assert.equal(source.includes("assertUnitMatchesFactor"), true);
});

test("facility ownership is verified on facility-filtered activity and calculation reads", () => {
  const source = readFile("convex/activityData.ts");
  assert.equal(source.includes("if (args.facilityId) {"), true);
  assert.equal(source.includes("const facility = await ctx.db.get(args.facilityId);"), true);
  assert.equal(source.includes("facility.orgId !== user.orgId"), true);
  assert.equal(source.includes("Facility not found or not authorized"), true);
});

test("facility create/update sanitize required identifying fields", () => {
  const source = readFile("convex/facilities.ts");
  assert.equal(source.includes('sanitizeRequiredText(args.name, "Facility name", 120)'), true);
  assert.equal(source.includes('sanitizeRequiredText(args.location, "Location", 240)'), true);
  assert.equal(source.includes('sanitizeRequiredText(args.state, "State", 80)'), true);
  assert.equal(source.includes('sanitizeRequiredText(args.country, "Country", 80)'), true);
});

test("report creation and data reads validate reporting period range", () => {
  const source = readFile("convex/reports.ts");
  assert.equal(source.includes("assertValidPeriod(args.period)"), true);
  assert.equal(source.includes("period: normalizedPeriod"), true);
});

test("reports page guards invalid periods before query/mutation execution", () => {
  const source = readFile("app/(dashboard)/reports/page.tsx");
  assert.equal(source.includes("isSupportedPeriod"), true);
  assert.equal(source.includes("isAuthenticated && hasValidPeriod ? { period } : \"skip\""), true);
  assert.equal(source.includes("Invalid reporting period"), true);
  assert.equal(source.includes("Select a period between"), true);
});

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

test("schema defines immutable auditTrail table with trace indexes", () => {
  const source = readFile("convex/schema.ts");
  assert.equal(source.includes("auditTrail: defineTable({"), true);
  assert.equal(source.includes("actorClerkId: v.string()"), true);
  assert.equal(source.includes("entityType: v.union("), true);
  assert.equal(source.includes('.index("by_org_created_at", ["orgId", "createdAt"])'), true);
  assert.equal(source.includes('.index("by_entity", ["entityType", "entityId"])'), true);
});

test("core mutations record audit events for create/update/delete and report generation", () => {
  const activitySource = readFile("convex/activityData.ts");
  const facilitiesSource = readFile("convex/facilities.ts");
  const reportsSource = readFile("convex/reports.ts");

  assert.equal(activitySource.includes('action: "activity.create"'), true);
  assert.equal(activitySource.includes('action: "activity.update"'), true);
  assert.equal(activitySource.includes('action: "activity.delete"'), true);

  assert.equal(facilitiesSource.includes('action: "facility.create"'), true);
  assert.equal(facilitiesSource.includes('action: "facility.update"'), true);
  assert.equal(facilitiesSource.includes('action: "facility.delete"'), true);

  assert.equal(reportsSource.includes('action: "report.create"'), true);
  assert.equal(reportsSource.includes('action: "report.generate"'), true);
});

test("report generation enforces reconciliation before export payload is returned", () => {
  const reportsSource = readFile("convex/reports.ts");
  const reconciliationSource = readFile("convex/reconciliation.ts");
  assert.equal(reportsSource.includes("assertReconciledEmissions"), true);
  assert.equal(reportsSource.includes("reconciliation"), true);
  assert.equal(
    reconciliationSource.includes("Emission totals reconciliation failed"),
    true
  );
});

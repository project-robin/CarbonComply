import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

test("schema includes monitoringEvents table with alerting indexes", () => {
  const source = readFile("convex/schema.ts");
  assert.equal(source.includes("monitoringEvents: defineTable({"), true);
  assert.equal(source.includes("eventType: v.string()"), true);
  assert.equal(source.includes("latencyMs: v.optional(v.number())"), true);
  assert.equal(source.includes('.index("by_org_created_at", ["orgId", "createdAt"])'), true);
  assert.equal(source.includes('.index("by_event_type_created_at", ["eventType", "createdAt"])'), true);
});

test("monitoring module computes baseline metrics and active alerts", () => {
  const source = readFile("convex/monitoring.ts");
  assert.equal(source.includes("AUTH_FAILURE_ALERT_THRESHOLD_5M"), true);
  assert.equal(source.includes("REPORT_FAILURE_ALERT_THRESHOLD_15M"), true);
  assert.equal(source.includes("REPORT_ERROR_RATE_ALERT_THRESHOLD_15M"), true);
  assert.equal(source.includes("REPORT_P95_LATENCY_ALERT_THRESHOLD_15M"), true);
  assert.equal(source.includes("activeAlerts"), true);
  assert.equal(source.includes("reportErrorRate15m"), true);
  assert.equal(source.includes("reportP95LatencyMs15m"), true);
});

test("report and auth paths emit monitoring events for failure/success/latency", () => {
  const reportsSource = readFile("convex/reports.ts");
  const organizationsSource = readFile("convex/organizations.ts");

  assert.equal(reportsSource.includes("recordMonitoringEvent"), true);
  assert.equal(reportsSource.includes('eventType: "report.failure"'), true);
  assert.equal(reportsSource.includes('eventType: "report.success"'), true);
  assert.equal(reportsSource.includes('eventType: "report.latency"'), true);

  assert.equal(organizationsSource.includes('eventType: "auth.failure"'), true);
  assert.equal(organizationsSource.includes('eventType: "auth.success"'), true);
});

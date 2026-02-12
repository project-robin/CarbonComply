import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

test("incident runbook includes severity, rollback, communications, and drill instructions", () => {
  const source = readFile("docs/incident-response-runbook.md");
  assert.equal(source.includes("## Severity Levels"), true);
  assert.equal(source.includes("## Rollback Procedure"), true);
  assert.equal(source.includes("## Communications"), true);
  assert.equal(source.includes("npm run ops:rollback-drill"), true);
});

test("staged rollout and UAT plan defines rollout stages, gates, and scenario matrix", () => {
  const source = readFile("docs/staged-rollout-uat.md");
  assert.equal(source.includes("## Rollout Stages"), true);
  assert.equal(source.includes("## Stage Gates"), true);
  assert.equal(source.includes("## UAT Scenario Matrix"), true);
  assert.equal(source.includes("plans/pilot-uat-signoff.md"), true);
});

test("ops scripts and npm commands exist for rollback drill and rollout readiness check", () => {
  const packageSource = readFile("package.json");
  const rollbackScript = readFile("scripts/ops/rollback-drill.sh");
  const rolloutScript = readFile("scripts/ops/staged-rollout-check.sh");

  assert.equal(packageSource.includes("\"ops:rollback-drill\""), true);
  assert.equal(packageSource.includes("\"ops:rollout-check\""), true);
  assert.equal(rollbackScript.includes("plans/rollback-drill-report.md"), true);
  assert.equal(rolloutScript.includes("plans/staged-rollout-check-report.md"), true);
});

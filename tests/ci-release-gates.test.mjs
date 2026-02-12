import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

test("release gate workflow includes quality/build/e2e/security jobs", () => {
  const source = readFile(".github/workflows/release-gates.yml");
  assert.equal(source.includes("name: Release Gates"), true);
  assert.equal(source.includes("quality:"), true);
  assert.equal(source.includes("build_and_artifacts:"), true);
  assert.equal(source.includes("e2e_smoke:"), true);
  assert.equal(source.includes("security:"), true);
});

test("release gate workflow runs lint/typecheck/test/build/artifact/e2e/security commands", () => {
  const source = readFile(".github/workflows/release-gates.yml");
  assert.equal(source.includes("npm run lint"), true);
  assert.equal(source.includes("npm run typecheck"), true);
  assert.equal(source.includes("npm run test"), true);
  assert.equal(source.includes("npm run build"), true);
  assert.equal(source.includes("npm run test:artifacts"), true);
  assert.equal(source.includes("npm run test:e2e:smoke"), true);
  assert.equal(source.includes("npm run security:audit"), true);
});

test("smoke script validates core routes and rejects 500 on protected screens", () => {
  const source = readFile("scripts/ci/e2e-smoke.sh");
  assert.equal(source.includes('curl -sSf "${BASE_URL}/"'), true);
  assert.equal(source.includes('curl -sSf "${BASE_URL}/privacy"'), true);
  assert.equal(source.includes('curl -sSf "${BASE_URL}/terms"'), true);
  assert.equal(source.includes('dashboard_status="$(curl -sS -o /dev/null -w "%{http_code}" "${BASE_URL}/dashboard")"'), true);
  assert.equal(source.includes('reports_status="$(curl -sS -o /dev/null -w "%{http_code}" "${BASE_URL}/reports")"'), true);
});

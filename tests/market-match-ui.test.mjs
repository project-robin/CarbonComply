import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

test("sidebar includes Market Match navigation entry", () => {
  const source = readFile("components/sidebar.tsx");
  assert.equal(source.includes('name: "Market Match"'), true);
  assert.equal(source.includes('href: "/market-match"'), true);
});

test("market match page contains core workflow hooks", () => {
  const source = readFile("app/(dashboard)/market-match/page.tsx");
  assert.equal(source.includes("Market Match + Compliance Fit"), true);
  assert.equal(source.includes('fetch("/api/market-match"'), true);
  assert.equal(source.includes("Ranked Opportunity Queue"), true);
  assert.equal(source.includes("Compliance actions"), true);
  assert.equal(source.includes("dataProvenance"), true);
  assert.equal(source.includes("Data provenance"), true);
});

test("phase 5 scoped ticket is documented", () => {
  const source = readFile("plans/phase5-market-match-ticket.md");
  assert.equal(source.includes("Phase 5 Ticket: Market Match + Compliance Fit (MVP)"), true);
  assert.equal(source.includes("Acceptance Criteria"), true);
});

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

test("carbon export mutation supports json/pdf/xlsx and file extension mapping", () => {
  const source = readFile("convex/reports.ts");
  assert.equal(
    source.includes('format: v.optional(v.union(v.literal("json"), v.literal("pdf"), v.literal("xlsx")))'),
    true
  );
  assert.equal(source.includes("const fileExtensionByFormat = {"), true);
  assert.equal(source.includes("json: \"json\""), true);
  assert.equal(source.includes("pdf: \"pdf\""), true);
  assert.equal(source.includes("xlsx: \"xlsx\""), true);
  assert.equal(source.includes("buildTraceabilityMetadata"), true);
  assert.equal(source.includes("schemaVersion"), true);
  assert.equal(source.includes("factorSources"), true);
});

test("reports page includes real JSON/PDF/XLSX download implementation hooks", () => {
  const source = readFile("app/(dashboard)/reports/page.tsx");
  assert.equal(source.includes('import * as XLSX from "xlsx"'), true);
  assert.equal(source.includes("createSimplePdfBlob"), true);
  assert.equal(source.includes("handleDownloadPDF"), true);
  assert.equal(source.includes("handleDownloadXLSX"), true);
  assert.equal(source.includes("format.toUpperCase()"), true);
  assert.equal(source.includes("Schema Version"), true);
  assert.equal(source.includes("Factor Sources"), true);
});

test("BRSR creation is hard-blocked while feature is roadmap-only", () => {
  const source = readFile("convex/reports.ts");
  assert.equal(
    source.includes('throw new Error("BRSR Section B is on the roadmap and not available yet.")'),
    true
  );
});

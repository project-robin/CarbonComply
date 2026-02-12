#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DEFAULT_INPUT = path.join(ROOT, "data", "market-match", "raw", "normalized-trade-flows.sample.json");
const DEFAULT_OUTPUT = path.join(ROOT, "data", "market-match", "opportunities.generated.json");

function parseArgs(argv) {
  const parsed = {
    input: DEFAULT_INPUT,
    output: DEFAULT_OUTPUT,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--input" && argv[index + 1]) {
      parsed.input = path.resolve(ROOT, argv[index + 1]);
      index += 1;
      continue;
    }
    if (token === "--output" && argv[index + 1]) {
      parsed.output = path.resolve(ROOT, argv[index + 1]);
      index += 1;
      continue;
    }
  }

  return parsed;
}

function normalizeText(value) {
  return String(value || "").trim();
}

function normalizeList(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => normalizeText(item)).filter((item) => item.length > 0);
}

function slugify(value) {
  return normalizeText(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function readInputDataset(inputPath) {
  const source = fs.readFileSync(inputPath, "utf8");
  const parsed = JSON.parse(source);

  if (!Array.isArray(parsed?.rows) || parsed.rows.length === 0) {
    throw new Error("Input dataset must include a non-empty rows array.");
  }

  return parsed;
}

function summarizeRows(rows) {
  const grouped = new Map();

  for (const row of rows) {
    const country = normalizeText(row.country);
    const productCategory = normalizeText(row.productCategory).toLowerCase();
    const buyerCluster = normalizeText(row.buyerCluster);
    const buyerType = normalizeText(row.buyerType);
    const marginBand = normalizeText(row.marginBand);
    const cbamExposure = normalizeText(row.cbamExposure).toLowerCase();
    const annualDemandTonnes = Number(row.annualDemandTonnes);

    if (
      !country ||
      !productCategory ||
      !buyerCluster ||
      !buyerType ||
      !marginBand ||
      !["high", "medium", "low"].includes(cbamExposure) ||
      !Number.isFinite(annualDemandTonnes) ||
      annualDemandTonnes <= 0
    ) {
      continue;
    }

    const key = `${country}::${productCategory}::${buyerCluster}`;
    const existing = grouped.get(key) || {
      country,
      productCategory,
      buyerCluster,
      buyerType,
      marginBand,
      annualDemandTonnes: 0,
      cbamExposure,
      hsPrefixes: new Set(),
      preferredCertifications: new Set(),
      preferredIndianPorts: new Set(),
    };

    existing.annualDemandTonnes += annualDemandTonnes;

    const exposureRank = { high: 3, medium: 2, low: 1 };
    if (exposureRank[cbamExposure] > exposureRank[existing.cbamExposure]) {
      existing.cbamExposure = cbamExposure;
    }

    const normalizedHs = normalizeText(row.hsCode).replace(/\s+/g, "");
    if (normalizedHs.length >= 4) {
      existing.hsPrefixes.add(normalizedHs.slice(0, 4));
    }

    for (const certification of normalizeList(row.preferredCertifications)) {
      existing.preferredCertifications.add(certification);
    }
    for (const port of normalizeList(row.preferredIndianPorts).map((entry) => entry.toLowerCase())) {
      existing.preferredIndianPorts.add(port);
    }

    grouped.set(key, existing);
  }

  return Array.from(grouped.values()).map((item) => ({
    id: `${slugify(item.country)}-${slugify(item.productCategory)}-${slugify(item.buyerCluster)}`,
    country: item.country,
    buyerCluster: item.buyerCluster,
    productCategory: item.productCategory,
    hsPrefixes: Array.from(item.hsPrefixes),
    annualDemandTonnes: Math.round(item.annualDemandTonnes),
    cbamExposure: item.cbamExposure,
    preferredCertifications: Array.from(item.preferredCertifications),
    preferredIndianPorts: Array.from(item.preferredIndianPorts),
    buyerType: item.buyerType,
    marginBand: item.marginBand,
  }));
}

function writeOutputDataset(outputPath, payload) {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const input = readInputDataset(options.input);
  const opportunities = summarizeRows(input.rows);

  if (opportunities.length === 0) {
    throw new Error("No valid rows found. Check normalized-trade-flows input content.");
  }

  const outputPayload = {
    generatedAt: new Date().toISOString(),
    asOf: normalizeText(input.asOf) || null,
    sources: Array.isArray(input.sources) ? input.sources : [],
    opportunities,
  };

  writeOutputDataset(options.output, outputPayload);
  process.stdout.write(
    `Generated ${opportunities.length} market opportunities at ${path.relative(ROOT, options.output)}\n`
  );
}

main();

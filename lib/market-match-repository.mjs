import fs from "node:fs";
import path from "node:path";
import { MARKET_OPPORTUNITIES } from "./market-match-data.mjs";

const GENERATED_DATASET_PATH = path.join(
  process.cwd(),
  "data",
  "market-match",
  "opportunities.generated.json"
);

const DEFAULT_MAX_DATA_AGE_DAYS = 120;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function asIsoDate(value) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function normalizeText(value) {
  return String(value || "").trim();
}

function normalizeList(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => normalizeText(item))
    .filter((item) => item.length > 0);
}

function isValidOpportunity(opportunity) {
  if (!opportunity || typeof opportunity !== "object") return false;

  const requiredTextFields = ["id", "country", "buyerCluster", "productCategory", "buyerType", "marginBand"];
  if (!requiredTextFields.every((field) => normalizeText(opportunity[field]).length > 0)) {
    return false;
  }

  if (!Array.isArray(opportunity.hsPrefixes) || opportunity.hsPrefixes.length === 0) {
    return false;
  }

  if (!Array.isArray(opportunity.preferredCertifications)) return false;
  if (!Array.isArray(opportunity.preferredIndianPorts) || opportunity.preferredIndianPorts.length === 0) {
    return false;
  }

  if (!["high", "medium", "low"].includes(opportunity.cbamExposure)) return false;

  const annualDemandTonnes = Number(opportunity.annualDemandTonnes);
  if (!Number.isFinite(annualDemandTonnes) || annualDemandTonnes <= 0) return false;

  return true;
}

function normalizeOpportunity(opportunity) {
  return {
    id: normalizeText(opportunity.id),
    country: normalizeText(opportunity.country),
    buyerCluster: normalizeText(opportunity.buyerCluster),
    productCategory: normalizeText(opportunity.productCategory).toLowerCase(),
    hsPrefixes: normalizeList(opportunity.hsPrefixes),
    annualDemandTonnes: clamp(Math.round(Number(opportunity.annualDemandTonnes)), 1, Number.MAX_SAFE_INTEGER),
    cbamExposure: normalizeText(opportunity.cbamExposure).toLowerCase(),
    preferredCertifications: normalizeList(opportunity.preferredCertifications),
    preferredIndianPorts: normalizeList(opportunity.preferredIndianPorts).map((port) => port.toLowerCase()),
    buyerType: normalizeText(opportunity.buyerType),
    marginBand: normalizeText(opportunity.marginBand),
  };
}

function getFallbackDataset(reason) {
  return {
    opportunities: MARKET_OPPORTUNITIES,
    provenance: {
      mode: "heuristic_seed",
      stale: false,
      reason,
      asOf: null,
      generatedAt: null,
      sourceCount: 0,
      sourceNames: [],
      datasetPath: GENERATED_DATASET_PATH,
    },
  };
}

function readGeneratedDataset(datasetPath) {
  const source = fs.readFileSync(datasetPath, "utf8");
  return JSON.parse(source);
}

function getAgeInDays(isoDate, now) {
  if (!isoDate) return Number.POSITIVE_INFINITY;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return Number.POSITIVE_INFINITY;
  const deltaMs = now.getTime() - parsed.getTime();
  return Math.max(0, deltaMs / (1000 * 60 * 60 * 24));
}

export function getMarketOpportunityDataset(options = {}) {
  const datasetPath = options.datasetPath || GENERATED_DATASET_PATH;
  const now = options.now instanceof Date ? options.now : new Date();
  const maxDataAgeDays = Number.isFinite(options.maxDataAgeDays)
    ? Math.max(1, Number(options.maxDataAgeDays))
    : DEFAULT_MAX_DATA_AGE_DAYS;

  if (!fs.existsSync(datasetPath)) {
    return getFallbackDataset("generated_dataset_missing");
  }

  try {
    const dataset = readGeneratedDataset(datasetPath);
    const opportunities = Array.isArray(dataset?.opportunities) ? dataset.opportunities : [];
    const validOpportunities = opportunities.filter(isValidOpportunity).map(normalizeOpportunity);

    if (validOpportunities.length === 0) {
      return getFallbackDataset("generated_dataset_empty_or_invalid");
    }

    const asOf = asIsoDate(dataset?.asOf || dataset?.generatedAt);
    const generatedAt = asIsoDate(dataset?.generatedAt);
    const ageDays = getAgeInDays(asOf || generatedAt, now);
    const stale = ageDays > maxDataAgeDays;
    const sourceNames = Array.isArray(dataset?.sources)
      ? dataset.sources
          .map((source) => normalizeText(source?.name))
          .filter((name) => name.length > 0)
      : [];

    if (stale) {
      return getFallbackDataset("generated_dataset_stale");
    }

    return {
      opportunities: validOpportunities,
      provenance: {
        mode: "generated_trade_dataset",
        stale: false,
        reason: null,
        asOf,
        generatedAt,
        sourceCount: sourceNames.length,
        sourceNames,
        datasetPath,
      },
    };
  } catch {
    return getFallbackDataset("generated_dataset_parse_error");
  }
}

export const INTERNALS_FOR_TESTS = {
  GENERATED_DATASET_PATH,
  DEFAULT_MAX_DATA_AGE_DAYS,
};

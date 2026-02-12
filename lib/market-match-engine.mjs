import { MARKET_OPPORTUNITIES } from "./market-match-data.mjs";
import { getMarketOpportunityDataset } from "./market-match-repository.mjs";

const READINESS_SCORE = {
  low: 40,
  medium: 70,
  high: 95,
};

const EXPOSURE_WEIGHT = {
  high: 20,
  medium: 12,
  low: 6,
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => String(item || "").trim())
    .filter((item) => item.length > 0);
}

export function normalizeMarketProfile(input) {
  const normalized = {
    companyName: String(input?.companyName || "").trim(),
    productCategory: normalizeText(input?.productCategory),
    hsCode: String(input?.hsCode || "").replace(/\s+/g, ""),
    annualExportTonnes: Number(input?.annualExportTonnes || 0),
    cbamReadiness: normalizeText(input?.cbamReadiness),
    certifications: normalizeList(input?.certifications),
    preferredPort: normalizeText(input?.preferredPort),
    targetMarkets: normalizeList(input?.targetMarkets),
  };

  if (!READINESS_SCORE[normalized.cbamReadiness]) {
    normalized.cbamReadiness = "low";
  }

  normalized.annualExportTonnes = Number.isFinite(normalized.annualExportTonnes)
    ? Math.max(0, normalized.annualExportTonnes)
    : 0;

  return normalized;
}

function getCapacityFitScore(capacity, demand) {
  if (!capacity || !demand) return 4;
  const ratio = Math.min(capacity, demand) / Math.max(capacity, demand);
  return clamp(Math.round(ratio * 20), 2, 20);
}

function getCertificationScore(profileCertifications, preferredCertifications) {
  if (!preferredCertifications.length) return 10;
  const normalizedProfile = new Set(profileCertifications.map(normalizeText));
  const matched = preferredCertifications.filter((item) => normalizedProfile.has(normalizeText(item)));
  return Math.round((matched.length / preferredCertifications.length) * 15);
}

function buildComplianceActions(opportunity, profile) {
  const actions = [];
  const readiness = READINESS_SCORE[profile.cbamReadiness];
  const missingCertifications = opportunity.preferredCertifications.filter(
    (certification) => !profile.certifications.some((item) => normalizeText(item) === normalizeText(certification))
  );

  actions.push("Map product BOM and monthly activity logs for shipment-level emissions attribution.");
  actions.push("Prepare importer-ready CBAM XML and JSON package with traceability metadata.");

  if (opportunity.cbamExposure === "high" && readiness < 80) {
    actions.push("Run a 4-week CBAM readiness sprint: factor source validation, evidence storage, and reviewer checklist.");
  }

  if (missingCertifications.length > 0) {
    actions.push(`Plan certification upgrades: ${missingCertifications.join(", ")}.`);
  }

  if (profile.annualExportTonnes < opportunity.annualDemandTonnes * 0.2) {
    actions.push("Position as phased supplier with pilot lot commitments before annual framework contracts.");
  }

  return actions;
}

function getRiskFlags(opportunity, profile, totalScore) {
  const flags = [];
  if (opportunity.cbamExposure === "high" && profile.cbamReadiness === "low") {
    flags.push("High CBAM exposure with low readiness may delay onboarding.");
  }
  if (totalScore < 60) {
    flags.push("Overall fit is moderate; prioritize pilot contracts over volume commitments.");
  }
  if (!profile.hsCode) {
    flags.push("HS code is missing; classification confidence is reduced.");
  }
  return flags;
}

export function scoreMarketOpportunity(opportunity, profileInput) {
  const profile = normalizeMarketProfile(profileInput);
  const normalizedHsCode = String(profile.hsCode || "");

  const productMatch = profile.productCategory === normalizeText(opportunity.productCategory) ? 35 : 0;
  const hsMatch =
    normalizedHsCode.length > 0 &&
    opportunity.hsPrefixes.some((prefix) => normalizedHsCode.startsWith(prefix))
      ? 20
      : 0;

  const readinessScore = READINESS_SCORE[profile.cbamReadiness];
  const readinessContribution = Math.round(
    (readinessScore / 100) * (EXPOSURE_WEIGHT[opportunity.cbamExposure] || 8)
  );

  const certificationScore = getCertificationScore(
    profile.certifications,
    opportunity.preferredCertifications
  );

  const logisticsScore = opportunity.preferredIndianPorts.includes(profile.preferredPort) ? 10 : 3;
  const capacityScore = getCapacityFitScore(profile.annualExportTonnes, opportunity.annualDemandTonnes);

  const totalScore = clamp(
    productMatch + hsMatch + readinessContribution + certificationScore + logisticsScore + capacityScore,
    0,
    100
  );

  const confidenceBand = totalScore >= 80 ? "high" : totalScore >= 62 ? "medium" : "low";

  return {
    ...opportunity,
    score: totalScore,
    confidenceBand,
    fitBreakdown: {
      productMatch,
      hsMatch,
      readinessContribution,
      certificationScore,
      logisticsScore,
      capacityScore,
    },
    complianceActions: buildComplianceActions(opportunity, profile),
    riskFlags: getRiskFlags(opportunity, profile, totalScore),
  };
}

export function findMarketMatches(profileInput, options = {}) {
  return findMarketMatchesWithMetadata(profileInput, options).matches;
}

export function findMarketMatchesWithMetadata(profileInput, options = {}) {
  const profile = normalizeMarketProfile(profileInput);
  const limit = Number.isFinite(options.limit) ? Math.max(1, Number(options.limit)) : 6;
  const dataset = Array.isArray(options.marketOpportunities)
    ? {
        opportunities: options.marketOpportunities,
        provenance: {
          mode: "in_memory_override",
          stale: false,
          reason: null,
          asOf: null,
          generatedAt: null,
          sourceCount: 0,
          sourceNames: [],
        },
      }
    : options.dataset && Array.isArray(options.dataset.opportunities)
      ? options.dataset
      : getMarketOpportunityDataset(options.repositoryOptions);

  const opportunities =
    Array.isArray(dataset?.opportunities) && dataset.opportunities.length > 0
      ? dataset.opportunities
      : MARKET_OPPORTUNITIES;

  const filtered = opportunities.filter((opportunity) => {
    const targetMarkets = profile.targetMarkets.map(normalizeText);
    if (targetMarkets.length === 0) return true;
    return targetMarkets.includes(normalizeText(opportunity.country));
  });

  const matches = filtered
    .map((opportunity) => scoreMarketOpportunity(opportunity, profile))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return {
    matches,
    provenance: dataset?.provenance ?? {
      mode: "heuristic_seed",
      stale: false,
      reason: "provenance_unavailable",
      asOf: null,
      generatedAt: null,
      sourceCount: 0,
      sourceNames: [],
    },
  };
}

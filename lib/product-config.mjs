export const PLAN_ORDER = ["free", "exporter", "enterprise"];

export const PLAN_LABELS = {
  free: "Free",
  exporter: "Exporter",
  enterprise: "Enterprise",
};

export const PLAN_DEFAULT_MAX_FACILITIES = {
  free: 1,
  exporter: 5,
  enterprise: 100,
};

export function normalizePlan(plan) {
  if (PLAN_ORDER.includes(plan)) return plan;
  return "free";
}

export function isPlanAtLeast(plan, minimumPlan) {
  const normalizedPlan = normalizePlan(plan);
  const normalizedMinimumPlan = normalizePlan(minimumPlan);
  return PLAN_ORDER.indexOf(normalizedPlan) >= PLAN_ORDER.indexOf(normalizedMinimumPlan);
}

export const REPORT_DEFINITIONS = [
  {
    id: "cbam",
    name: "CBAM Data Package",
    description: "EU CBAM-compliant embedded emissions report for your importer",
    format: "XML",
    supportedFormats: ["xml"],
    minimumPlan: "exporter",
    implemented: true,
  },
  {
    id: "carbon-footprint",
    name: "GHG Protocol Report",
    description: "Complete Scope 1, 2, 3 inventory following GHG Protocol",
    format: "JSON / PDF / XLSX",
    supportedFormats: ["json", "pdf", "xlsx"],
    minimumPlan: "free",
    implemented: true,
  },
  {
    id: "brsr",
    name: "BRSR Section B (Roadmap)",
    description: "Roadmap module for SEBI BRSR Section B. Not currently available.",
    format: "Planned",
    supportedFormats: [],
    minimumPlan: "free",
    implemented: false,
  },
];

export function getReportAvailability(report, currentPlan) {
  const normalizedPlan = normalizePlan(currentPlan);
  if (!report.implemented) {
    return {
      enabled: false,
      reason: "coming-soon",
      ctaLabel: "Coming Soon",
    };
  }

  if (!isPlanAtLeast(normalizedPlan, report.minimumPlan)) {
    return {
      enabled: false,
      reason: "plan-upgrade",
      ctaLabel: `Upgrade to ${PLAN_LABELS[report.minimumPlan]}`,
    };
  }

  return {
    enabled: true,
    reason: null,
    ctaLabel: "Generate Report",
  };
}

export const LANDING_PRICING_FEATURES = {
  free: [
    "1 facility",
    "CEA & IPCC calculations",
    "Dashboard & charts",
    "GHG JSON export",
    "Basic methodology docs",
  ],
  exporter: [
    "Up to 5 facilities",
    "CBAM XML data package",
    "GHG JSON export",
    "Document upload & audit trail",
    "Verification partner access",
  ],
  enterprise: [
    "Up to 100 facilities",
    "All Exporter features",
    "Priority onboarding support",
    "Dedicated success planning",
  ],
};

export function getSidebarPlanSummary(org) {
  const normalizedPlan = normalizePlan(org?.plan);
  const maxFacilities =
    typeof org?.maxFacilities === "number"
      ? org.maxFacilities
      : PLAN_DEFAULT_MAX_FACILITIES[normalizedPlan];
  const facilitiesLabel = maxFacilities === 1 ? "1 facility" : `${maxFacilities} facilities`;
  const featureLabel = normalizedPlan === "free" ? "Core features" : "Advanced features";

  return {
    label: PLAN_LABELS[normalizedPlan],
    detail: `${facilitiesLabel} • ${featureLabel}`,
  };
}

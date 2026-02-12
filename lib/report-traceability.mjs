export const REPORT_SCHEMA_VERSION = "carboncomply-report/v1";
export const REPORT_ARTIFACT_VERSION = "2026.02.1";

export function extractFactorSources(activities) {
  if (!Array.isArray(activities)) return [];

  return [...new Set(
    activities
      .map((activity) => activity?.emissionFactorSource)
      .filter((source) => typeof source === "string" && source.trim().length > 0)
      .map((source) => source.trim())
  )].sort((a, b) => a.localeCompare(b));
}

export function buildTraceabilityMetadata({
  reportId,
  reportType,
  artifactFormat,
  period,
  orgId,
  orgName,
  activities,
  generatedAt = undefined,
}) {
  return {
    reportId: String(reportId),
    reportType,
    artifactFormat,
    generatedAt: generatedAt || new Date().toISOString(),
    period,
    schemaVersion: REPORT_SCHEMA_VERSION,
    artifactVersion: REPORT_ARTIFACT_VERSION,
    organization: {
      id: String(orgId || ""),
      name: orgName || "Unknown Organization",
    },
    factorSources: extractFactorSources(activities),
  };
}

export function resolveReportingPeriod(activities, fallbackPeriod) {
  if (Array.isArray(activities) && activities.length > 0) {
    const firstPeriod = activities[0]?.period;
    if (typeof firstPeriod === "string" && firstPeriod.trim().length > 0) {
      return firstPeriod;
    }
  }
  return fallbackPeriod;
}

export function getTotalEmissionsKg(calculations) {
  if (calculations === undefined) {
    return null;
  }
  return calculations?.grandTotal ?? 0;
}

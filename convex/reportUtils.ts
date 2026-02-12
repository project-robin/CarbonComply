type ActivityPeriodLike = {
  period?: string;
};

export function resolveReportingPeriod(
  activities: ActivityPeriodLike[],
  fallbackPeriod: string
): string {
  if (Array.isArray(activities) && activities.length > 0) {
    const firstPeriod = activities[0]?.period;
    if (typeof firstPeriod === "string" && firstPeriod.trim().length > 0) {
      return firstPeriod;
    }
  }
  return fallbackPeriod;
}

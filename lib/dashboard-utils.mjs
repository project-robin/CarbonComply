const SOURCE_TYPE_LABELS = {
  electricity: "Electricity",
  fuel: "Fuel",
  material: "Material",
  transport: "Transport",
  waste: "Waste",
  process: "Process",
};

function titleCase(value) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function formatEmissionSourceLabel(sourceKey) {
  if (typeof sourceKey !== "string" || sourceKey.trim().length === 0) {
    return "Unknown source";
  }

  const [rawType, ...rawSubType] = sourceKey.split("_");
  const typeLabel = SOURCE_TYPE_LABELS[rawType] ?? titleCase(rawType);
  const subTypeLabel = rawSubType.length > 0 ? titleCase(rawSubType.join("_")) : "";

  return subTypeLabel ? `${typeLabel}: ${subTypeLabel}` : typeLabel;
}

function periodLabel(period) {
  if (typeof period !== "string" || period.length !== 7) return period;
  const date = new Date(`${period}-01T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return period;
  return date.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
}

export function buildMonthlyEmissionsSeries(activities, limit = 6) {
  if (!Array.isArray(activities) || activities.length === 0) return [];

  const grouped = activities.reduce((acc, activity) => {
    if (!activity || typeof activity.period !== "string") return acc;
    if (typeof activity.calculatedEmissions !== "number") return acc;
    const key = activity.period;
    acc[key] = (acc[key] ?? 0) + activity.calculatedEmissions;
    return acc;
  }, {});

  return Object.entries(grouped)
    .sort(([periodA], [periodB]) => periodA.localeCompare(periodB))
    .slice(-limit)
    .map(([period, emissionsKg]) => ({
      period,
      label: periodLabel(period),
      emissionsTonnes: Number((emissionsKg / 1000).toFixed(3)),
    }));
}

export function getTopEmissionSources(bySource, totalEmissionsKg, limit = 5) {
  if (!bySource || typeof bySource !== "object") return [];

  const entries = Object.entries(bySource)
    .filter(([, amount]) => typeof amount === "number" && amount > 0)
    .sort(([, amountA], [, amountB]) => amountB - amountA)
    .slice(0, limit);

  if (entries.length === 0) return [];

  const normalizedTotal =
    typeof totalEmissionsKg === "number" && totalEmissionsKg > 0
      ? totalEmissionsKg
      : entries.reduce((sum, [, amount]) => sum + amount, 0);

  return entries.map(([sourceKey, amount]) => ({
    source: formatEmissionSourceLabel(sourceKey),
    amountKg: amount,
    amountTonnes: Number((amount / 1000).toFixed(3)),
    percent: normalizedTotal > 0 ? Number(((amount / normalizedTotal) * 100).toFixed(1)) : 0,
  }));
}

export function getSetupChecklist({ facilityCount, activityCount, totalEmissionsKg }) {
  const safeFacilityCount = Number.isFinite(facilityCount) ? facilityCount : 0;
  const safeActivityCount = Number.isFinite(activityCount) ? activityCount : 0;
  const safeTotalEmissions = Number.isFinite(totalEmissionsKg) ? totalEmissionsKg : 0;

  return [
    {
      id: "facility",
      label: "Add at least one facility",
      done: safeFacilityCount > 0,
      href: "/facilities",
    },
    {
      id: "activity",
      label: "Record activity data for the selected month",
      done: safeActivityCount > 0,
      href: "/activity",
    },
    {
      id: "calculation",
      label: "Review calculated emissions and uncertainty",
      done: safeTotalEmissions > 0,
      href: "/dashboard",
    },
    {
      id: "report",
      label: "Export your first compliance report",
      done: false,
      href: "/reports",
    },
  ];
}

export function getNextRecommendedAction({ facilityCount, activityCount, totalEmissionsKg }) {
  const safeFacilityCount = Number.isFinite(facilityCount) ? facilityCount : 0;
  const safeActivityCount = Number.isFinite(activityCount) ? activityCount : 0;
  const safeTotalEmissions = Number.isFinite(totalEmissionsKg) ? totalEmissionsKg : 0;

  if (safeFacilityCount === 0) {
    return {
      href: "/facilities",
      title: "Add your first facility",
      description: "Create a facility profile so activity data can be mapped correctly.",
    };
  }

  if (safeActivityCount === 0) {
    return {
      href: "/activity",
      title: "Record your first activity",
      description: "Add electricity, fuel, transport, or material data for your reporting month.",
    };
  }

  if (safeTotalEmissions <= 0) {
    return {
      href: "/activity",
      title: "Complete this month’s activity inputs",
      description: "At least one non-zero activity entry is required to generate meaningful totals.",
    };
  }

  return {
    href: "/reports",
    title: "Generate your first compliance export",
    description: "Download a report package with your calculated emissions data.",
  };
}

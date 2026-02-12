import type { Doc } from "./_generated/dataModel";

const KG_TOLERANCE = 0.01;

type Totals = {
  scope1Kg: number;
  scope2Kg: number;
  scope3Kg: number;
  grandKg: number;
};

function roundKg(value: number): number {
  return Number(value.toFixed(6));
}

function totalsFromActivities(activities: Doc<"activityData">[]): Totals {
  const scope1Kg = activities
    .filter((activity) => activity.scope === "scope1")
    .reduce((sum, activity) => sum + activity.calculatedEmissions, 0);
  const scope2Kg = activities
    .filter((activity) => activity.scope === "scope2")
    .reduce((sum, activity) => sum + activity.calculatedEmissions, 0);
  const scope3Kg = activities
    .filter((activity) => activity.scope === "scope3")
    .reduce((sum, activity) => sum + activity.calculatedEmissions, 0);

  return {
    scope1Kg: roundKg(scope1Kg),
    scope2Kg: roundKg(scope2Kg),
    scope3Kg: roundKg(scope3Kg),
    grandKg: roundKg(scope1Kg + scope2Kg + scope3Kg),
  };
}

function totalsFromCalculations(calculations: Doc<"calculations">[]): Totals {
  const scope1Kg = calculations.reduce((sum, calc) => sum + calc.scope1Total, 0);
  const scope2Kg = calculations.reduce((sum, calc) => sum + calc.scope2Total, 0);
  const scope3Kg = calculations.reduce((sum, calc) => sum + calc.scope3Total, 0);
  const grandKg = calculations.reduce((sum, calc) => sum + calc.grandTotal, 0);

  return {
    scope1Kg: roundKg(scope1Kg),
    scope2Kg: roundKg(scope2Kg),
    scope3Kg: roundKg(scope3Kg),
    grandKg: roundKg(grandKg),
  };
}

export function reconcileEmissionsTotals(
  activities: Doc<"activityData">[],
  calculations: Doc<"calculations">[]
) {
  const fromActivities = totalsFromActivities(activities);
  const fromCalculations = totalsFromCalculations(calculations);

  const deltas = {
    scope1Kg: roundKg(fromCalculations.scope1Kg - fromActivities.scope1Kg),
    scope2Kg: roundKg(fromCalculations.scope2Kg - fromActivities.scope2Kg),
    scope3Kg: roundKg(fromCalculations.scope3Kg - fromActivities.scope3Kg),
    grandKg: roundKg(fromCalculations.grandKg - fromActivities.grandKg),
  };

  const maxAbsDelta = Math.max(
    Math.abs(deltas.scope1Kg),
    Math.abs(deltas.scope2Kg),
    Math.abs(deltas.scope3Kg),
    Math.abs(deltas.grandKg)
  );

  return {
    fromActivities,
    fromCalculations,
    deltas,
    maxAbsDeltaKg: maxAbsDelta,
    isConsistent: maxAbsDelta <= KG_TOLERANCE,
    toleranceKg: KG_TOLERANCE,
  };
}

export function assertReconciledEmissions(
  activities: Doc<"activityData">[],
  calculations: Doc<"calculations">[],
  period: string
) {
  const reconciliation = reconcileEmissionsTotals(activities, calculations);
  if (!reconciliation.isConsistent) {
    throw new Error(
      `Emission totals reconciliation failed for ${period}. Regenerate calculations before exporting reports.`
    );
  }
  return reconciliation;
}

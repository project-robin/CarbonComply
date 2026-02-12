import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  buildMonthlyEmissionsSeries,
  getNextRecommendedAction,
  getTopEmissionSources,
} from "../lib/dashboard-utils.mjs";

const ROOT = process.cwd();

function readFile(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

test("buildMonthlyEmissionsSeries aggregates emissions by period and converts to tonnes", () => {
  const series = buildMonthlyEmissionsSeries([
    { period: "2026-01", calculatedEmissions: 1200 },
    { period: "2026-01", calculatedEmissions: 300 },
    { period: "2026-02", calculatedEmissions: 2000 },
  ]);

  assert.equal(series.length, 2);
  assert.equal(series[0].period, "2026-01");
  assert.equal(series[0].emissionsTonnes, 1.5);
  assert.equal(series[1].period, "2026-02");
  assert.equal(series[1].emissionsTonnes, 2);
});

test("getTopEmissionSources sorts descending and computes source percentages", () => {
  const topSources = getTopEmissionSources(
    {
      fuel_diesel: 1000,
      electricity_india_national: 3000,
      waste_landfill: 500,
    },
    4500
  );

  assert.equal(topSources.length, 3);
  assert.equal(topSources[0].source, "Electricity: India National");
  assert.equal(topSources[0].percent, 66.7);
  assert.equal(topSources[1].source, "Fuel: Diesel");
});

test("getNextRecommendedAction follows facility -> activity -> report progression", () => {
  const noFacility = getNextRecommendedAction({
    facilityCount: 0,
    activityCount: 0,
    totalEmissionsKg: 0,
  });
  assert.equal(noFacility.href, "/facilities");

  const noActivity = getNextRecommendedAction({
    facilityCount: 1,
    activityCount: 0,
    totalEmissionsKg: 0,
  });
  assert.equal(noActivity.href, "/activity");

  const readyForExport = getNextRecommendedAction({
    facilityCount: 1,
    activityCount: 3,
    totalEmissionsKg: 1250,
  });
  assert.equal(readyForExport.href, "/reports");
});

test("facilities and activity pages keep edit/delete actions wired", () => {
  const facilitiesSource = readFile("app/(dashboard)/facilities/page.tsx");
  const activitySource = readFile("app/(dashboard)/activity/page.tsx");

  assert.equal(facilitiesSource.includes("FacilityActions"), true);
  assert.equal(activitySource.includes("ActivityActions"), true);
});

test("dashboard no longer depends on hardcoded mock emissions arrays", () => {
  const dashboardSource = readFile("app/(dashboard)/dashboard/page.tsx");

  assert.equal(dashboardSource.includes("const monthlyData = ["), false);
  assert.equal(dashboardSource.includes("const topEmissionSources = ["), false);
  assert.equal(dashboardSource.includes("buildMonthlyEmissionsSeries"), true);
  assert.equal(dashboardSource.includes("getTopEmissionSources"), true);
});

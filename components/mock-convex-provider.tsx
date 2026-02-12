"use client";

import React, { createContext } from "react";

// Mock data for testing
const mockFacilities = [
  {
    _id: "facility_1",
    name: "Mumbai Manufacturing Plant",
    location: "Mumbai, Maharashtra",
    type: "manufacturing",
    state: "Maharashtra",
    country: "India",
    createdAt: Date.now(),
  },
];

const mockActivityData = [
  {
    _id: "activity_1",
    facilityId: "facility_1",
    type: "electricity",
    subType: "india_national",
    description: "Monthly electricity consumption",
    quantity: 50000,
    unit: "kWh",
    emissionFactor: 0.71,
    emissionFactorSource: "CEA India - CO2 Baseline Database v21.0 (FY 2024-25)",
    emissionFactorYear: 2025,
    emissionFactorMethodology: "Weighted Average Emission Factor (WAEF) - National Grid",
    calculatedEmissions: 35500,
    emissionsUncertainty: 1775,
    scope: "scope2",
    period: "2026-01",
    createdAt: Date.now(),
  },
  {
    _id: "activity_2",
    facilityId: "facility_1",
    type: "fuel",
    subType: "diesel",
    description: "Diesel for generators",
    quantity: 2000,
    unit: "liters",
    emissionFactor: 2.68,
    emissionFactorSource: "IPCC 2006 Guidelines - Table 1.2",
    emissionFactorYear: 2006,
    emissionFactorMethodology: "Fuel combustion - stationary (diesel, density 0.84 kg/L, NCV 43.0 GJ/t)",
    calculatedEmissions: 5360,
    emissionsUncertainty: 428.8,
    scope: "scope1",
    period: "2026-01",
    createdAt: Date.now(),
  },
];

const mockCalculations = {
  scope1Total: 5360,
  scope2Total: 35500,
  scope3Total: 0,
  grandTotal: 40860,
  totalUncertainty: 1827.5,
  bySource: {
    electricity_india_national: 35500,
    fuel_diesel: 5360,
  },
};

const mockEmissionFactors = [
  { key: "india_national", category: "electricity", name: "Grid Electricity (India National Average)", factor: 0.71, unit: "kWh", scope: "scope2", source: "CEA India v21.0", year: 2025 },
  { key: "diesel", category: "fuel", name: "Diesel", factor: 2.68, unit: "liters", scope: "scope1", source: "IPCC 2006", year: 2006 },
  { key: "natural_gas", category: "fuel", name: "Natural Gas", factor: 2.75, unit: "kg", scope: "scope1", source: "IPCC 2006", year: 2006 },
  { key: "steel_primary", category: "material", name: "Steel (Primary)", factor: 2.3, unit: "kg", scope: "scope3", source: "World Steel Association", year: 2023 },
];

type MockQueryKey =
  | "facilities/list"
  | "activityData/getCalculations"
  | "activityData/getEmissionFactorsList"
  | "organizations/getCurrent";

type MockMutationResult = { success: true };

const MockConvexContext = createContext({
  facilities: mockFacilities,
  activities: mockActivityData,
  calculations: mockCalculations,
  emissionFactors: mockEmissionFactors,
});

export function MockConvexProvider({ children }: { children: React.ReactNode }) {
  const value = {
    facilities: mockFacilities,
    activities: mockActivityData,
    calculations: mockCalculations,
    emissionFactors: mockEmissionFactors,
  };

  return (
    <MockConvexContext.Provider value={value}>
      {children}
    </MockConvexContext.Provider>
  );
}

export function useQuery(query: MockQueryKey | string) {
  // Return mock data based on query
  if (query === "facilities/list") {
    return mockFacilities;
  }
  if (query === "activityData/getCalculations") {
    return mockCalculations;
  }
  if (query === "activityData/getEmissionFactorsList") {
    return mockEmissionFactors;
  }
  if (query === "organizations/getCurrent") {
    return {
      name: "Demo Manufacturing Co",
      slug: "demo-manufacturing",
      plan: "exporter",
      maxFacilities: 5,
      cbamEnabled: true,
      brsrEnabled: true,
    };
  }
  return null;
}

export function useMutation(mutation: unknown): (args: unknown) => Promise<MockMutationResult> {
  return async (args: unknown) => {
    console.log("Mock mutation:", mutation, args);
    return { success: true };
  };
}

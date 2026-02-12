// OFFICIAL EMISSION FACTORS DATABASE
// Sources: CEA India, IPCC 2006, DEFRA, Industry EPDs
// Last Updated: 2026-02-06

export interface EmissionFactor {
  factor: number; // kg CO2e per unit
  unit: string;
  scope: "scope1" | "scope2" | "scope3";
  source: string;
  methodology: string;
  uncertainty?: number; // percentage
  gwpVersion?: string; // Global Warming Potential version
  year: number; // Year of factor
}

// SCOPE 2: PURCHASED ELECTRICITY
// Source: Central Electricity Authority (CEA), Ministry of Power, Government of India
// Reference: CO2 Baseline Database for the Indian Power Sector, Version 21.0 (Nov 2025)
export const ELECTRICITY_EMISSION_FACTORS: Record<string, EmissionFactor> = {
  // National Average - Use this for all Indian locations
  // CEA does not publish state-wise factors; use national average with regional note
  india_national: {
    factor: 0.710, // kg CO2/kWh
    unit: "kWh",
    scope: "scope2",
    source: "CEA India - CO2 Baseline Database v21.0 (FY 2024-25)",
    methodology: "Weighted Average Emission Factor (WAEF) - National Grid",
    uncertainty: 5, // 5% uncertainty
    gwpVersion: "AR5",
    year: 2025,
  },

  // For companies purchasing green power (market-based method)
  green_power: {
    factor: 0, // Zero emissions for 100% renewable
    unit: "kWh",
    scope: "scope2",
    source: "GHG Protocol - Market-based method",
    methodology: "Renewable Energy Certificates (RECs) or Power Purchase Agreements (PPA)",
    uncertainty: 2,
    gwpVersion: "AR5",
    year: 2025,
  },
};

// SCOPE 1: FUEL COMBUSTION
// Source: IPCC 2006 Guidelines for National Greenhouse Gas Inventories
// Reference: Table 1.2, 1.3, 1.4 - Default emission factors for stationary combustion
export const FUEL_EMISSION_FACTORS: Record<string, EmissionFactor> = {
  // Liquid Fuels
  diesel: {
    factor: 2.68, // kg CO2/liter
    unit: "liters",
    scope: "scope1",
    source: "IPCC 2006 Guidelines - Table 1.2",
    methodology: "Fuel combustion - stationary (diesel, density 0.84 kg/L, NCV 43.0 GJ/t)",
    uncertainty: 8,
    gwpVersion: "AR5",
    year: 2006,
  },

  petrol_gasoline: {
    factor: 2.31, // kg CO2/liter
    unit: "liters",
    scope: "scope1",
    source: "IPCC 2006 Guidelines - Table 1.2",
    methodology: "Fuel combustion - stationary (gasoline, density 0.74 kg/L, NCV 44.3 GJ/t)",
    uncertainty: 8,
    gwpVersion: "AR5",
    year: 2006,
  },

  lpg: {
    factor: 2.98, // kg CO2/kg
    unit: "kg",
    scope: "scope1",
    source: "IPCC 2006 Guidelines - Table 1.2",
    methodology: "Fuel combustion - LPG (NCV 47.3 GJ/t)",
    uncertainty: 8,
    gwpVersion: "AR5",
    year: 2006,
  },

  furnace_oil: {
    factor: 3.19, // kg CO2/kg
    unit: "kg",
    scope: "scope1",
    source: "IPCC 2006 Guidelines - Table 1.2",
    methodology: "Fuel combustion - residual fuel oil (NCV 40.4 GJ/t)",
    uncertainty: 10,
    gwpVersion: "AR5",
    year: 2006,
  },

  // Gaseous Fuels
  natural_gas: {
    factor: 2.75, // kg CO2/kg
    unit: "kg",
    scope: "scope1",
    source: "IPCC 2006 Guidelines - Table 1.4",
    methodology: "Fuel combustion - natural gas (NCV 48.0 GJ/t)",
    uncertainty: 5,
    gwpVersion: "AR5",
    year: 2006,
  },

  // Solid Fuels
  coal_bituminous: {
    factor: 2.46, // kg CO2/kg
    unit: "kg",
    scope: "scope1",
    source: "IPCC 2006 Guidelines - Table 1.2",
    methodology: "Fuel combustion - bituminous coal (NCV 24.4 GJ/t)",
    uncertainty: 12,
    gwpVersion: "AR5",
    year: 2006,
  },

  biomass: {
    factor: 0, // kg CO2/kg - Carbon neutral (biogenic)
    unit: "kg",
    scope: "scope1",
    source: "IPCC 2006 Guidelines",
    methodology: "Biomass combustion - biogenic CO2 (excluded from scopes)",
    uncertainty: 15,
    gwpVersion: "AR5",
    year: 2006,
  },
};

// SCOPE 3: MATERIALS & TRANSPORT
// Sources: Industry EPDs, DEFRA, India GHG Program
export const MATERIAL_EMISSION_FACTORS: Record<string, EmissionFactor> = {
  // Metals
  steel_primary: {
    factor: 2.3, // kg CO2/kg
    unit: "kg",
    scope: "scope3",
    source: "World Steel Association - Industry Average EPD",
    methodology: "Cradle-to-gate LCA - Primary steel (BF-BOF route)",
    uncertainty: 15,
    gwpVersion: "AR5",
    year: 2023,
  },

  steel_recycled: {
    factor: 0.6, // kg CO2/kg
    unit: "kg",
    scope: "scope3",
    source: "World Steel Association - Industry Average EPD",
    methodology: "Cradle-to-gate LCA - Recycled steel (EAF route)",
    uncertainty: 15,
    gwpVersion: "AR5",
    year: 2023,
  },

  aluminum_primary: {
    factor: 8.24, // kg CO2/kg
    unit: "kg",
    scope: "scope3",
    source: "International Aluminium Institute",
    methodology: "Cradle-to-gate LCA - Primary aluminum",
    uncertainty: 20,
    gwpVersion: "AR5",
    year: 2023,
  },

  aluminum_recycled: {
    factor: 0.5, // kg CO2/kg
    unit: "kg",
    scope: "scope3",
    source: "International Aluminium Institute",
    methodology: "Cradle-to-gate LCA - Recycled aluminum",
    uncertainty: 20,
    gwpVersion: "AR5",
    year: 2023,
  },

  // Construction Materials
  cement_portland: {
    factor: 0.9, // kg CO2/kg
    unit: "kg",
    scope: "scope3",
    source: "GCCA (Global Cement and Concrete Association)",
    methodology: "Cradle-to-gate LCA - Portland cement",
    uncertainty: 18,
    gwpVersion: "AR5",
    year: 2023,
  },

  // Plastics
  plastic_pet: {
    factor: 3.4, // kg CO2/kg
    unit: "kg",
    scope: "scope3",
    source: "PlasticsEurope Eco-profiles",
    methodology: "Cradle-to-gate LCA - PET",
    uncertainty: 25,
    gwpVersion: "AR5",
    year: 2022,
  },

  plastic_hdpe: {
    factor: 2.0, // kg CO2/kg
    unit: "kg",
    scope: "scope3",
    source: "PlasticsEurope Eco-profiles",
    methodology: "Cradle-to-gate LCA - HDPE",
    uncertainty: 25,
    gwpVersion: "AR5",
    year: 2022,
  },

  // Other Materials
  paper: {
    factor: 0.9, // kg CO2/kg
    unit: "kg",
    scope: "scope3",
    source: "DEFRA 2024",
    methodology: "Cradle-to-gate LCA - Paper",
    uncertainty: 20,
    gwpVersion: "AR5",
    year: 2024,
  },

  glass: {
    factor: 1.1, // kg CO2/kg
    unit: "kg",
    scope: "scope3",
    source: "DEFRA 2024",
    methodology: "Cradle-to-gate LCA - Glass",
    uncertainty: 18,
    gwpVersion: "AR5",
    year: 2024,
  },

  cotton: {
    factor: 8.0, // kg CO2/kg
    unit: "kg",
    scope: "scope3",
    source: "Textile Exchange - Lifecycle Assessment",
    methodology: "Cradle-to-gate LCA - Cotton fiber",
    uncertainty: 30,
    gwpVersion: "AR5",
    year: 2022,
  },
};

// TRANSPORT EMISSION FACTORS
// Source: India GHG Program, DEFRA 2024
export const TRANSPORT_EMISSION_FACTORS: Record<string, EmissionFactor> = {
  road_freight: {
    factor: 0.12, // kg CO2/ton-km
    unit: "ton-km",
    scope: "scope3",
    source: "India GHG Program - Road Transport Emission Factors",
    methodology: "Activity-based - Diesel trucks, average load factor",
    uncertainty: 25,
    gwpVersion: "AR5",
    year: 2024,
  },

  rail_freight: {
    factor: 0.02, // kg CO2/ton-km
    unit: "ton-km",
    scope: "scope3",
    source: "India GHG Program - Rail Transport Emission Factors",
    methodology: "Activity-based - Indian Railways, electric+diesel mix",
    uncertainty: 20,
    gwpVersion: "AR5",
    year: 2024,
  },

  sea_freight: {
    factor: 0.01, // kg CO2/ton-km
    unit: "ton-km",
    scope: "scope3",
    source: "DEFRA 2024 - Sea freight",
    methodology: "Activity-based - Container shipping",
    uncertainty: 30,
    gwpVersion: "AR5",
    year: 2024,
  },

  air_freight: {
    factor: 0.6, // kg CO2/ton-km
    unit: "ton-km",
    scope: "scope3",
    source: "DEFRA 2024 - Air freight",
    methodology: "Activity-based - International aviation",
    uncertainty: 25,
    gwpVersion: "AR5",
    year: 2024,
  },
};

// WASTE EMISSION FACTORS
// Source: DEFRA 2024, IPCC 2006
export const WASTE_EMISSION_FACTORS: Record<string, EmissionFactor> = {
  waste_landfill: {
    factor: 0.5, // kg CO2e/kg waste
    unit: "kg",
    scope: "scope3",
    source: "DEFRA 2024 - Waste",
    methodology: "Methane generation from landfill (includes CH4 GWP)",
    uncertainty: 40,
    gwpVersion: "AR5",
    year: 2024,
  },

  waste_incineration: {
    factor: 0.3, // kg CO2e/kg waste
    unit: "kg",
    scope: "scope3",
    source: "DEFRA 2024 - Waste",
    methodology: "CO2 from waste incineration",
    uncertainty: 35,
    gwpVersion: "AR5",
    year: 2024,
  },

  waste_recycling: {
    factor: -0.2, // kg CO2e/kg waste (negative = savings)
    unit: "kg",
    scope: "scope3",
    source: "DEFRA 2024 - Waste",
    methodology: "Avoided emissions from recycling vs virgin production",
    uncertainty: 50,
    gwpVersion: "AR5",
    year: 2024,
  },
};

// Helper function to get emission factor
export function getEmissionFactor(category: string, type: string): EmissionFactor | null {
  const databases: Record<string, Record<string, EmissionFactor>> = {
    electricity: ELECTRICITY_EMISSION_FACTORS,
    fuel: FUEL_EMISSION_FACTORS,
    material: MATERIAL_EMISSION_FACTORS,
    transport: TRANSPORT_EMISSION_FACTORS,
    waste: WASTE_EMISSION_FACTORS,
  };

  const db = databases[category];
  if (!db) return null;

  return db[type] || null;
}

// Get all emission factors as flat list
export function getAllEmissionFactors(): Array<{ key: string; category: string } & EmissionFactor> {
  const all: Array<{ key: string; category: string } & EmissionFactor> = [];

  Object.entries(ELECTRICITY_EMISSION_FACTORS).forEach(([key, factor]) => {
    all.push({ key, category: "electricity", ...factor });
  });

  Object.entries(FUEL_EMISSION_FACTORS).forEach(([key, factor]) => {
    all.push({ key, category: "fuel", ...factor });
  });

  Object.entries(MATERIAL_EMISSION_FACTORS).forEach(([key, factor]) => {
    all.push({ key, category: "material", ...factor });
  });

  Object.entries(TRANSPORT_EMISSION_FACTORS).forEach(([key, factor]) => {
    all.push({ key, category: "transport", ...factor });
  });

  Object.entries(WASTE_EMISSION_FACTORS).forEach(([key, factor]) => {
    all.push({ key, category: "waste", ...factor });
  });

  return all;
}

// Calculation formulas
export const CALCULATION_FORMULAS = {
  // Scope 1: Fuel combustion
  scope1_fuel: "Fuel Quantity × Emission Factor (IPCC 2006)",

  // Scope 2: Electricity
  scope2_location: "Electricity Consumed (kWh) × CEA National Grid Factor (0.710 kg CO2/kWh)",
  scope2_market: "Electricity Consumed (kWh) × Contractual Emission Factor (or 0 for green power)",

  // Scope 3: Materials
  scope3_material: "Material Quantity × Industry EPD Factor",

  // Scope 3: Transport
  scope3_transport: "Transport Activity (ton-km) × Transport Mode Factor",

  // Total
  total: "Scope 1 + Scope 2 + Scope 3",

  // Product Carbon Footprint
  pcf: "Total Emissions / Total Production Output",
};

// Methodology documentation
export const METHODOLOGY_DOCUMENTATION = {
  standards: [
    "GHG Protocol Corporate Accounting and Reporting Standard (revised edition)",
    "GHG Protocol Scope 2 Guidance",
    "GHG Protocol Scope 3 Calculation Guidance",
    "ISO 14064-1:2018 - Greenhouse gases",
  ],

  emissionFactorSources: [
    "CEA India - CO2 Baseline Database for the Indian Power Sector (Version 21.0, Nov 2025)",
    "IPCC 2006 Guidelines for National Greenhouse Gas Inventories",
    "DEFRA 2024 Conversion Factors",
    "India GHG Program - Road Transport Emission Factors",
    "World Steel Association - Industry Average EPDs",
    "International Aluminium Institute",
    "PlasticsEurope Eco-profiles",
  ],

  gwpVersion: "AR5 (IPCC Fifth Assessment Report) - 100-year GWP values",

  uncertaintyApproach: "Default uncertainty values from emission factor sources. Where not provided, 20-50% uncertainty assumed based on data quality.",

  verificationRequirement: "Third-party verification recommended for CBAM compliance and BRSR Core reporting. Verification should follow ISO 14064-3 or equivalent.",
};

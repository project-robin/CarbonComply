import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import {
  ELECTRICITY_EMISSION_FACTORS,
  FUEL_EMISSION_FACTORS,
  MATERIAL_EMISSION_FACTORS,
  TRANSPORT_EMISSION_FACTORS,
  WASTE_EMISSION_FACTORS,
  EmissionFactor,
} from "./emissionFactors";
import {
  assertCreateQuantity,
  assertUpdateQuantity,
  assertUnitMatchesFactor,
  assertValidPeriod,
  sanitizeOptionalText,
} from "./inputValidation";
import { recordAuditEvent } from "./auditTrail";

// Helper to convert emission factor to Convex-compatible format
function getFactorData(category: string, type: string): EmissionFactor | null {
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

export const list = query({
  args: { facilityId: v.optional(v.id("facilities")) },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) throw new Error("User not found");

    if (args.facilityId) {
      const facility = await ctx.db.get(args.facilityId);
      if (!facility || facility.orgId !== user.orgId) {
        throw new Error("Facility not found or not authorized");
      }
    }

    let query = ctx.db
      .query("activityData")
      .withIndex("by_org_id", (q) => q.eq("orgId", user.orgId));

    if (args.facilityId) {
      query = query.filter((q) => q.eq(q.field("facilityId"), args.facilityId));
    }

    return await query.order("desc").take(100);
  },
});

export const getByPeriod = query({
  args: { period: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) throw new Error("User not found");
    const normalizedPeriod = assertValidPeriod(args.period);

    return await ctx.db
      .query("activityData")
      .withIndex("by_org_period", (q) => q.eq("orgId", user.orgId).eq("period", normalizedPeriod))
      .collect();
  },
});

export const create = mutation({
  args: {
    facilityId: v.id("facilities"),
    type: v.union(
      v.literal("electricity"),
      v.literal("fuel"),
      v.literal("material"),
      v.literal("transport"),
      v.literal("waste"),
      v.literal("process")
    ),
    subType: v.string(),
    description: v.optional(v.string()),
    quantity: v.number(),
    unit: v.string(),
    period: v.string(),
    invoiceUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) throw new Error("User not found");

    const facility = await ctx.db.get(args.facilityId);
    if (!facility || facility.orgId !== user.orgId) {
      throw new Error("Facility not found or not authorized");
    }

    const normalizedPeriod = assertValidPeriod(args.period);
    const normalizedQuantity = assertCreateQuantity(args.quantity);
    const normalizedDescription = sanitizeOptionalText(args.description, 500);
    const normalizedInvoiceUrl = sanitizeOptionalText(args.invoiceUrl, 1000);

    // Get official emission factor
    const factorData = getFactorData(args.type, args.subType);
    if (!factorData) {
      throw new Error(`Emission factor not found for ${args.type} - ${args.subType}`);
    }
    const normalizedUnit = assertUnitMatchesFactor(args.unit, factorData);

    // Calculate emissions
    const calculatedEmissions = normalizedQuantity * factorData.factor;

    // Calculate uncertainty
    const uncertainty = factorData.uncertainty || 20;
    const emissionsUncertainty = calculatedEmissions * (uncertainty / 100);

    const activityId = await ctx.db.insert("activityData", {
      orgId: user.orgId,
      facilityId: args.facilityId,
      type: args.type,
      subType: args.subType,
      description: normalizedDescription,
      quantity: normalizedQuantity,
      unit: normalizedUnit,
      emissionFactor: factorData.factor,
      emissionFactorSource: factorData.source,
      emissionFactorYear: factorData.year,
      emissionFactorMethodology: factorData.methodology,
      calculatedEmissions,
      emissionsUncertainty,
      scope: factorData.scope,
      period: normalizedPeriod,
      invoiceUrl: normalizedInvoiceUrl,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Update calculations cache
    await updateCalculations(ctx, user.orgId, args.facilityId, normalizedPeriod);

    await recordAuditEvent(ctx, {
      orgId: user.orgId,
      actorClerkId: identity.subject,
      actorEmail: user.email,
      action: "activity.create",
      entityType: "activity",
      entityId: String(activityId),
      period: normalizedPeriod,
      metadata: {
        facilityId: String(args.facilityId),
        type: args.type,
        subType: args.subType,
        quantity: normalizedQuantity,
        unit: normalizedUnit,
        calculatedEmissions,
      },
    });

    return activityId;
  },
});

export const update = mutation({
  args: {
    id: v.id("activityData"),
    quantity: v.optional(v.number()),
    description: v.optional(v.string()),
    invoiceUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const activity = await ctx.db.get(args.id);
    if (!activity) throw new Error("Activity not found");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user || user.orgId !== activity.orgId) throw new Error("Not authorized");

    const updates: Partial<typeof activity> = {};
    if (args.quantity !== undefined) {
      const normalizedQuantity = assertUpdateQuantity(args.quantity);
      updates.quantity = normalizedQuantity;
      updates.calculatedEmissions = normalizedQuantity * activity.emissionFactor;
      // Recalculate uncertainty
      const uncertaintyPercent = activity.emissionsUncertainty
        ? (activity.emissionsUncertainty / activity.calculatedEmissions) * 100
        : 20;
      updates.emissionsUncertainty = updates.calculatedEmissions * (uncertaintyPercent / 100);
    }
    if (args.description !== undefined) {
      updates.description = sanitizeOptionalText(args.description, 500);
    }
    if (args.invoiceUrl !== undefined) {
      updates.invoiceUrl = sanitizeOptionalText(args.invoiceUrl, 1000);
    }
    updates.updatedAt = Date.now();

    await ctx.db.patch(args.id, updates);

    // Update calculations cache
    await updateCalculations(ctx, user.orgId, activity.facilityId, activity.period);

    await recordAuditEvent(ctx, {
      orgId: user.orgId,
      actorClerkId: identity.subject,
      actorEmail: user.email,
      action: "activity.update",
      entityType: "activity",
      entityId: String(args.id),
      period: activity.period,
      metadata: {
        facilityId: String(activity.facilityId),
        before: {
          quantity: activity.quantity,
          description: activity.description,
          invoiceUrl: activity.invoiceUrl,
        },
        after: {
          quantity: updates.quantity ?? activity.quantity,
          description: updates.description ?? activity.description,
          invoiceUrl: updates.invoiceUrl ?? activity.invoiceUrl,
        },
      },
    });

    return await ctx.db.get(args.id);
  },
});

export const remove = mutation({
  args: { id: v.id("activityData") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const activity = await ctx.db.get(args.id);
    if (!activity) throw new Error("Activity not found");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user || user.orgId !== activity.orgId) throw new Error("Not authorized");

    await recordAuditEvent(ctx, {
      orgId: user.orgId,
      actorClerkId: identity.subject,
      actorEmail: user.email,
      action: "activity.delete",
      entityType: "activity",
      entityId: String(args.id),
      period: activity.period,
      metadata: {
        facilityId: String(activity.facilityId),
        type: activity.type,
        subType: activity.subType,
        quantity: activity.quantity,
        unit: activity.unit,
        calculatedEmissions: activity.calculatedEmissions,
      },
    });

    await ctx.db.delete(args.id);

    // Update calculations cache
    await updateCalculations(ctx, user.orgId, activity.facilityId, activity.period);

    return { success: true };
  },
});

async function updateCalculations(
  ctx: MutationCtx,
  orgId: Id<"organizations">,
  facilityId: Id<"facilities">,
  period: string
) {
  const activities: Doc<"activityData">[] = await ctx.db
    .query("activityData")
    .withIndex("by_org_period", (q) => q.eq("orgId", orgId).eq("period", period))
    .filter((q) => q.eq(q.field("facilityId"), facilityId))
    .collect();

  const scope1Total = activities
    .filter((activity) => activity.scope === "scope1")
    .reduce((sum, activity) => sum + activity.calculatedEmissions, 0);

  const scope2Total = activities
    .filter((activity) => activity.scope === "scope2")
    .reduce((sum, activity) => sum + activity.calculatedEmissions, 0);

  const scope3Total = activities
    .filter((activity) => activity.scope === "scope3")
    .reduce((sum, activity) => sum + activity.calculatedEmissions, 0);

  const grandTotal = scope1Total + scope2Total + scope3Total;

  // Calculate total uncertainty
  const totalUncertainty = Math.sqrt(
    activities.reduce((sum, activity) => {
      const uncertainty = activity.emissionsUncertainty || activity.calculatedEmissions * 0.2;
      return sum + Math.pow(uncertainty, 2);
    }, 0)
  );

  const bySource: Record<string, number> = {};
  activities.forEach((activity) => {
    const key = `${activity.type}_${activity.subType}`;
    bySource[key] = (bySource[key] || 0) + activity.calculatedEmissions;
  });

  const existing = await ctx.db
    .query("calculations")
    .withIndex("by_facility_period", (q) => q.eq("facilityId", facilityId).eq("period", period))
    .first();

  if (existing) {
    await ctx.db.patch(existing._id, {
      scope1Total,
      scope2Total,
      scope3Total,
      grandTotal,
      totalUncertainty,
      bySource,
      updatedAt: Date.now(),
    });
  } else {
    await ctx.db.insert("calculations", {
      orgId,
      facilityId,
      period,
      scope1Total,
      scope2Total,
      scope3Total,
      grandTotal,
      totalUncertainty,
      bySource,
      updatedAt: Date.now(),
    });
  }
}

export const getCalculations = query({
  args: { facilityId: v.optional(v.id("facilities")), period: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) throw new Error("User not found");
    const normalizedPeriod = assertValidPeriod(args.period);

    if (args.facilityId) {
      const facility = await ctx.db.get(args.facilityId);
      if (!facility || facility.orgId !== user.orgId) {
        throw new Error("Facility not found or not authorized");
      }
      return await ctx.db
        .query("calculations")
        .withIndex("by_facility_period", (q) => q.eq("facilityId", args.facilityId).eq("period", normalizedPeriod))
        .first();
    }

    // Return org-wide aggregation
    const calcs = await ctx.db
      .query("calculations")
      .withIndex("by_org_period", (q) => q.eq("orgId", user.orgId).eq("period", normalizedPeriod))
      .collect();

    if (calcs.length === 0) return null;

    return {
      scope1Total: calcs.reduce((sum, c) => sum + c.scope1Total, 0),
      scope2Total: calcs.reduce((sum, c) => sum + c.scope2Total, 0),
      scope3Total: calcs.reduce((sum, c) => sum + c.scope3Total, 0),
      grandTotal: calcs.reduce((sum, c) => sum + c.grandTotal, 0),
      totalUncertainty: Math.sqrt(calcs.reduce((sum, c) => sum + Math.pow(c.totalUncertainty || 0, 2), 0)),
      bySource: calcs.reduce((acc, c) => {
        Object.entries(c.bySource).forEach(([key, val]) => {
          acc[key] = (acc[key] || 0) + val;
        });
        return acc;
      }, {} as Record<string, number>),
    };
  },
});

// Get available emission factors for dropdown
export const getEmissionFactorsList: ReturnType<typeof query> = query({
  handler: async () => {
    const factors: Array<{
      key: string;
      category: string;
      name: string;
      factor: number;
      unit: string;
      scope: string;
      source: string;
      year: number;
    }> = [];

    // Electricity
    Object.entries(ELECTRICITY_EMISSION_FACTORS).forEach(([key, data]) => {
      factors.push({
        key,
        category: "electricity",
        name: key === "india_national" ? "Grid Electricity (India National Average)" : "Green Power (Zero Emissions)",
        factor: data.factor,
        unit: data.unit,
        scope: data.scope,
        source: data.source,
        year: data.year,
      });
    });

    // Fuels
    Object.entries(FUEL_EMISSION_FACTORS).forEach(([key, data]) => {
      const names: Record<string, string> = {
        diesel: "Diesel",
        petrol_gasoline: "Petrol/Gasoline",
        lpg: "LPG",
        furnace_oil: "Furnace Oil",
        natural_gas: "Natural Gas",
        coal_bituminous: "Coal (Bituminous)",
        biomass: "Biomass (Carbon Neutral)",
      };
      factors.push({
        key,
        category: "fuel",
        name: names[key] || key,
        factor: data.factor,
        unit: data.unit,
        scope: data.scope,
        source: data.source,
        year: data.year,
      });
    });

    // Materials
    Object.entries(MATERIAL_EMISSION_FACTORS).forEach(([key, data]) => {
      const names: Record<string, string> = {
        steel_primary: "Steel (Primary)",
        steel_recycled: "Steel (Recycled)",
        aluminum_primary: "Aluminum (Primary)",
        aluminum_recycled: "Aluminum (Recycled)",
        cement_portland: "Cement (Portland)",
        plastic_pet: "Plastic (PET)",
        plastic_hdpe: "Plastic (HDPE)",
        paper: "Paper",
        glass: "Glass",
        cotton: "Cotton",
      };
      factors.push({
        key,
        category: "material",
        name: names[key] || key,
        factor: data.factor,
        unit: data.unit,
        scope: data.scope,
        source: data.source,
        year: data.year,
      });
    });

    // Transport
    Object.entries(TRANSPORT_EMISSION_FACTORS).forEach(([key, data]) => {
      const names: Record<string, string> = {
        road_freight: "Road Freight",
        rail_freight: "Rail Freight",
        sea_freight: "Sea Freight",
        air_freight: "Air Freight",
      };
      factors.push({
        key,
        category: "transport",
        name: names[key] || key,
        factor: data.factor,
        unit: data.unit,
        scope: data.scope,
        source: data.source,
        year: data.year,
      });
    });

    // Waste
    Object.entries(WASTE_EMISSION_FACTORS).forEach(([key, data]) => {
      const names: Record<string, string> = {
        waste_landfill: "Waste to Landfill",
        waste_incineration: "Waste Incineration",
        waste_recycling: "Waste Recycling (Avoided Emissions)",
      };
      factors.push({
        key,
        category: "waste",
        name: names[key] || key,
        factor: data.factor,
        unit: data.unit,
        scope: data.scope,
        source: data.source,
        year: data.year,
      });
    });

    return factors;
  },
});

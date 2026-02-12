import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { sanitizeRequiredText } from "./inputValidation";
import { recordAuditEvent } from "./auditTrail";

export const list: ReturnType<typeof query> = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) throw new Error("User not found");

    return await ctx.db
      .query("facilities")
      .withIndex("by_org_id", (q) => q.eq("orgId", user.orgId))
      .collect();
  },
});

export const get = query({
  args: { id: v.id("facilities") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const facility = await ctx.db.get(args.id);
    if (!facility) throw new Error("Facility not found");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user || user.orgId !== facility.orgId) throw new Error("Not authorized");

    return facility;
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    location: v.string(),
    type: v.union(
      v.literal("manufacturing"),
      v.literal("warehouse"),
      v.literal("office"),
      v.literal("other")
    ),
    state: v.string(),
    country: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) throw new Error("User not found");

    const org = await ctx.db.get(user.orgId);
    if (!org) throw new Error("Organization not found");

    const existingFacilities = await ctx.db
      .query("facilities")
      .withIndex("by_org_id", (q) => q.eq("orgId", user.orgId))
      .collect();

    if (existingFacilities.length >= org.maxFacilities) {
      throw new Error(`Maximum ${org.maxFacilities} facilities allowed on your plan`);
    }

    const name = sanitizeRequiredText(args.name, "Facility name", 120);
    const location = sanitizeRequiredText(args.location, "Location", 240);
    const state = sanitizeRequiredText(args.state, "State", 80);
    const country = sanitizeRequiredText(args.country, "Country", 80);

    const facilityId = await ctx.db.insert("facilities", {
      orgId: user.orgId,
      name,
      location,
      type: args.type,
      state,
      country,
      createdAt: Date.now(),
    });

    await recordAuditEvent(ctx, {
      orgId: user.orgId,
      actorClerkId: identity.subject,
      actorEmail: user.email,
      action: "facility.create",
      entityType: "facility",
      entityId: String(facilityId),
      metadata: {
        name,
        location,
        type: args.type,
        state,
        country,
      },
    });

    return facilityId;
  },
});

export const update = mutation({
  args: {
    id: v.id("facilities"),
    name: v.optional(v.string()),
    location: v.optional(v.string()),
    type: v.optional(v.union(
      v.literal("manufacturing"),
      v.literal("warehouse"),
      v.literal("office"),
      v.literal("other")
    )),
    state: v.optional(v.string()),
    country: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const facility = await ctx.db.get(args.id);
    if (!facility) throw new Error("Facility not found");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user || user.orgId !== facility.orgId) throw new Error("Not authorized");

    const updates: Partial<typeof facility> = {};
    if (args.name !== undefined) {
      updates.name = sanitizeRequiredText(args.name, "Facility name", 120);
    }
    if (args.location !== undefined) {
      updates.location = sanitizeRequiredText(args.location, "Location", 240);
    }
    if (args.type !== undefined) updates.type = args.type;
    if (args.state !== undefined) {
      updates.state = sanitizeRequiredText(args.state, "State", 80);
    }
    if (args.country !== undefined) {
      updates.country = sanitizeRequiredText(args.country, "Country", 80);
    }

    await ctx.db.patch(args.id, updates);

    await recordAuditEvent(ctx, {
      orgId: user.orgId,
      actorClerkId: identity.subject,
      actorEmail: user.email,
      action: "facility.update",
      entityType: "facility",
      entityId: String(args.id),
      metadata: {
        before: {
          name: facility.name,
          location: facility.location,
          type: facility.type,
          state: facility.state,
          country: facility.country,
        },
        after: {
          name: updates.name ?? facility.name,
          location: updates.location ?? facility.location,
          type: updates.type ?? facility.type,
          state: updates.state ?? facility.state,
          country: updates.country ?? facility.country,
        },
      },
    });

    return await ctx.db.get(args.id);
  },
});

export const remove = mutation({
  args: { id: v.id("facilities") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const facility = await ctx.db.get(args.id);
    if (!facility) throw new Error("Facility not found");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user || user.orgId !== facility.orgId) throw new Error("Not authorized");

    const existingActivity = await ctx.db
      .query("activityData")
      .withIndex("by_facility_id", (q) => q.eq("facilityId", args.id))
      .first();

    if (existingActivity) {
      throw new Error("Cannot delete facility with linked activity data. Delete activities first.");
    }

    const calculations = await ctx.db
      .query("calculations")
      .withIndex("by_facility_period", (q) => q.eq("facilityId", args.id))
      .collect();
    for (const calc of calculations) {
      await ctx.db.delete(calc._id);
    }

    const documents = await ctx.db
      .query("documents")
      .withIndex("by_facility_id", (q) => q.eq("facilityId", args.id))
      .collect();
    for (const doc of documents) {
      await ctx.db.delete(doc._id);
    }

    await recordAuditEvent(ctx, {
      orgId: user.orgId,
      actorClerkId: identity.subject,
      actorEmail: user.email,
      action: "facility.delete",
      entityType: "facility",
      entityId: String(args.id),
      metadata: {
        name: facility.name,
        location: facility.location,
        type: facility.type,
        state: facility.state,
        country: facility.country,
        deletedCalculations: calculations.length,
        deletedDocuments: documents.length,
      },
    });

    await ctx.db.delete(args.id);
    return { success: true };
  },
});

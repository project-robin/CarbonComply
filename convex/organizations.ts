import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { recordMonitoringEvent } from "./monitoring";

export const create = mutation({
  args: {
    name: v.string(),
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const existing = await ctx.db
      .query("organizations")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();

    if (existing) throw new Error("Slug already exists");

    const orgId = await ctx.db.insert("organizations", {
      name: args.name,
      slug: args.slug,
      plan: "free",
      cbamEnabled: false,
      brsrEnabled: false,
      maxFacilities: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    await ctx.db.insert("users", {
      clerkId: identity.subject,
      orgId,
      email: identity.email || "",
      name: identity.name,
      role: "admin",
      createdAt: Date.now(),
    });

    return orgId;
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("organizations")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
  },
});

export const getCurrent: ReturnType<typeof query> = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) return null;

    const org = await ctx.db.get(user.orgId);
    return { ...org, userRole: user.role };
  },
});

// Get or create user and organization - called after Clerk sign-in
export const getOrCreateCurrent: ReturnType<typeof mutation> = mutation({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      await recordMonitoringEvent(ctx, {
        eventType: "auth.failure",
        status: "failure",
        metadata: { reason: "missing_identity", source: "organizations.getOrCreateCurrent" },
      });
      throw new Error("Not authenticated");
    }

    // Check if user already exists
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (user) {
      // User exists, return their org
      const org = await ctx.db.get(user.orgId);
      await recordMonitoringEvent(ctx, {
        orgId: user.orgId,
        eventType: "auth.success",
        status: "success",
        metadata: { source: "organizations.getOrCreateCurrent", userState: "existing" },
      });
      return { ...org, userRole: user.role };
    }

    // Create new organization
    const email = identity.email || "";
    const name = identity.name || email.split("@")[0] || "My Organization";
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]/g, "-")}-${Date.now().toString(36)}`;

    const orgId = await ctx.db.insert("organizations", {
      name,
      slug,
      plan: "free",
      cbamEnabled: false,
      brsrEnabled: false,
      maxFacilities: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Create user
    await ctx.db.insert("users", {
      clerkId: identity.subject,
      orgId,
      email,
      name: identity.name,
      role: "admin",
      createdAt: Date.now(),
    });

    const org = await ctx.db.get(orgId);
    await recordMonitoringEvent(ctx, {
      orgId,
      eventType: "auth.success",
      status: "success",
      metadata: { source: "organizations.getOrCreateCurrent", userState: "created" },
    });
    return { ...org, userRole: "admin" };
  },
});

export const update = mutation({
  args: {
    name: v.optional(v.string()),
    billingEmail: v.optional(v.string()),
    gstNumber: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user || user.role !== "admin") throw new Error("Not authorized");

    const updates: Record<string, unknown> = {
      updatedAt: Date.now(),
    };
    if (args.name !== undefined) updates.name = args.name;
    if (args.billingEmail !== undefined) updates.billingEmail = args.billingEmail;
    if (args.gstNumber !== undefined) updates.gstNumber = args.gstNumber;

    await ctx.db.patch(user.orgId, updates);

    return await ctx.db.get(user.orgId);
  },
});

export const updatePlan = mutation({
  args: {
    orgId: v.id("organizations"),
    plan: v.union(v.literal("free"), v.literal("exporter"), v.literal("enterprise")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user || user.role !== "admin") throw new Error("Not authorized");

    const maxFacilities = args.plan === "free" ? 1 : args.plan === "exporter" ? 5 : 100;
    const cbamEnabled = args.plan !== "free";
    const brsrEnabled = false;

    await ctx.db.patch(args.orgId, {
      plan: args.plan,
      maxFacilities,
      cbamEnabled,
      brsrEnabled,
      updatedAt: Date.now(),
    });

    return await ctx.db.get(args.orgId);
  },
});

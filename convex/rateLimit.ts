import { v } from "convex/values";
import { query, internalMutation } from "./_generated/server";

// Rate limit configuration
export const RATE_LIMITS = {
  // Authentication-related mutations
  createFacility: { maxRequests: 20, windowMs: 60 * 1000 }, // 20 per minute
  createActivity: { maxRequests: 50, windowMs: 60 * 1000 }, // 50 per minute
  updateOrganization: { maxRequests: 10, windowMs: 60 * 1000 }, // 10 per minute
  generateReport: { maxRequests: 10, windowMs: 60 * 1000 }, // 10 per minute
  // Default limit for unspecified actions
  default: { maxRequests: 100, windowMs: 60 * 1000 }, // 100 per minute
} as const;

type ActionName = keyof typeof RATE_LIMITS;

// Internal mutation to record a request
export const recordRequest = internalMutation({
  args: {
    identifier: v.string(),
    action: v.string(),
    timestamp: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("rateLimits", {
      identifier: args.identifier,
      action: args.action,
      timestamp: args.timestamp,
    });
  },
});

// Internal mutation to clean up old entries
export const cleanupOldEntries = internalMutation({
  args: {
    beforeTimestamp: v.number(),
  },
  handler: async (ctx, args) => {
    const oldEntries = await ctx.db
      .query("rateLimits")
      .filter((q) => q.lt(q.field("timestamp"), args.beforeTimestamp))
      .collect();

    for (const entry of oldEntries) {
      await ctx.db.delete(entry._id);
    }

    return oldEntries.length;
  },
});

// Query to check if a request is allowed
export const checkRateLimit = query({
  args: {
    identifier: v.string(),
    action: v.string(),
  },
  handler: async (ctx, args) => {
    const config = RATE_LIMITS[args.action as ActionName] || RATE_LIMITS.default;
    const windowStart = Date.now() - config.windowMs;

    const recentRequests = await ctx.db
      .query("rateLimits")
      .filter((q) => 
        q.and(
          q.eq(q.field("identifier"), args.identifier),
          q.eq(q.field("action"), args.action),
          q.gte(q.field("timestamp"), windowStart)
        )
      )
      .collect();

    const isAllowed = recentRequests.length < config.maxRequests;
    const remainingRequests = Math.max(0, config.maxRequests - recentRequests.length);
    const resetTime = windowStart + config.windowMs;

    return {
      isAllowed,
      remainingRequests,
      resetTime,
      maxRequests: config.maxRequests,
    };
  },
});

// Helper function to get client identifier
export function getClientIdentifier(identity: { subject: string } | null): string {
  if (identity) {
    return `user:${identity.subject}`;
  }
  return "anonymous";
}

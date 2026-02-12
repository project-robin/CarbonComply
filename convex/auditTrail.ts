import { v } from "convex/values";
import { query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";

type AuditEntityType = "facility" | "activity" | "report" | "organization";

type AuditEventInput = {
  orgId: Id<"organizations">;
  actorClerkId: string;
  actorEmail?: string;
  action: string;
  entityType: AuditEntityType;
  entityId: string;
  period?: string;
  metadata?: Record<string, unknown>;
};

function serializeMetadata(metadata: Record<string, unknown> | undefined): string | undefined {
  if (!metadata) return undefined;
  return JSON.stringify(metadata);
}

export async function recordAuditEvent(ctx: MutationCtx, event: AuditEventInput): Promise<void> {
  await ctx.db.insert("auditTrail", {
    orgId: event.orgId,
    actorClerkId: event.actorClerkId,
    actorEmail: event.actorEmail,
    action: event.action,
    entityType: event.entityType,
    entityId: event.entityId,
    period: event.period,
    metadataJson: serializeMetadata(event.metadata),
    createdAt: Date.now(),
  });
}

export const listRecent = query({
  args: {
    orgId: v.optional(v.id("organizations")),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();
    if (!user) throw new Error("User not found");

    const orgId = args.orgId ?? user.orgId;
    if (orgId !== user.orgId) throw new Error("Not authorized");

    const size = Math.min(Math.max(args.limit ?? 50, 1), 200);
    return await ctx.db
      .query("auditTrail")
      .withIndex("by_org_id", (q) => q.eq("orgId", orgId))
      .order("desc")
      .take(size);
  },
});

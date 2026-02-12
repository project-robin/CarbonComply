import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { query } from "./_generated/server";

type MonitoringStatus = "success" | "failure" | "info";

type MonitoringEventInput = {
  orgId?: Id<"organizations">;
  eventType: string;
  status: MonitoringStatus;
  latencyMs?: number;
  metadata?: Record<string, unknown>;
};

const AUTH_FAILURE_ALERT_THRESHOLD_5M = 3;
const REPORT_FAILURE_ALERT_THRESHOLD_15M = 3;
const REPORT_ERROR_RATE_ALERT_THRESHOLD_15M = 0.15;
const REPORT_P95_LATENCY_ALERT_THRESHOLD_15M = 2500;

function serializeMetadata(metadata: Record<string, unknown> | undefined): string | undefined {
  if (!metadata) return undefined;
  return JSON.stringify(metadata);
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.max(0, Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[rank];
}

export async function recordMonitoringEvent(ctx: MutationCtx, event: MonitoringEventInput): Promise<void> {
  await ctx.db.insert("monitoringEvents", {
    orgId: event.orgId,
    eventType: event.eventType,
    status: event.status,
    latencyMs: event.latencyMs,
    metadataJson: serializeMetadata(event.metadata),
    createdAt: Date.now(),
  });
}

export const getOperationalOverview = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();
    if (!user) throw new Error("User not found");

    const now = Date.now();
    const last5m = now - 5 * 60 * 1000;
    const last15m = now - 15 * 60 * 1000;

    const events = await ctx.db
      .query("monitoringEvents")
      .withIndex("by_org_created_at", (q) => q.eq("orgId", user.orgId).gte("createdAt", last15m))
      .collect();

    const recentAuthFailures = events.filter(
      (event) => event.eventType === "auth.failure" && event.createdAt >= last5m
    );
    const reportFailures = events.filter((event) => event.eventType === "report.failure");
    const reportSuccesses = events.filter((event) => event.eventType === "report.success");
    const reportLatencySamples = events
      .filter((event) => event.eventType === "report.latency" && typeof event.latencyMs === "number")
      .map((event) => event.latencyMs as number);

    const reportAttemptCount = reportFailures.length + reportSuccesses.length;
    const reportErrorRate = reportAttemptCount === 0 ? 0 : reportFailures.length / reportAttemptCount;
    const p50LatencyMs = percentile(reportLatencySamples, 50);
    const p95LatencyMs = percentile(reportLatencySamples, 95);

    const activeAlerts: Array<{ severity: "warning" | "critical"; key: string; message: string }> = [];

    if (recentAuthFailures.length >= AUTH_FAILURE_ALERT_THRESHOLD_5M) {
      activeAlerts.push({
        severity: "warning",
        key: "auth_failures_spike",
        message: `Auth failures in last 5m: ${recentAuthFailures.length} (threshold ${AUTH_FAILURE_ALERT_THRESHOLD_5M})`,
      });
    }

    if (reportFailures.length >= REPORT_FAILURE_ALERT_THRESHOLD_15M) {
      activeAlerts.push({
        severity: "critical",
        key: "report_failures_spike",
        message: `Report failures in last 15m: ${reportFailures.length} (threshold ${REPORT_FAILURE_ALERT_THRESHOLD_15M})`,
      });
    }

    if (reportErrorRate >= REPORT_ERROR_RATE_ALERT_THRESHOLD_15M && reportAttemptCount > 0) {
      activeAlerts.push({
        severity: "critical",
        key: "report_error_rate",
        message: `Report error rate in last 15m: ${(reportErrorRate * 100).toFixed(1)}% (threshold ${(REPORT_ERROR_RATE_ALERT_THRESHOLD_15M * 100).toFixed(0)}%)`,
      });
    }

    if (p95LatencyMs >= REPORT_P95_LATENCY_ALERT_THRESHOLD_15M && reportLatencySamples.length > 0) {
      activeAlerts.push({
        severity: "warning",
        key: "report_latency_p95",
        message: `Report p95 latency in last 15m: ${Math.round(p95LatencyMs)}ms (threshold ${REPORT_P95_LATENCY_ALERT_THRESHOLD_15M}ms)`,
      });
    }

    return {
      window: {
        startMs: last15m,
        endMs: now,
      },
      metrics: {
        authFailures5m: recentAuthFailures.length,
        reportFailures15m: reportFailures.length,
        reportSuccesses15m: reportSuccesses.length,
        reportErrorRate15m: Number(reportErrorRate.toFixed(4)),
        reportP50LatencyMs15m: Math.round(p50LatencyMs),
        reportP95LatencyMs15m: Math.round(p95LatencyMs),
      },
      activeAlerts,
    };
  },
});

export const listRecentEvents = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();
    if (!user) throw new Error("User not found");

    const size = Math.min(Math.max(args.limit ?? 25, 1), 200);
    return await ctx.db
      .query("monitoringEvents")
      .withIndex("by_org_created_at", (q) => q.eq("orgId", user.orgId))
      .order("desc")
      .take(size);
  },
});

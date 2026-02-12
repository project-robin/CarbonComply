import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { resolveReportingPeriod } from "./reportUtils";
import { buildTraceabilityMetadata } from "./reportTraceability";
import { assertValidPeriod } from "./inputValidation";
import { recordAuditEvent } from "./auditTrail";
import { assertReconciledEmissions } from "./reconciliation";
import { recordMonitoringEvent } from "./monitoring";

type ReportSummary = {
  scope1Total: number;
  scope2Total: number;
  scope3Total: number;
  grandTotal: number;
  facilityCount: number;
  activityCount: number;
};

type ReportDataPayload = {
  org: Doc<"organizations"> | null;
  facilities: Doc<"facilities">[];
  activities: Doc<"activityData">[];
  calculations: Doc<"calculations">[];
  summary: ReportSummary;
};

type ExportActivityRow = {
  facility: string;
  facilityId: string;
  type: string;
  subType: string;
  description: string;
  quantity: number;
  unit: string;
  emissionFactor: number;
  emissionFactorSource: string;
  calculatedEmissionsKg: number;
  scope: string;
  period: string;
};

function buildExportActivities(
  facilities: Doc<"facilities">[],
  activities: Doc<"activityData">[]
): { rows: ExportActivityRow[]; orphanedFacilityIds: string[]; orphanedActivityCount: number } {
  const facilityNameById = new Map(facilities.map((facility) => [String(facility._id), facility.name]));
  const orphanedFacilityIds = new Set<string>();
  let orphanedActivityCount = 0;

  const rows = activities.map((activity) => {
    const facilityId = String(activity.facilityId);
    const facilityName = facilityNameById.get(facilityId);

    if (!facilityName) {
      orphanedFacilityIds.add(facilityId);
      orphanedActivityCount += 1;
    }

    return {
      facility: facilityName ?? `Archived Facility (${facilityId})`,
      facilityId,
      type: activity.type,
      subType: activity.subType,
      description: activity.description || "",
      quantity: activity.quantity,
      unit: activity.unit,
      emissionFactor: activity.emissionFactor,
      emissionFactorSource: activity.emissionFactorSource,
      calculatedEmissionsKg: Number(activity.calculatedEmissions.toFixed(2)),
      scope: activity.scope,
      period: activity.period,
    };
  });

  return {
    rows,
    orphanedFacilityIds: [...orphanedFacilityIds].sort((a, b) => a.localeCompare(b)),
    orphanedActivityCount,
  };
}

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
      .query("reports")
      .withIndex("by_org_id", (q) => q.eq("orgId", user.orgId))
      .order("desc")
      .take(50);
  },
});

export const create = mutation({
  args: {
    type: v.union(v.literal("cbam"), v.literal("brsr"), v.literal("carbon-footprint")),
    period: v.string(),
  },
  handler: async (ctx, args) => {
    const startedAt = Date.now();
    let orgId: Doc<"organizations">["_id"] | undefined;
    try {
      const identity = await ctx.auth.getUserIdentity();
      if (!identity) throw new Error("Not authenticated");

      const user = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
        .first();

      if (!user) throw new Error("User not found");
      orgId = user.orgId;

      const org = await ctx.db.get(user.orgId);
      if (!org) throw new Error("Organization not found");

      // Check plan permissions
      if (args.type === "cbam" && !org.cbamEnabled) {
        throw new Error("CBAM reports require Exporter or Enterprise plan");
      }
      if (args.type === "brsr") {
        throw new Error("BRSR Section B is on the roadmap and not available yet.");
      }
      const normalizedPeriod = assertValidPeriod(args.period);

      const reportId = await ctx.db.insert("reports", {
        orgId: user.orgId,
        type: args.type,
        period: normalizedPeriod,
        status: "generating",
        createdAt: Date.now(),
      });

      await recordAuditEvent(ctx, {
        orgId: user.orgId,
        actorClerkId: identity.subject,
        actorEmail: user.email,
        action: "report.create",
        entityType: "report",
        entityId: String(reportId),
        period: normalizedPeriod,
        metadata: {
          type: args.type,
          status: "generating",
        },
      });

      await recordMonitoringEvent(ctx, {
        orgId: user.orgId,
        eventType: "report.success",
        status: "success",
        metadata: { operation: "create", reportType: args.type, period: normalizedPeriod },
      });
      await recordMonitoringEvent(ctx, {
        orgId: user.orgId,
        eventType: "report.latency",
        status: "info",
        latencyMs: Date.now() - startedAt,
        metadata: { operation: "create", reportType: args.type },
      });

      return reportId;
    } catch (error: unknown) {
      await recordMonitoringEvent(ctx, {
        orgId,
        eventType: "report.failure",
        status: "failure",
        latencyMs: Date.now() - startedAt,
        metadata: {
          operation: "create",
          reportType: args.type,
          message: error instanceof Error ? error.message : String(error || "unknown error"),
        },
      });
      throw error;
    }
  },
});

export const getReportData = query({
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

    const org = await ctx.db.get(user.orgId);
    const facilities = await ctx.db
      .query("facilities")
      .withIndex("by_org_id", (q) => q.eq("orgId", user.orgId))
      .collect();

    const activities = await ctx.db
      .query("activityData")
      .withIndex("by_org_period", (q) => q.eq("orgId", user.orgId).eq("period", normalizedPeriod))
      .collect();

    const calculations = await ctx.db
      .query("calculations")
      .withIndex("by_org_period", (q) => q.eq("orgId", user.orgId).eq("period", normalizedPeriod))
      .collect();

    const reconciliation = assertReconciledEmissions(activities, calculations, normalizedPeriod);
    const scope1Total = reconciliation.fromCalculations.scope1Kg;
    const scope2Total = reconciliation.fromCalculations.scope2Kg;
    const scope3Total = reconciliation.fromCalculations.scope3Kg;

    return {
      org,
      facilities,
      activities,
      calculations,
      reconciliation,
      summary: {
        scope1Total,
        scope2Total,
        scope3Total,
        grandTotal: reconciliation.fromCalculations.grandKg,
        facilityCount: facilities.length,
        activityCount: activities.length,
      },
    };
  },
});

export const generateCBAMXML = mutation({
  args: { reportId: v.id("reports") },
  handler: async (ctx, args) => {
    const startedAt = Date.now();
    let orgId: Doc<"organizations">["_id"] | undefined;
    try {
      const identity = await ctx.auth.getUserIdentity();
      if (!identity) throw new Error("Not authenticated");

      const report = await ctx.db.get(args.reportId);
      if (!report) throw new Error("Report not found");

      const user = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
        .first();

      if (!user || user.orgId !== report.orgId) throw new Error("Not authorized");
      orgId = user.orgId;

      // Inline the getReportData logic since we can't call queries from mutations
      const org = await ctx.db.get(user.orgId);
      const facilities = await ctx.db
        .query("facilities")
        .withIndex("by_org_id", (q) => q.eq("orgId", user.orgId))
        .collect();

      const activities = await ctx.db
        .query("activityData")
        .withIndex("by_org_period", (q) => q.eq("orgId", user.orgId).eq("period", report.period))
        .collect();

      const calculations = await ctx.db
        .query("calculations")
        .withIndex("by_org_period", (q) => q.eq("orgId", user.orgId).eq("period", report.period))
        .collect();

      const reconciliation = assertReconciledEmissions(activities, calculations, report.period);
      const scope1Total = reconciliation.fromCalculations.scope1Kg;
      const scope2Total = reconciliation.fromCalculations.scope2Kg;
      const scope3Total = reconciliation.fromCalculations.scope3Kg;

      const data: ReportDataPayload = {
        org,
        facilities,
        activities,
        calculations,
        summary: {
          scope1Total,
          scope2Total,
          scope3Total,
          grandTotal: reconciliation.fromCalculations.grandKg,
          facilityCount: facilities.length,
          activityCount: activities.length,
        },
      };

      const metadata = buildTraceabilityMetadata({
        reportId: args.reportId,
        reportType: report.type,
        artifactFormat: "xml",
        period: report.period,
        orgId: user.orgId,
        orgName: data.org?.name || "Unknown Organization",
        activities: data.activities,
      });

      const xml = generateCBAMXMLContent(data, report.period, metadata);

      await ctx.db.patch(args.reportId, {
        status: "ready",
        fileName: `CBAM_Report_${report.period}.xml`,
        emissionsTotal: data.summary.grandTotal,
      });

      await recordAuditEvent(ctx, {
        orgId: user.orgId,
        actorClerkId: identity.subject,
        actorEmail: user.email,
        action: "report.generate",
        entityType: "report",
        entityId: String(args.reportId),
        period: report.period,
        metadata: {
          type: report.type,
          format: "xml",
          fileName: `CBAM_Report_${report.period}.xml`,
          emissionsTotalKg: data.summary.grandTotal,
          reconciliationMaxDeltaKg: reconciliation.maxAbsDeltaKg,
        },
      });

      await recordMonitoringEvent(ctx, {
        orgId: user.orgId,
        eventType: "report.success",
        status: "success",
        metadata: { operation: "generateCBAMXML", reportType: report.type, period: report.period },
      });
      await recordMonitoringEvent(ctx, {
        orgId: user.orgId,
        eventType: "report.latency",
        status: "info",
        latencyMs: Date.now() - startedAt,
        metadata: { operation: "generateCBAMXML", reportType: report.type },
      });

      return { xml, fileName: `CBAM_Report_${report.period}.xml` };
    } catch (error: unknown) {
      await recordMonitoringEvent(ctx, {
        orgId,
        eventType: "report.failure",
        status: "failure",
        latencyMs: Date.now() - startedAt,
        metadata: {
          operation: "generateCBAMXML",
          message: error instanceof Error ? error.message : String(error || "unknown error"),
        },
      });
      throw error;
    }
  },
});

function generateCBAMXMLContent(
  data: ReportDataPayload,
  fallbackPeriod: string,
  metadata: {
    generatedAt: string;
    schemaVersion: string;
    artifactVersion: string;
    organization: { id: string; name: string };
    factorSources: string[];
  }
): string {
  const date = metadata.generatedAt;
  const reportingPeriod = resolveReportingPeriod(data.activities, fallbackPeriod);
  const orgName = data.org?.name || "Unknown Organization";
  const factorSources = metadata.factorSources.length > 0 ? metadata.factorSources : ["Unspecified source"];

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<CBAMReport xmlns="https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism">
  <ReportHeader>
    <ReportId>${Date.now()}</ReportId>
    <ReportingPeriod>${reportingPeriod}</ReportingPeriod>
    <SubmissionDate>${date}</SubmissionDate>
    <Operator>
      <Name>${escapeXml(orgName)}</Name>
      <Country>IN</Country>
    </Operator>
    <Traceability>
      <SchemaVersion>${escapeXml(metadata.schemaVersion)}</SchemaVersion>
      <ArtifactVersion>${escapeXml(metadata.artifactVersion)}</ArtifactVersion>
      <GeneratedAt>${escapeXml(metadata.generatedAt)}</GeneratedAt>
      <OrganizationId>${escapeXml(metadata.organization.id)}</OrganizationId>
      <FactorSources>
${factorSources.map((source) => `        <Source>${escapeXml(source)}</Source>`).join("\n")}
      </FactorSources>
    </Traceability>
  </ReportHeader>
  <EmissionsData>
    <TotalEmissions unit="tCO2e">${(data.summary.grandTotal / 1000).toFixed(4)}</TotalEmissions>
    <Scope1Emissions unit="tCO2e">${(data.summary.scope1Total / 1000).toFixed(4)}</Scope1Emissions>
    <Scope2Emissions unit="tCO2e">${(data.summary.scope2Total / 1000).toFixed(4)}</Scope2Emissions>
    <Scope3Emissions unit="tCO2e">${(data.summary.scope3Total / 1000).toFixed(4)}</Scope3Emissions>
    <Facilities>
`;

  for (const facility of data.facilities) {
    const facilityCalcs = data.calculations.find((calculation) => calculation.facilityId === facility._id);
    xml += `      <Facility>
        <Name>${escapeXml(facility.name)}</Name>
        <Location>${escapeXml(facility.location)}</Location>
        <State>${escapeXml(facility.state)}</State>
        <TotalEmissions unit="tCO2e">${facilityCalcs ? (facilityCalcs.grandTotal / 1000).toFixed(4) : "0.0000"}</TotalEmissions>
      </Facility>
`;
  }

  xml += `    </Facilities>
    <Activities>
`;

  for (const activity of data.activities) {
    xml += `      <Activity>
        <Type>${activity.type}</Type>
        <SubType>${escapeXml(activity.subType)}</SubType>
        <Quantity>${activity.quantity}</Quantity>
        <Unit>${activity.unit}</Unit>
        <Emissions unit="kgCO2e">${activity.calculatedEmissions.toFixed(4)}</Emissions>
        <EmissionFactor>${activity.emissionFactor}</EmissionFactor>
        <Scope>${activity.scope}</Scope>
      </Activity>
`;
  }

  xml += `    </Activities>
  </EmissionsData>
  <Declaration>
    <Declarant>${escapeXml(orgName)}</Declarant>
    <DeclarationDate>${date}</DeclarationDate>
    <CertificationStatement>
      I hereby declare that the information provided in this report is true and accurate
      to the best of my knowledge and belief.
    </CertificationStatement>
  </Declaration>
</CBAMReport>`;

  return xml;
}

export const generateExcelData = mutation({
  args: {
    reportId: v.id("reports"),
    format: v.optional(v.union(v.literal("json"), v.literal("pdf"), v.literal("xlsx"))),
  },
  handler: async (ctx, args) => {
    const startedAt = Date.now();
    let orgId: Doc<"organizations">["_id"] | undefined;
    try {
      const identity = await ctx.auth.getUserIdentity();
      if (!identity) throw new Error("Not authenticated");

      const report = await ctx.db.get(args.reportId);
      if (!report) throw new Error("Report not found");

      const user = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
        .first();

      if (!user || user.orgId !== report.orgId) throw new Error("Not authorized");
      orgId = user.orgId;

      // Inline the getReportData logic since we can't call queries from mutations
      const org = await ctx.db.get(user.orgId);
      const facilities = await ctx.db
        .query("facilities")
        .withIndex("by_org_id", (q) => q.eq("orgId", user.orgId))
        .collect();

      const activities = await ctx.db
        .query("activityData")
        .withIndex("by_org_period", (q) => q.eq("orgId", user.orgId).eq("period", report.period))
        .collect();

      const calculations = await ctx.db
        .query("calculations")
        .withIndex("by_org_period", (q) => q.eq("orgId", user.orgId).eq("period", report.period))
        .collect();

      const reconciliation = assertReconciledEmissions(activities, calculations, report.period);
      const scope1Total = reconciliation.fromCalculations.scope1Kg;
      const scope2Total = reconciliation.fromCalculations.scope2Kg;
      const scope3Total = reconciliation.fromCalculations.scope3Kg;

      const data: ReportDataPayload = {
        org,
        facilities,
        activities,
        calculations,
        summary: {
          scope1Total,
          scope2Total,
          scope3Total,
          grandTotal: reconciliation.fromCalculations.grandKg,
          facilityCount: facilities.length,
          activityCount: activities.length,
        },
      };

      const requestedFormat = args.format ?? "json";
      const fileExtensionByFormat = {
        json: "json",
        pdf: "pdf",
        xlsx: "xlsx",
      } as const;
      const fileName = `Carbon_Report_${report.period}.${fileExtensionByFormat[requestedFormat]}`;

      const metadata = buildTraceabilityMetadata({
        reportId: args.reportId,
        reportType: report.type,
        artifactFormat: requestedFormat,
        period: report.period,
        orgId: user.orgId,
        orgName: data.org?.name || "Unknown Organization",
        activities: data.activities,
      });
      const exportActivities = buildExportActivities(data.facilities, data.activities);

      const exportPayload = {
        metadata: {
          ...metadata,
          methodology: "CEA v21.0 + IPCC 2006",
          reconciliation,
          dataQuality: {
            orphanedActivityCount: exportActivities.orphanedActivityCount,
            orphanedFacilityIds: exportActivities.orphanedFacilityIds,
          },
        },
        summary: {
          organization: metadata.organization.name,
          period: report.period,
          totalEmissionsKg: Number(data.summary.grandTotal.toFixed(2)),
          totalEmissionsTons: Number((data.summary.grandTotal / 1000).toFixed(4)),
          scope1Kg: Number(data.summary.scope1Total.toFixed(2)),
          scope2Kg: Number(data.summary.scope2Total.toFixed(2)),
          scope3Kg: Number(data.summary.scope3Total.toFixed(2)),
          facilityCount: data.summary.facilityCount,
          activityCount: data.summary.activityCount,
        },
        facilities: data.facilities.map((f) => {
          const calc = data.calculations.find((c) => c.facilityId === f._id);
          return {
            name: f.name,
            location: f.location,
            state: f.state,
            type: f.type,
            emissionsKg: calc ? Number(calc.grandTotal.toFixed(2)) : 0,
            emissionsTons: calc ? Number((calc.grandTotal / 1000).toFixed(4)) : 0,
          };
        }),
        activities: exportActivities.rows,
        fileName,
      };

      await ctx.db.patch(args.reportId, {
        status: "ready",
        fileName,
        emissionsTotal: data.summary.grandTotal,
      });

      await recordAuditEvent(ctx, {
        orgId: user.orgId,
        actorClerkId: identity.subject,
        actorEmail: user.email,
        action: "report.generate",
        entityType: "report",
        entityId: String(args.reportId),
        period: report.period,
        metadata: {
          type: report.type,
          format: requestedFormat,
          fileName,
          emissionsTotalKg: data.summary.grandTotal,
          reconciliationMaxDeltaKg: reconciliation.maxAbsDeltaKg,
        },
      });

      await recordMonitoringEvent(ctx, {
        orgId: user.orgId,
        eventType: "report.success",
        status: "success",
        metadata: { operation: "generateExport", reportType: report.type, format: requestedFormat },
      });
      await recordMonitoringEvent(ctx, {
        orgId: user.orgId,
        eventType: "report.latency",
        status: "info",
        latencyMs: Date.now() - startedAt,
        metadata: { operation: "generateExport", reportType: report.type, format: requestedFormat },
      });

      return exportPayload;
    } catch (error: unknown) {
      await recordMonitoringEvent(ctx, {
        orgId,
        eventType: "report.failure",
        status: "failure",
        latencyMs: Date.now() - startedAt,
        metadata: {
          operation: "generateExport",
          message: error instanceof Error ? error.message : String(error || "unknown error"),
        },
      });
      throw error;
    }
  },
});

function escapeXml(str: string): string {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

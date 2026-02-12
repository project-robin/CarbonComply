import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  organizations: defineTable({
    name: v.string(),
    slug: v.string(),
    plan: v.union(v.literal("free"), v.literal("exporter"), v.literal("enterprise")),
    billingEmail: v.optional(v.string()),
    gstNumber: v.optional(v.string()),
    cbamEnabled: v.boolean(),
    brsrEnabled: v.boolean(),
    maxFacilities: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
    // Verification tracking
    verificationPartnerId: v.optional(v.id("verificationPartners")),
    verificationStatus: v.optional(v.union(
      v.literal("none"),
      v.literal("requested"),
      v.literal("in_progress"),
      v.literal("completed")
    )),
  })
    .index("by_slug", ["slug"])
    .index("by_plan", ["plan"]),

  users: defineTable({
    clerkId: v.string(),
    orgId: v.id("organizations"),
    email: v.string(),
    name: v.optional(v.string()),
    phone: v.optional(v.string()),
    role: v.union(v.literal("admin"), v.literal("member")),
    createdAt: v.number(),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_org_id", ["orgId"]),

  facilities: defineTable({
    orgId: v.id("organizations"),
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
    createdAt: v.number(),
  })
    .index("by_org_id", ["orgId"]),

  activityData: defineTable({
    orgId: v.id("organizations"),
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
    // Official emission factor tracking
    emissionFactor: v.number(),
    emissionFactorSource: v.string(),
    emissionFactorYear: v.number(),
    emissionFactorMethodology: v.string(),
    calculatedEmissions: v.number(),
    emissionsUncertainty: v.number(), // kg CO2e uncertainty
    scope: v.union(v.literal("scope1"), v.literal("scope2"), v.literal("scope3")),
    period: v.string(),
    invoiceUrl: v.optional(v.string()),
    // Audit trail
    createdAt: v.number(),
    updatedAt: v.number(),
    createdBy: v.optional(v.string()),
    updatedBy: v.optional(v.string()),
  })
    .index("by_org_id", ["orgId"])
    .index("by_facility_id", ["facilityId"])
    .index("by_period", ["period"])
    .index("by_org_period", ["orgId", "period"]),

  calculations: defineTable({
    orgId: v.id("organizations"),
    facilityId: v.optional(v.id("facilities")),
    period: v.string(),
    scope1Total: v.number(),
    scope2Total: v.number(),
    scope3Total: v.number(),
    grandTotal: v.number(),
    totalUncertainty: v.number(),
    bySource: v.record(v.string(), v.number()),
    updatedAt: v.number(),
  })
    .index("by_org_period", ["orgId", "period"])
    .index("by_facility_period", ["facilityId", "period"]),

  reports: defineTable({
    orgId: v.id("organizations"),
    type: v.union(v.literal("cbam"), v.literal("brsr"), v.literal("carbon-footprint")),
    period: v.string(),
    status: v.union(v.literal("generating"), v.literal("ready"), v.literal("error")),
    fileUrl: v.optional(v.string()),
    fileName: v.optional(v.string()),
    emissionsTotal: v.optional(v.number()),
    // Verification tracking
    verificationStatus: v.optional(v.union(
      v.literal("unverified"),
      v.literal("pending"),
      v.literal("verified")
    )),
    verifiedBy: v.optional(v.string()),
    verifiedAt: v.optional(v.number()),
    verificationStatement: v.optional(v.string()),
    createdAt: v.number(),
    downloadedAt: v.optional(v.number()),
  })
    .index("by_org_id", ["orgId"])
    .index("by_period", ["period"]),

  // Verification partners (TUV, BV, SGS, etc.)
  verificationPartners: defineTable({
    name: v.string(),
    description: v.string(),
    website: v.string(),
    accreditation: v.array(v.string()), // ISO 14064-3, etc.
    services: v.array(v.string()),
    pricing: v.object({
      basePrice: v.number(),
      perFacilityPrice: v.number(),
      currency: v.string(),
    }),
    contactEmail: v.string(),
    contactPhone: v.optional(v.string()),
    isActive: v.boolean(),
    createdAt: v.number(),
  }),

  // Verification requests
  verificationRequests: defineTable({
    orgId: v.id("organizations"),
    partnerId: v.id("verificationPartners"),
    reportIds: v.array(v.id("reports")),
    status: v.union(
      v.literal("requested"),
      v.literal("quote_provided"),
      v.literal("accepted"),
      v.literal("in_progress"),
      v.literal("completed"),
      v.literal("rejected")
    ),
    quoteAmount: v.optional(v.number()),
    quoteCurrency: v.optional(v.string()),
    requestedAt: v.number(),
    completedAt: v.optional(v.number()),
    notes: v.optional(v.string()),
  })
    .index("by_org_id", ["orgId"])
    .index("by_partner_id", ["partnerId"]),

  // Document uploads for audit trail
  documents: defineTable({
    orgId: v.id("organizations"),
    facilityId: v.optional(v.id("facilities")),
    activityId: v.optional(v.id("activityData")),
    type: v.union(
      v.literal("electricity_bill"),
      v.literal("fuel_invoice"),
      v.literal("material_invoice"),
      v.literal("transport_receipt"),
      v.literal("production_record"),
      v.literal("meter_calibration"),
      v.literal("other")
    ),
    fileName: v.string(),
    fileUrl: v.string(),
    fileSize: v.number(),
    period: v.string(),
    uploadedAt: v.number(),
    uploadedBy: v.string(),
  })
    .index("by_org_id", ["orgId"])
    .index("by_facility_id", ["facilityId"])
    .index("by_activity_id", ["activityId"]),

  // Immutable product audit trail
  auditTrail: defineTable({
    orgId: v.id("organizations"),
    actorClerkId: v.string(),
    actorEmail: v.optional(v.string()),
    action: v.string(),
    entityType: v.union(
      v.literal("facility"),
      v.literal("activity"),
      v.literal("report"),
      v.literal("organization")
    ),
    entityId: v.string(),
    period: v.optional(v.string()),
    metadataJson: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_org_id", ["orgId"])
    .index("by_org_created_at", ["orgId", "createdAt"])
    .index("by_entity", ["entityType", "entityId"]),

  // Monitoring events for operational alerting baseline
  monitoringEvents: defineTable({
    orgId: v.optional(v.id("organizations")),
    eventType: v.string(),
    status: v.union(v.literal("success"), v.literal("failure"), v.literal("info")),
    latencyMs: v.optional(v.number()),
    metadataJson: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_created_at", ["createdAt"])
    .index("by_org_created_at", ["orgId", "createdAt"])
    .index("by_event_type_created_at", ["eventType", "createdAt"]),

  // Rate limiting table
  rateLimits: defineTable({
    identifier: v.string(), // user ID or IP address
    action: v.string(), // action type (e.g., "createFacility", "generateReport")
    timestamp: v.number(), // timestamp of the request
  })
    .index("by_identifier_action", ["identifier", "action"])
    .index("by_timestamp", ["timestamp"]),
});
